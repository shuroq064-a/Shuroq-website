/**
 * A check for the conversation the assistant keeps in the browser.
 *
 * The point of the store is that a reload does not throw the conversation
 * away, so it is checked here against a stand-in for the browser's storage:
 * a turn written must be the turn read back, a broken record must not take
 * the assistant down, and a cleared conversation must really be gone.
 *
 * Run with: node --experimental-strip-types scripts/check-assistant-chat-store.mts
 */

import {
  CHAT_KEY,
  MAX_TURNS,
  clearChat,
  readChat,
  restoreChat,
  sameChat,
  writeChat,
  type ChatStorage,
  type StoredTurn,
} from "../components/home/assistant-chat-storage.ts";

/** A stand-in for the browser's storage. */
function memoryStorage(seed: Record<string, string> = {}): ChatStorage & { data: Record<string, string> } {
  const data = { ...seed };
  return {
    data,
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => {
      data[key] = value;
    },
    removeItem: (key) => {
      delete data[key];
    },
  };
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

const conversation: StoredTurn[] = [
  { role: "user", content: "What services does Shuroq offer?" },
  { role: "assistant", content: "- **Product engineering**", format: "bullets" },
];

/* A conversation written is a conversation read back. */
{
  const storage = memoryStorage();
  writeChat(storage, conversation);
  check("the conversation is kept", JSON.stringify(readChat(storage)) === JSON.stringify(conversation));
}

/* The conversation survives a new page reading the same storage. */
{
  const storage = memoryStorage();
  writeChat(storage, conversation);
  const reopened = memoryStorage({ ...storage.data });
  check("the conversation survives a reload", readChat(reopened).length === 2);
}

/* A cleared conversation really is gone. */
{
  const storage = memoryStorage();
  writeChat(storage, conversation);
  clearChat(storage);
  check("a cleared conversation is gone", readChat(storage).length === 0);
  check("the cleared conversation is not left behind", storage.getItem(CHAT_KEY) === null);
}

/* Nothing stored yet is an empty conversation, not a failure. */
{
  check("an empty store holds no conversation", readChat(memoryStorage()).length === 0);
}

/* A broken record does not take the assistant down. */
{
  const storage = memoryStorage({ [CHAT_KEY]: "{not json" });
  check("a broken record reads as empty", readChat(storage).length === 0);
}

/* A record of the wrong shape is ignored rather than trusted. */
{
  const storage = memoryStorage({ [CHAT_KEY]: JSON.stringify([{ role: "robot", content: "hi" }, 7, null]) });
  check("a record of the wrong shape is ignored", readChat(storage).length === 0);
}

/* The shape of a turn is kept, including the shape of the answer. */
{
  const storage = memoryStorage();
  writeChat(storage, [{ role: "assistant", content: "Text", format: "numbered" }]);
  check("the shape of an answer is kept", readChat(storage)[0].format === "numbered");
}

/* A long conversation is trimmed, and the newest turns are the ones kept. */
{
  const storage = memoryStorage();
  const long: StoredTurn[] = Array.from({ length: MAX_TURNS + 10 }, (_, index) => ({
    role: index % 2 === 0 ? ("user" as const) : ("assistant" as const),
    content: `turn ${index}`,
  }));
  writeChat(storage, long);
  const kept = readChat(storage);
  check("a long conversation is trimmed", kept.length === MAX_TURNS);
  check("the newest turns are the ones kept", kept[kept.length - 1].content === `turn ${long.length - 1}`);
}

/* Two lists are the same conversation only when they hold the same turns. */
{
  check("the same conversation is the same", sameChat(conversation, [...conversation]));
  check("a different conversation is not the same", !sameChat(conversation, conversation.slice(1)));
}

/* A question that was asked but never answered is not left in the
   conversation that is found again after a visit. */
{
  const storage = memoryStorage();
  writeChat(storage, [
    { role: "user", content: "answered" },
    { role: "assistant", content: "yes" },
    { role: "user", content: "never answered" },
  ]);
  const restored = restoreChat(storage);
  check("an unanswered question is left out", restored.length === 2);
  check("the answer before it is kept", restored[1]?.content === "yes");
}

/* A question being answered right now is still there while it is asked. */
{
  const storage = memoryStorage();
  writeChat(storage, [
    { role: "user", content: "answered" },
    { role: "assistant", content: "yes" },
    { role: "user", content: "being answered" },
  ]);
  check("a pending question is read in full", readChat(storage).length === 3);
}

/* A long conversation can be asked and answered many times over. */
{
  const storage = memoryStorage();
  const many: StoredTurn[] = [];
  for (let index = 0; index < 120; index += 1) {
    many.push({ role: "user", content: `question ${index}` });
    many.push({ role: "assistant", content: `answer ${index}` });
  }
  writeChat(storage, many);
  const kept = readChat(storage);
  check("a long conversation is kept", kept.length === MAX_TURNS);
  check("the newest exchange is kept", kept[kept.length - 1]?.content === "answer 119");
}

console.log(failures ? `\n${failures} failing case(s).` : "\nAll cases pass.");
process.exit(failures ? 1 : 0);
