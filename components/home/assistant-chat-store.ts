"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  CHAT_KEY,
  clearChat,
  readChat,
  restoreChat,
  sameChat,
  writeChat,
  type StoredTurn,
} from "./assistant-chat-storage";

/**
 * The name of the event the copies of the assistant use to tell each other
 * that the conversation has changed. The page holds more than one copy, and
 * they should show the same conversation.
 */
const CHANGE = "shuroq-assistant-chat-change";

/**
 * The reply that is being written right now.
 *
 * It lives in the same store as the conversation, so the copies of the
 * assistant on the page all report the same state: the same pending answer,
 * the same phase and the same failure.
 */
export type LiveReply = {
  /** The answer so far. */
  text: string;
  /** The shape the assistant chose for the answer. */
  format: string;
  /** True while the model is still working the answer out. */
  thinking: boolean;
};

/** Everything the copies of the assistant show. */
export type ChatState = {
  /** The finished conversation. */
  turns: StoredTurn[];
  /** The reply being written, if there is one. */
  live: LiveReply | null;
  /** The last failure, if there was one. */
  error: string;
};

/**
 * The state as the server rendered it: no conversation, no reply, no error.
 *
 * The browser's storage is not available while the page is being built, so
 * this value is held constant. It is the same object, with the same
 * identity, on the server and in the browser's first render, so the page and
 * the browser never disagree about what is on screen.
 */
const SERVER_STATE: ChatState = { turns: [], live: null, error: "" };

/**
 * The state as the browser holds it.
 *
 * The store lives outside React so that every copy of the assistant on the
 * page shares one conversation, and so that the browser's storage is the
 * only thing that has to be kept in step.
 */
let held: ChatState = SERVER_STATE;

/** True once the browser's storage has been read. */
let loaded = false;

/**
 * The request in flight.
 *
 * It is kept here, rather than in one copy of the assistant, so the stop
 * button works whichever copy of the assistant the visitor is talking to.
 */
let inflight: AbortController | null = null;

/**
 * A number that is raised every time the conversation is cleared.
 *
 * A request that was already running when the conversation was cleared must
 * not put its answer back, so the request keeps the number it started with
 * and compares it when it finishes.
 */
let epoch = 0;

/** The number the conversation is on now. */
export function currentEpoch(): number {
  return epoch;
}

/** The state in hand. */
function snapshot(): ChatState {
  return held;
}

/** The state as the server rendered it. */
function serverSnapshot(): ChatState {
  return SERVER_STATE;
}

/** Tells every copy of the assistant that something has changed. */
function announce() {
  window.dispatchEvent(new Event(CHANGE));
}

/**
 * Watches the state.
 *
 * The storage is read when the watch begins, which is after the page has
 * settled, so a reload brings the conversation back without the page and
 * the browser ever disagreeing.
 *
 * Two things can change the conversation: another copy of the assistant on
 * this page, or another tab. Both are heard here, and the value in hand is
 * brought back in step with the storage before the listener is told.
 */
function subscribe(listener: () => void) {
  if (!loaded) {
    loaded = true;
    /* The conversation is picked up as it is found. A question that was
       asked but never answered is left out, so a visit that was interrupted
       does not come back as a question with no reply under it. */
    const turns = restoreChat(window.localStorage);
    if (turns.length) held = { ...held, turns };
  }

  const onChange = () => {
    const turns = readChat(window.localStorage);
    if (!sameChat(turns, held.turns)) held = { ...held, turns };
    listener();
  };

  window.addEventListener(CHANGE, onChange);
  window.addEventListener("storage", onChange);

  return () => {
    window.removeEventListener(CHANGE, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/**
 * The conversation, and the ways it changes.
 *
 * The browser's storage is read through the store rather than through an
 * effect, so the page and the browser never disagree about what is on
 * screen, and the conversation is not lost when the page is reloaded.
 */
export function useStoredChat() {
  const state = useSyncExternalStore(subscribe, snapshot, serverSnapshot);

  /**
   * Starts a request: the question joins the conversation and the reply
   * being written is opened in its thinking phase. Both happen at once, so
   * the copies of the assistant only have to catch up once.
   */
  const startTurn = useCallback((question: StoredTurn) => {
    const turns = [...held.turns, question];
    held = { turns, live: { text: "", format: "", thinking: true }, error: "" };
    writeChat(window.localStorage, turns);
    announce();
  }, []);

  /** Replaces the reply being written. */
  const setLive = useCallback((live: LiveReply | null) => {
    held = { ...held, live };
    announce();
  }, []);

  /** Records that the request failed. */
  const setError = useCallback((error: string) => {
    held = { ...held, error };
    announce();
  }, []);

  /**
   * Finishes the request: the answer joins the conversation and the reply
   * being written is put away, in one step, so the copies of the assistant
   * never show the answer twice.
   */
  const completeReply = useCallback((turn: StoredTurn) => {
    const turns = [...held.turns, turn];
    held = { turns, live: null, error: held.error };
    writeChat(window.localStorage, turns);
    announce();
  }, []);

  /** Forgets the conversation and the reply in flight. */
  const clear = useCallback(() => {
    epoch += 1;
    held = { turns: [], live: null, error: "" };
    clearChat(window.localStorage);
    announce();
  }, []);

  return { state, startTurn, setLive, setError, completeReply, clear };
}

/** Starts the request in flight and returns its handle. */
export function beginRequest(): AbortController {
  inflight = new AbortController();
  return inflight;
}

/** The request in flight, if there is one. */
export function requestInFlight(): AbortController | null {
  return inflight;
}

/** Stops the request in flight. */
export function abortRequest() {
  inflight?.abort();
}

/** Puts the request in flight away. */
export function endRequest() {
  inflight = null;
}

export { CHAT_KEY };
export type { StoredTurn };
