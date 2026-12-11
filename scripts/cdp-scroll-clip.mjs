/**
 * Scrolls the page to a Y offset, then clips a region of the viewport.
 *
 * Usage: node scripts/cdp-scroll-clip.mjs <url> <outPng> <scrollY> <x> <y> <w> <h> [scale]
 */

import { writeFile } from "node:fs/promises";

const [url, outPath, scrollArg, xArg, yArg, wArg, hArg, scaleArg] = process.argv.slice(2);
const scrollY = Number(scrollArg);
const x = Number(xArg);
const y = Number(yArg);
const w = Number(wArg);
const h = Number(hArg);
const scale = Number(scaleArg ?? 3);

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
  width: 1536, height: 872, deviceScaleFactor: 1, mobile: false,
}, sessionId);
await browser.send("Page.navigate", { url }, sessionId);
await new Promise((r) => setTimeout(r, 4000));

await browser.send("Runtime.evaluate", {
  expression: `window.scrollTo(0, ${scrollY}); document.documentElement.classList.add('lenis-stopped');`,
}, sessionId);
await new Promise((r) => setTimeout(r, 1500));

const shot = await browser.send("Page.captureScreenshot", {
  format: "png",
  clip: { x, y, width: w, height: h, scale },
}, sessionId);
await writeFile(outPath, Buffer.from(shot.data, "base64"));
console.error("wrote " + outPath);

await browser.send("Target.closeTarget", { targetId });
browser.close();
process.exit(0);
