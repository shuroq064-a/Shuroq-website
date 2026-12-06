/**
 * A tiny Chrome DevTools Protocol helper.
 *
 * It opens a page, runs one piece of JavaScript in it and prints the result
 * as JSON. It is used to measure the home page, so the layout questions are
 * answered by the browser rather than by guesswork.
 *
 * Usage: node scripts/cdp-eval.mjs <url> <script-file>
 */

import { readFile } from "node:fs/promises";

const [url, scriptPath] = process.argv.slice(2);
if (!url || !scriptPath) {
  console.error("usage: node scripts/cdp-eval.mjs <url> <script-file>");
  process.exit(1);
}

const endpoint = process.env.CDP_ENDPOINT ?? "http://127.0.0.1:9333";

/** Opens a websocket and returns a small client for it. */
async function connect(url) {
  const socket = new WebSocket(url);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });

  let nextId = 0;
  const pending = new Map();

  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    const entry = pending.get(message.id);
    if (!entry) return;
    pending.delete(message.id);
    if (message.error) entry.reject(new Error(JSON.stringify(message.error)));
    else entry.resolve(message.result);
  });

  return {
    send(method, params = {}, sessionId) {
      const id = ++nextId;
      const payload = { id, method, params };
      if (sessionId) payload.sessionId = sessionId;
      socket.send(JSON.stringify(payload));
      return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
    },
    close() {
      socket.close();
    },
  };
}

const version = await (await fetch(`${endpoint}/json/version`)).json();
const browser = await connect(version.webSocketDebuggerUrl);
const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });

await browser.send("Page.enable", {}, sessionId);
await browser.send("Runtime.enable", {}, sessionId);
await browser.send("Emulation.setDeviceMetricsOverride", {
  width: 1536,
  height: 872,
  deviceScaleFactor: 1,
  mobile: false,
}, sessionId);

await browser.send("Page.navigate", { url }, sessionId);

/* Give the page time to settle: fonts, images and the entrance animations. */
await new Promise((resolve) => setTimeout(resolve, 3500));

const script = await readFile(scriptPath, "utf8");
const result = await browser.send("Runtime.evaluate", {
  expression: script,
  returnByValue: true,
  awaitPromise: true,
}, sessionId);

console.log(JSON.stringify(result.result?.value ?? result, null, 2));

await browser.send("Target.closeTarget", { targetId });
browser.close();
process.exit(0);
