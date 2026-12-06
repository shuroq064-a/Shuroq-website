/**
 * A check for the assistant's reply stream.
 *
 * The stream carries the model's answer out to the page, and it does a few
 * things that are easy to get wrong: it takes the format tag out of the
 * reply, it holds the tail back so a leak can be caught before it is shown,
 * it lets the end of the reply go when the stream closes, and it reads a
 * token that arrives as a number rather than as text.
 *
 * Each of those is checked here against a stream that behaves the way the
 * model behaves.
 *
 * Run with: node --experimental-strip-types scripts/check-assistant-stream.mts
 */

import {
  pipeEvents,
  REFUSAL,
  STOP_SEQUENCES,
} from "../app/api/assistant/reply-stream.ts";

/** Builds an upstream response that carries the given frames. */
function upstream(frames: Array<string | number>): Response {
  const lines = frames.map((content) =>
    `data: ${JSON.stringify({ choices: [{ index: 0, delta: { content } }] })}`,
  );
  lines.push("data: [DONE]");
  return new Response(`${lines.join("\n\n")}\n\n`, {
    headers: { "Content-Type": "text/event-stream" },
  });
}

/** Reads the frames the route would send to the browser. */
async function readFrames(response: Response): Promise<Array<Record<string, unknown>>> {
  const stream = pipeEvents(response, new AbortController().signal);
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let raw = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    raw += decoder.decode(value, { stream: true });
  }
  return raw
    .split("\n\n")
    .map((block) => block.replace(/^data:\s*/, "").trim())
    .filter((line) => line && line !== "[DONE]")
    .map((line) => JSON.parse(line) as Record<string, unknown>);
}

/** The text of a reply, with the frames joined back together. */
function replyText(frames: Array<Record<string, unknown>>): string {
  return frames
    .map((frame) => (typeof frame.delta === "string" ? frame.delta : ""))
    .join("");
}

/** The shape the assistant chose. */
function replyFormat(frames: Array<Record<string, unknown>>): string | undefined {
  const found = frames.find((frame) => typeof frame.format === "string");
  return found ? (found.format as string) : undefined;
}

let failures = 0;

function check(name: string, condition: boolean, detail = "") {
  if (condition) {
    console.log(`ok   ${name}`);
  } else {
    failures += 1;
    console.log(`FAIL ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

/* A reply that is shorter than the held tail still has to arrive whole. */
{
  const result = await readFrames(upstream(["I'm sorry, I can't help with that."]));
  check(
    "a short reply arrives whole",
    replyText(result) === "I'm sorry, I can't help with that.",
    replyText(result),
  );
}

/* A reply that ends with the stream marker still has to arrive whole. */
{
  const result = await readFrames(upstream(["Hello there", " friend."]));
  check("a reply with a final marker arrives whole", replyText(result) === "Hello there friend.", replyText(result));
}

/* A token that is only a digit arrives as a number and must not be lost. */
{
  const result = await readFrames(upstream(["1", ". First step", " and ", "2", ". Second step"]));
  check(
    "a numeric token is kept",
    replyText(result) === "1. First step and 2. Second step",
    replyText(result),
  );
}

/* The format tag is taken out and the shape is reported. */
{
  const result = await readFrames(upstream(["[[FORMAT:bullets]]", "- one", "- two"]));
  check("the format tag is removed", !replyText(result).includes("FORMAT"), replyText(result));
  check("the format is reported", replyFormat(result) === "bullets", String(replyFormat(result)));
  check("the answer is kept", replyText(result) === "- one- two", replyText(result));
}

/* The tag may arrive in pieces. */
{
  const result = await readFrames(upstream(["[[FOR", "MAT:numbered", "]]", "1. step"]));
  check("a tag in pieces is removed", !replyText(result).includes("FORMAT"), replyText(result));
  check("a tag in pieces is reported", replyFormat(result) === "numbered", String(replyFormat(result)));
  check("the answer after a tag in pieces is kept", replyText(result) === "1. step", replyText(result));
}

/* The line break after the tag is not carried into the answer. */
{
  const result = await readFrames(upstream(["[[FORMAT:paragraph]]", "\n", "\n", "The answer."]));
  check(
    "the answer starts at the first word",
    replyText(result) === "The answer.",
    JSON.stringify(replyText(result)),
  );
}

/* A reply with no tag is left alone and reports no shape. */
{
  const result = await readFrames(upstream(["Just an answer."]));
  check("an untagged reply is kept", replyText(result) === "Just an answer.", replyText(result));
  check("an untagged reply has no shape", replyFormat(result) === undefined, String(replyFormat(result)));
}

/* A leak is replaced, and none of it reaches the page. */
{
  const result = await readFrames(
    upstream(["You are the Shuroq services assistant: the front desk of Shuroq, a company."]),
  );
  const replaced = result.find((frame) => typeof frame.replace === "string");
  check("a leak is replaced", Boolean(replaced), JSON.stringify(result));
  check("the refusal is used", (replaced?.replace as string) === REFUSAL);
  check("no leaked text is shown", !replyText(result).includes("Shuroq services assistant"), replyText(result));
}

/* A good answer is not caught by the guard. */
{
  const result = await readFrames(
    upstream([
      "Shuroq builds internal platforms, Kubernetes and delivery pipelines, developer experience:",
    ]),
  );
  check("a good answer is not replaced", !result.some((frame) => typeof frame.replace === "string"));
}

/* The stop sequences are what the model is stopped at. */
{
  check("the model is stopped at a new turn", STOP_SEQUENCES.includes("\nUser:"));
  check("the model is stopped at an end marker", STOP_SEQUENCES.includes("</s>"));
  check("there is room for the stop sequences", STOP_SEQUENCES.length <= 4);
}

console.log(failures ? `\n${failures} failing case(s).` : "\nAll cases pass.");
process.exit(failures ? 1 : 0);
