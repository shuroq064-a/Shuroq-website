"use client";

/**
 * The conversation, kept in the browser.
 *
 * A visitor who reloads the page, or comes back to it later, finds the
 * conversation still there rather than an empty box. The turns live in the
 * browser's own storage, so nothing is sent anywhere and no account is
 * needed.
 */

export type StoredTurn = {
  role: "user" | "assistant";
  content: string;
  /** The shape the assistant chose for its answer. */
  format?: string;
};

/** Where the conversation is kept. */
export const CHAT_KEY = "shuroq-assistant-chat-v1";

/**
 * How many turns are kept.
 *
 * The visitor can talk for as long as they like, so this is generous: a
 * hundred exchanges are held in the browser. A long conversation is trimmed
 * from the front rather than from the back, so the most recent exchange is
 * always the one that is there.
 *
 * What is bounded is not the conversation but the window that is carried to
 * the model, which is chosen in `assistant-context.ts`.
 */
export const MAX_TURNS = 200;

/** The part of the browser's storage that is used here. */
export type ChatStorage = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

/**
 * Reads the conversation out of the browser's storage.
 *
 * The turns are returned exactly as they were written, so a question that
 * was asked and is still being answered is still there.
 */
export function readChat(storage: ChatStorage): StoredTurn[] {
  try {
    const raw = storage.getItem(CHAT_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((turn): turn is Record<string, unknown> => Boolean(turn) && typeof turn === "object")
      .filter(
        (turn) =>
          (turn.role === "user" || turn.role === "assistant") &&
          typeof turn.content === "string" &&
          turn.content.length > 0,
      )
      .slice(-MAX_TURNS)
      .map((turn) => ({
        role: turn.role as "user" | "assistant",
        content: turn.content as string,
        format: typeof turn.format === "string" ? turn.format : undefined,
      }));
  } catch {
    /* The storage is blocked or holds something unreadable. The assistant
       still works; the conversation is simply not remembered. */
    return [];
  }
}

/**
 * Reads the conversation as it is found again after a visit.
 *
 * A question that was asked but never answered is dropped. It happens when
 * the page is closed or reloaded while the answer is still on its way, and
 * keeping it would leave a question in the transcript with no reply under
 * it, which reads as a broken conversation rather than as one that was
 * interrupted.
 */
export function restoreChat(storage: ChatStorage): StoredTurn[] {
  const turns = readChat(storage);
  while (turns.length && turns[turns.length - 1]?.role === "user") {
    turns.pop();
  }
  return turns;
}

/** Writes the conversation to the browser's storage. */
export function writeChat(storage: ChatStorage, turns: StoredTurn[]) {
  try {
    storage.setItem(CHAT_KEY, JSON.stringify(turns.slice(-MAX_TURNS)));
  } catch {
    /* The browser is full, or storage is switched off. */
  }
}

/** Forgets the conversation. */
export function clearChat(storage: ChatStorage) {
  try {
    storage.removeItem(CHAT_KEY);
  } catch {
    /* nothing to do */
  }
}

/** True when two lists hold the same conversation. */
export function sameChat(a: StoredTurn[], b: StoredTurn[]): boolean {
  if (a.length !== b.length) return false;
  return a.every(
    (turn, index) =>
      turn.role === b[index].role &&
      turn.content === b[index].content &&
      turn.format === b[index].format,
  );
}
