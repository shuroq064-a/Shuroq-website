/**
 * Captures the nav over page content at a given theme, scroll offset and
 * device pixel ratio — the three things that change how the glass rasterises.
 *
 * Usage: node scripts/cdp-nav-probe.mjs <url> <outPrefix> <theme> <scrollY> <dpr>
 */

import { writeFile } from "node:fs/promises";

const [url, outPrefix, theme, scrollArg, dprArg] = process.argv.slice(2);
const scrollY = Number(scrollArg ?? 1100);
const dpr = Number(dprArg ?? 1.25);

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
await browser.send("Emulation.setEmulatedMedia", {
  features: [{ name: "prefers-reduced-motion", value: "reduce" }],
}, sessionId);
await browser.send("Emulation.setDeviceMetricsOverride", {
  width: 1536, height: 872, deviceScaleFactor: dpr, mobile: false,
}, sessionId);
await browser.send("Page.navigate", { url }, sessionId);
await new Promise((r) => setTimeout(r, 3000));
await browser.send("Runtime.evaluate", {
  expression: `localStorage.setItem('theme', ${JSON.stringify(theme)});`,
}, sessionId);
await browser.send("Page.reload", {}, sessionId);
await new Promise((r) => setTimeout(r, 4500));
await browser.send("Runtime.evaluate", {
  expression: `window.scrollTo(0, ${scrollY});`,
}, sessionId);
await new Promise((r) => setTimeout(r, 1500));

const info = await browser.send("Runtime.evaluate", {
  expression: `JSON.stringify({
    theme: document.documentElement.className,
    nav: (() => {
      const el = document.querySelector('.nav-glass');
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), radius: cs.borderRadius, bf: cs.backdropFilter };
    })(),
    btn: (() => {
      const b = document.querySelector('.mobile-menu-btn');
      const r = b.getBoundingClientRect();
      return { display: getComputedStyle(b).display, w: Math.round(r.width), visible: r.width > 0 && getComputedStyle(b).display !== 'none' };
    })(),
  })`,
  returnByValue: true,
}, sessionId);
console.log(info.result?.value);

const clip = { x: 250, y: scrollY + 0, width: 1030, height: 110, scale: 1 };
const s = await browser.send("Page.captureScreenshot", { format: "png", clip }, sessionId);
await writeFile(`${outPrefix}.png`, Buffer.from(s.data, "base64"));
console.error("wrote " + outPrefix + ".png");

await browser.send("Target.closeTarget", { targetId });
browser.close();
process.exit(0);
