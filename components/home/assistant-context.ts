/**
 * The part of the conversation the model is actually given.
 *
 * The visitor can talk for as long as they like: the transcript in the
 * browser grows without limit, and every question is answered in the context
 * of the ones before it.
 *
 * What is bounded is the window. The model has a fixed context, so only the
 * most recent turns are sent with a question. The rest of the conversation
 * is still on screen, still remembered, and still counted by the visitor —
 * it simply is not carried into the model on every turn.
 *
 * The same window is chosen by the page and by the server, so the two never
 * disagree about what was asked.
 */

export type ContextMessage = { role: "user" | "assistant"; content: string };

/**
 * How many of the newest turns are carried into a question.
 *
 * Seventeen turns is eight and a half exchanges, which is enough for the
 * model to follow a line of questioning that goes back and forth, and small
 * enough that the context stays well inside the model's window.
 */
export const CONTEXT_TURNS = 17;

/**
 * How much text the carried turns may add up to.
 *
 * The turn count alone would still allow a wall of text, because a visitor
 * can paste a long message. This is the character budget for the whole
 * window, so the request stays a known size however long the conversation
 * has been going.
 */
export const CONTEXT_CHARS = 6_000;

/**
 * How long the answer may be.
 *
 * The length is kept modest on purpose: a shorter answer is quicker to
 * arrive, costs less, and keeps the conversation moving instead of ending
 * up as a wall of text.
 */
export const MAX_TOKENS = 400;

/**
 * Picks the turns that are carried into the question.
 *
 * The newest turns are taken first, because they are the ones the question
 * is actually about. The walk stops at the turn limit or the character
 * budget, whichever comes first. The last turn — the question being asked —
 * is always kept, even if it is on its own over the budget.
 *
 * A window that starts on the assistant's answer is trimmed by one turn, so
 * the model never sees a reply without the question it belongs to.
 */
export function selectContext(
  messages: ContextMessage[],
  maxTurns: number = CONTEXT_TURNS,
  maxChars: number = CONTEXT_CHARS,
): ContextMessage[] {
  if (!messages.length) return [];

  const kept: ContextMessage[] = [];
  let chars = 0;

  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (!message) break;

    const length = message.content.length;
    const turnsLeft = maxTurns - kept.length;

    /* The newest message is always kept, however long it is: it is the
       question, and a question that is dropped would leave the model
       answering nothing. */
    if (kept.length > 0) {
      if (turnsLeft <= 0) break;
      if (chars + length > maxChars) break;
    }

    kept.unshift(message);
    chars += length;
  }

  /* An answer without its question is a poor thing to start from, so the
     window is trimmed back to the visitor's own turn. */
  if (kept.length > 1 && kept[0]?.role === "assistant") {
    kept.shift();
  }

  return kept;
}
