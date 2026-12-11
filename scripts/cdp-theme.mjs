/**
 * Opens the page with a stored theme and captures the top of the page.
 *
 * Usage: node scripts/cdp-theme.mjs <url> <outPng> <theme> [width] [height]
 */

import { writeFile } from "node:fs/promises";

const [url, outPath, theme, widthArg, heightArg] = process.argv.slice(2);
const width = Number(widthArg ?? 1536);
const height = Number(heightArg ?? 872);

const endpoint = process.env.CDP_ENDPOINT ?? "http://127.0.0.1:9333";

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
  width, height, deviceScaleFactor: 1, mobile: false,
}, sessionId);

/* Seed the stored theme before the document's own script reads it. */
await browser.send("Page.navigate", { url: "about:blank" }, sessionId);
await new Promise((r) => setTimeout(r, 300));
await browser.send("Page.navigate", { url }, sessionId);
await new Promise((r) => setTimeout(r, 2500));
await browser.send("Runtime.evaluate", {
  expression: `localStorage.setItem('theme', ${JSON.stringify(theme)});`,
}, sessionId);
await browser.send("Page.reload", {}, sessionId);
await new Promise((r) => setTimeout(r, 4500));

const info = await browser.send("Runtime.evaluate", {
  expression: `JSON.stringify({
    htmlClass: document.documentElement.className,
    bodyBg: getComputedStyle(document.body).backgroundColor,
    navBtn: (() => {
      const b = document.querySelector('.mobile-menu-btn');
      if (!b) return null;
      const r = b.getBoundingClientRect();
      return { display: getComputedStyle(b).display, w: Math.round(r.width), h: Math.round(r.height) };
    })(),
  })`,
  returnByValue: true,
}, sessionId);
console.log(info.result?.value);

const shot = await browser.send("Page.captureScreenshot", {
  format: "png",
  clip: { x: 0, y: 0, width, height: Math.min(height, 260), scale: 1 },
}, sessionId);
await writeFile(outPath, Buffer.from(shot.data, "base64"));
console.error("wrote " + outPath);

await browser.send("Target.closeTarget", { targetId });
browser.close();
process.exit(0);
