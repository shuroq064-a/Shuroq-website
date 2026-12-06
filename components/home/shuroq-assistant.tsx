"use client";

import { withBasePath } from "@/lib/base-path";

import { FormEvent, KeyboardEvent, UIEvent, useId, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUp, RotateCcw, Square } from "lucide-react";
import { ScrollArea } from "@/components/arc/scroll-area/scroll-area";
import { TextShimmer } from "@/components/arc/text-shimmer/text-shimmer";
import { motionTokens } from "@/components/arc/motion-tokens";
import { AssistantMarkdown } from "./assistant-markdown";
import {
  abortRequest,
  beginRequest,
  currentEpoch,
  endRequest,
  useStoredChat,
  type StoredTurn,
} from "./assistant-chat-store";
import { selectContext } from "./assistant-context";
import styles from "./shuroq-assistant.module.css";

type Message = StoredTurn;

type ShuroqAssistantProps = {
  /** A smaller composer and thread, for the side-by-side placement. */
  compact?: boolean;
};

const suggestions = [
  "Modernise our platform",
  "Stronger cloud reliability",
  "Improve our CI/CD pipeline",
  "Make our data useful",
  "Automate our manual work",
];

/**
 * How long the assistant says it is thinking before it starts writing.
 *
 * The model can answer in well under a second, and a phase that flashes past
 * is a phase nobody sees. The answer is held back for this long so that
 * "Thinking" is always on screen before the reply starts to arrive, and the
 * change between the two is something the visitor can follow.
 */
const THINKING_MS = 550;

export function ShuroqAssistant({ compact = false }: ShuroqAssistantProps) {
  /* The conversation lives in the browser, so a reload does not throw it
     away. The page holds more than one copy of the assistant and they all
     show the same conversation, the same pending answer and the same
     failure. */
  const {
    state,
    startTurn,
    setLive,
    setError,
    completeReply,
    clear: clearMessages,
  } = useStoredChat();
  const { turns: messages, live, error } = state;

  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const threadRef = useRef<HTMLDivElement>(null);
  const inputId = useId();
  const hasConversation = messages.length > 0;
  const streaming = live !== null;
  /* The shape the assistant picked for the reply that is streaming in. The
     server reads it from the model's own opening line, so it arrives with
     the answer rather than being decided here. */
  const format = live?.format ?? "";
  const thinking = live?.thinking ?? false;
  /* True while the visitor is at the foot of the transcript, so a growing
     reply only pulls the view down when nobody has scrolled up to read. */
  const pinnedToBottom = useRef(true);

  /* Keep the newest line in view as the reply grows. */
  useLayoutEffect(() => {
    const viewport = threadRef.current;
    if (!viewport || !pinnedToBottom.current) return;
    viewport.scrollTop = viewport.scrollHeight;
  }, [messages, live, thinking]);

  function onThreadScroll(event: UIEvent<HTMLDivElement>) {
    const viewport = event.currentTarget;
    pinnedToBottom.current = viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight < 48;
  }

  async function sendMessage(value = draft) {
    const text = value.trim();
    if (!text || streaming) return;

    const question: Message = { role: "user", content: text };
    /* The question joins the conversation and the reply is opened in its
       thinking phase in one step, so the copies of the assistant catch up
       once and "Thinking" is on screen straight away. */
    startTurn(question);
    setDraft("");

    /* The request in flight is held in the store, so the stop button works
       from whichever copy of the assistant the visitor is using. */
    const controller = beginRequest();
    /* If the conversation is cleared while this request is running, its
       answer must not come back afterwards. */
    const epoch = currentEpoch();

    let reply = "";
    let replyFormat = "";
    let released = false;
    let releaseTimer: number | null = null;
    const startedAt = Date.now();

    /* Puts the answer on the screen. */
    const publish = () => {
      setLive({ text: reply, format: replyFormat, thinking: false });
    };

    /* The answer is only shown once the thinking phase has had its time on
       screen. Whatever has arrived in the meantime is held back and released
       in one go, so the reply never begins mid-sentence of the phase. */
    const release = () => {
      if (released) return;
      released = true;
      if (releaseTimer !== null) {
        window.clearTimeout(releaseTimer);
        releaseTimer = null;
      }
      publish();
    };

    const scheduleRelease = () => {
      const remaining = THINKING_MS - (Date.now() - startedAt);
      if (remaining <= 0) {
        release();
        return;
      }
      if (releaseTimer === null) {
        releaseTimer = window.setTimeout(release, remaining);
      }
    };

    /* A new piece of the answer either waits for the thinking phase to end,
       or joins the reply that is already on the screen. */
    const take = (piece: string) => {
      reply += piece;
      if (released) publish();
      else scheduleRelease();
    };

    try {
      const response = await fetch(withBasePath("/api/assistant"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        /* Only the newest part of the conversation is carried to the model.
           The visitor can keep talking for as long as they like: the whole
           transcript stays on screen and in the browser, and the model is
           given the turns the question is actually about. */
        body: JSON.stringify({ messages: selectContext([...messages, question]) }),
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        const fallback = await response.json().catch(() => null);
        throw new Error(
          typeof fallback?.error === "string"
            ? fallback.error
            : "The assistant is unavailable right now.",
        );
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let finished = false;

      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let newline = buffer.indexOf("\n");
        while (newline >= 0) {
          const line = buffer.slice(0, newline).trim();
          buffer = buffer.slice(newline + 1);
          newline = buffer.indexOf("\n");

          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          if (!payload) continue;
          if (payload === "[DONE]") {
            finished = true;
            break;
          }

          let parsed: { delta?: unknown; error?: unknown; replace?: unknown; format?: unknown };
          try {
            parsed = JSON.parse(payload) as {
              delta?: unknown;
              error?: unknown;
              replace?: unknown;
              format?: unknown;
            };
          } catch {
            continue; // keep-alive or non-JSON frame
          }
          if (typeof parsed.error === "string") throw new Error(parsed.error);
          /* The shape of the answer is chosen by the model itself and sent
             ahead of the text, so the reply can be set the right way while
             it is still arriving. */
          if (typeof parsed.format === "string" && parsed.format) {
            replyFormat = parsed.format;
            if (released) publish();
          }
          /* The server replaces a reply that started to leak its own
             configuration, so the text on screen is swapped for the refusal
             rather than left half written. */
          if (typeof parsed.replace === "string") {
            reply = parsed.replace;
            if (released) publish();
            else scheduleRelease();
            continue;
          }
          if (typeof parsed.delta === "string" && parsed.delta) {
            take(parsed.delta);
          }
        }
        if (finished) break;
      }
    } catch (sendError) {
      if (controller.signal.aborted) {
        // The visitor pressed stop: keep whatever had already streamed in.
      } else {
        setError(
          sendError instanceof Error
            ? sendError.message
            : "Could not reach the assistant. Please try again.",
        );
      }
    } finally {
      endRequest();
      if (releaseTimer !== null) {
        window.clearTimeout(releaseTimer);
        releaseTimer = null;
      }
      if (currentEpoch() !== epoch) {
        /* The conversation was cleared while this answer was on its way, so
           the answer goes away with it. */
        return;
      }
      if (reply.trim()) {
        completeReply({ role: "assistant", content: reply.trim(), format: replyFormat });
      } else {
        setLive(null);
      }
      window.setTimeout(() => inputRef.current?.focus(), 0);
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage();
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage();
    }
  }

  function startOver() {
    abortRequest();
    /* The conversation is cleared here too, so it does not come back on the
       next visit. Clearing the store also puts away the reply in flight and
       the last failure. */
    clearMessages();
    setDraft("");
    window.setTimeout(() => inputRef.current?.focus(), 0);
  }

  function stop() {
    abortRequest();
  }

  const showThread = hasConversation || streaming;
  const busy = streaming;

  /* The turns on screen. The reply that is still being written is the last
     one, so the browser holds the same element from the first token to the
     finished answer. */
  const turns: Message[] = streaming
    ? [...messages, { role: "assistant", content: live?.text ?? "", format }]
    : messages;

  return (
    <div className={`${styles.assistant} ${compact ? styles.compact : ""}`}>
      {/* The transcript and the composer share one shell, so the conversation
          reads as a single surface attached to the input rather than two boxes. */}
      <div className={styles.shell}>
        <AnimatePresence initial={false}>
          {showThread && (
            <motion.div
              key="thread"
              className={styles.threadWrap}
              initial={{ opacity: 0, y: 10, height: 0 }}
              animate={{ opacity: 1, y: 0, height: "auto" }}
              exit={{ opacity: 0, y: -8, height: 0 }}
              transition={{ duration: motionTokens.duration.considered, ease: [...motionTokens.ease.standard] }}
            >
              <ScrollArea
                className={styles.thread}
                viewportClassName={styles.threadViewport}
                preventPageScroll
                viewportRef={threadRef}
                onScroll={onThreadScroll}
                label="Conversation with the Shuroq assistant"
                maxHeight={compact ? 230 : 300}
                fade={18}
              >
                <div className={styles.threadInner}>
                  <AnimatePresence>
                    {turns.map((turn, index) => {
                      /* The reply that is still being written is the last
                         turn, and it is the same turn that will be there
                         once it is finished. It is rendered from the same
                         list and under the same key, so the browser keeps
                         the one element and the answer settles in place
                         instead of flashing. */
                      const pending = streaming && index === turns.length - 1;
                      const waiting = pending && thinking;

                      return (
                        <motion.div
                          className={`${styles.message} ${turn.role === "user" ? styles.userMessage : styles.assistantMessage}`}
                          key={`${turn.role}-${index}`}
                          layout="position"
                          initial={{ opacity: 0, y: 8, scale: .96 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          transition={{ ...motionTokens.spring.gentle, opacity: { duration: motionTokens.duration.standard } }}
                          style={{ transformOrigin: turn.role === "user" ? "bottom right" : "bottom left" }}
                          {...(pending ? { role: "status", "aria-live": "polite" } : {})}
                        >
                          {turn.role === "assistant" && (
                            <span
                              className={styles.assistantMark}
                              data-pending={pending ? "" : undefined}
                              aria-hidden="true"
                            >
                              <Image src={withBasePath("/branding/brand-icon.jpg")} alt="" width={343} height={351} />
                            </span>
                          )}
                          {waiting ? (
                            /* The waiting state is carried by the same shimmer
                               the composer uses, so the thread and the input
                               box read as one thing and the visitor can see
                               the phase without looking away from the
                               conversation. */
                            <div className={styles.thinking} role="status">
                              <TextShimmer active>Thinking</TextShimmer>
                            </div>
                          ) : turn.role === "assistant" ? (
                            <div className={styles.bubble} data-format={turn.format || undefined} dir="auto">
                              <AssistantMarkdown
                                content={turn.content}
                                trailing={pending ? <span className={styles.caret} aria-hidden="true" /> : undefined}
                              />
                            </div>
                          ) : (
                            <div className={styles.bubble} dir="auto">
                              <p>{turn.content}</p>
                            </div>
                          )}
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              </ScrollArea>
            </motion.div>
          )}
        </AnimatePresence>

        <form className={styles.composer} onSubmit={onSubmit}>
          <label className={styles.srOnly} htmlFor={inputId}>Ask about Shuroq’s services</label>
          <textarea
            id={inputId}
            ref={inputRef}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Ask anything about Shuroq’s services"
            rows={2}
            maxLength={2000}
            disabled={streaming}
          />
          <div className={styles.composerBottom}>
            <span className={styles.composerHint}>
              {/* The line names the phase the assistant is in: it is thinking
                  while it works the answer out, and writing while the answer
                  arrives. */}
              <TextShimmer active={busy}>
                {thinking ? "Thinking" : streaming ? "Writing" : "Shuroq services assistant"}
              </TextShimmer>
            </span>
            <div className={styles.composerActions}>
              {hasConversation && !streaming && (
                <motion.button
                  type="button"
                  className={styles.resetButton}
                  onClick={startOver}
                  aria-label="Start a new conversation"
                  title="New conversation"
                  whileTap={{ scale: .9 }}
                  transition={motionTokens.spring.snappy}
                >
                  <span className={styles.resetIcon}>
                    <RotateCcw size={17} aria-hidden="true" />
                  </span>
                </motion.button>
              )}
              {streaming ? (
                <button type="button" className={`${styles.sendButton} ${styles.stopButton}`} onClick={stop} aria-label="Stop generating">
                  <Square size={15} fill="currentColor" aria-hidden="true" />
                </button>
              ) : (
                <button type="submit" className={styles.sendButton} disabled={!draft.trim()} aria-label="Send message">
                  <ArrowUp size={19} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </form>
      </div>

      <AnimatePresence initial={false}>
        {!showThread && (
          <motion.div
            key="suggestions"
            className={styles.suggestions}
            aria-label="Suggested questions"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: motionTokens.duration.standard, ease: [...motionTokens.ease.enter] }}
          >
            {suggestions.map((suggestion) => (
              <button key={suggestion} type="button" onClick={() => void sendMessage(suggestion)}>
                {suggestion}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {error && <p className={styles.error} role="alert">{error}</p>}
      <p className={styles.disclaimer}>Answers are about Shuroq’s services. For project-specific advice, <a href={withBasePath("/contact/")}>talk with our team</a>.</p>
    </div>
  );
}
