import { NextResponse } from "next/server";
import { pipeEvents, STOP_SEQUENCES, SYSTEM_PROMPT } from "./reply-stream";
import { MAX_TOKENS, selectContext } from "@/components/home/assistant-context";

const MODEL = "@cf/mistralai/mistral-small-3.1-24b-instruct";
/**
 * How many messages a request may carry.
 *
 * The visitor can talk for as long as they like, so their transcript is
 * accepted in full. Only the part of it that is sent on to the model is
 * trimmed, and that happens below, where the window is chosen.
 */
const MAX_MESSAGES = 200;
const MAX_MESSAGE_LENGTH = 2_000;
/** The assistant's own turns are the one part a visitor can forge, so they
 *  are held to a tighter limit than a visitor's question. */
const MAX_ASSISTANT_LENGTH = 1_500;

type ChatMessage = { role: "user" | "assistant"; content: string };

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 400_000) {
    return NextResponse.json({ error: "The conversation is too long. Please start a new one." }, { status: 413 });
  }

  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;

  if (!accountId || !apiToken) {
    return NextResponse.json(
      { error: "The Shuroq assistant is not configured yet. Please contact our team." },
      { status: 503 },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const candidate = (payload as { messages?: unknown } | null)?.messages;
  if (!Array.isArray(candidate) || candidate.length === 0 || candidate.length > MAX_MESSAGES) {
    return NextResponse.json({ error: "Please start a new conversation and try again." }, { status: 400 });
  }

  const messages: ChatMessage[] = [];
  for (const item of candidate) {
    if (
      !item ||
      typeof item !== "object" ||
      !["user", "assistant"].includes((item as ChatMessage).role) ||
      typeof (item as ChatMessage).content !== "string" ||
      !(item as ChatMessage).content.trim()
    ) {
      return NextResponse.json({ error: "A message was invalid or too long." }, { status: 400 });
    }
    /* Control characters are stripped from what is sent on. They carry no
       meaning in a question and are only useful for hiding a directive from
       a human reading the transcript. */
    const content = (item as ChatMessage).content.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ").trim();
    /* The browser supplies the whole transcript, so the assistant's own turns
       are the one part a visitor can forge. They are kept for context but
       capped, so a visitor cannot push a page of text in through the reply
       side of the conversation. The cap is applied before the length is
       checked, so a long answer is shortened rather than refused. */
    messages.push({
      role: (item as ChatMessage).role,
      content:
        (item as ChatMessage).role === "assistant"
          ? content.slice(0, MAX_ASSISTANT_LENGTH)
          : content,
    });
  }

  for (const message of messages) {
    if (message.content.length > MAX_MESSAGE_LENGTH) {
      return NextResponse.json({ error: "A message was invalid or too long." }, { status: 400 });
    }
  }

  if (messages.at(-1)?.role !== "user") {
    return NextResponse.json({ error: "Please send a new question." }, { status: 400 });
  }

  /* The visitor can talk for as long as they like. Only the window that is
     carried into the model is bounded: the newest turns, which are the ones
     the question is about. An earlier answer that the model would not see
     anyway is closed off, so the reply the visitor reads back is the reply
     the model was given. */
  const context = selectContext(messages);
  if (!context.length || context.at(-1)?.role !== "user") {
    return NextResponse.json({ error: "Please send a new question." }, { status: 400 });
  }

  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/v1/chat/completions`;

  try {
    const upstream = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...context],
        max_tokens: MAX_TOKENS,
        temperature: 0.3,
        /* The reply ends where the answer ends. Without these the model
           sometimes runs on into a turn of its own, or a control token
           leaks into the text. */
        stop: STOP_SEQUENCES,
        stream: true,
      }),
      signal: AbortSignal.timeout(60_000),
      cache: "no-store",
    });

    if (!upstream.ok || !upstream.body) {
      return NextResponse.json(
        { error: upstream.status === 429
          ? "The assistant is busy. Please try again in a moment."
          : "The assistant couldn’t respond just now. Please try again." },
        { status: upstream.status === 429 ? 429 : 502 },
      );
    }

    return new Response(pipeEvents(upstream, request.signal), {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-store, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "The assistant couldn’t connect. Please try again in a moment." },
      { status: 502 },
    );
  }
}
