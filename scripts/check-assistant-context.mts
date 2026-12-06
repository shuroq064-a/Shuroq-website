/**
 * A check for the window of conversation that is carried to the model.
 *
 * The point of the window is that a visitor can talk for as long as they
 * like. Nothing may be refused for being long; the oldest turns are simply
 * left out of the window. These cases pin that down.
 *
 * Run with: node --experimental-strip-types scripts/check-assistant-context.mts
 */

import {
  CONTEXT_CHARS,
  CONTEXT_TURNS,
  MAX_TOKENS,
  selectContext,
  type ContextMessage,
} from "../components/home/assistant-context.ts";

let failures = 0;

function check(name: string, condition: boolean, detail = "") {
  if (condition) {
    console.log(`ok   ${name}`);
  } else {
    failures += 1;
    console.log(`FAIL ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

/**
 * A conversation of `count` exchanges, with the visitor's latest question at
 * the end — the shape a request actually has.
 */
function conversation(count: number): ContextMessage[] {
  const turns: ContextMessage[] = [];
  for (let index = 0; index < count; index += 1) {
    turns.push({ role: "user", content: `question ${index}` });
    turns.push({ role: "assistant", content: `answer ${index}` });
  }
  turns.push({ role: "user", content: "the question being asked" });
  return turns;
}

/* The window is bounded, whatever the length of the conversation. */
{
  const window = selectContext(conversation(100));
  check("a long conversation is not refused", window.length > 0);
  check("the window is bounded", window.length <= CONTEXT_TURNS, `${window.length} turns`);
}

/* The question being asked is always in the window. */
{
  const window = selectContext(conversation(100));
  check("the newest turn is kept", window.at(-1)?.role === "user");
  check("the question being asked is carried", window.at(-1)?.content === "the question being asked");
}

/* The turns that are carried are the newest ones. */
{
  const window = selectContext(conversation(100));
  const contents = window.map((message) => message.content);
  check("the turn before the question is the last answer", contents.at(-2) === "answer 99");
  check("the oldest turn is not carried", !contents.includes("question 0"));
}

/* The window never starts on an answer: an answer without its question is
   a poor thing to start from. */
{
  const window = selectContext(conversation(3));
  check("the window starts on a question", window[0]?.role === "user");
}

/* A conversation with an odd number of turns still starts on a question. */
{
  const odd: ContextMessage[] = [
    { role: "user", content: "a" },
    { role: "assistant", content: "b" },
    { role: "assistant", content: "c" },
    { role: "user", content: "d" },
  ];
  const window = selectContext(odd, 2, CONTEXT_CHARS);
  check("an odd window starts on a question", window[0]?.role === "user");
  check("the newer turn is kept", window.at(-1)?.content === "d");
}

/* A wall of text is held to the character budget. */
{
  const wall: ContextMessage[] = [
    { role: "user", content: "x".repeat(5_000) },
    { role: "assistant", content: "y".repeat(5_000) },
    { role: "user", content: "z".repeat(5_000) },
  ];
  const window = selectContext(wall);
  const chars = window.reduce((total, message) => total + message.content.length, 0);
  /* The newest turn is always kept, however long it is; the ones before it
     are held to the budget. */
  check("the newest turn is kept whatever its size", window.at(-1)?.content.length === 5_000);
  check("the window is held to the budget", chars <= CONTEXT_CHARS + 5_000, `${chars} characters`);
}

/* A single very long question is asked on its own rather than dropped. */
{
  const long: ContextMessage[] = [{ role: "user", content: "x".repeat(9_000) }];
  const window = selectContext(long);
  check("a long question is still asked", window.length === 1);
}

/* An empty conversation is an empty window, not a failure. */
{
  check("an empty conversation is an empty window", selectContext([]).length === 0);
}

/* A short conversation is carried whole. */
{
  const short = conversation(3);
  const window = selectContext(short);
  check("a short conversation is carried whole", window.length === short.length);
}

/* A transcript that ends on an answer still yields a window that starts on a
   question, and the answer is kept as the context for it. */
{
  const endingOnAnswer: ContextMessage[] = [
    { role: "user", content: "a" },
    { role: "assistant", content: "b" },
  ];
  const window = selectContext(endingOnAnswer);
  check("the window starts on a question", window[0]?.role === "user");
  check("the answer is kept as context", window.at(-1)?.content === "b");
}

/* The reply is kept modest. */
{
  check("the reply is kept modest", MAX_TOKENS > 0 && MAX_TOKENS <= 600, `${MAX_TOKENS} tokens`);
}

console.log(failures ? `\n${failures} failing case(s).` : "\nAll cases pass.");
process.exit(failures ? 1 : 0);
