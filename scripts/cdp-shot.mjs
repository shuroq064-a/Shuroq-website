/**
 * Opens a page at a given viewport and writes a PNG screenshot plus a small
 * JSON report about the nav glass and the mobile menu button.
 *
 * Usage: node scripts/cdp-shot.mjs <url> <outPng> [width] [height]
 */

import { writeFile } from "node:fs/promises";

const [url, outPath, widthArg, heightArg] = process.argv.slice(2);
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
  width,
  height,
  deviceScaleFactor: 1,
  mobile: false,
}, sessionId);

await browser.send("Page.navigate", { url }, sessionId);
await new Promise((resolve) => setTimeout(resolve, 4000));

const report = await browser.send("Runtime.evaluate", {
  expression: `(() => {
    const box = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return {
        rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
        display: cs.display,
        borderRadius: cs.borderRadius,
        backdropFilter: cs.backdropFilter,
        overflow: cs.overflow,
        position: cs.position,
      };
    };
    const nav = document.querySelector('.nav-glass');
    const btn = document.querySelector('.mobile-menu-btn');
    const navEl = document.querySelector('nav.nav');
    // Anything painting a backdrop filter near the top of the page.
    const filters = [...document.querySelectorAll('*')].filter((el) => {
      const cs = getComputedStyle(el);
      return (cs.backdropFilter && cs.backdropFilter !== 'none') || cs.webkitBackdropFilter !== 'none';
    }).slice(0, 12).map((el) => ({
      tag: el.tagName,
      cls: el.className?.toString?.().slice(0, 90),
      ...box(el),
    }));
    return JSON.stringify({
      viewport: { w: innerWidth, h: innerHeight },
      navGlass: box(nav),
      nav: box(navEl),
      mobileBtn: box(btn),
      mobileBtnVisible: btn ? btn.getBoundingClientRect().width > 0 : null,
      filters,
    });
  })()`,
  returnByValue: true,
}, sessionId);

console.log(report.result?.value ?? JSON.stringify(report));

const shot = await browser.send("Page.captureScreenshot", { format: "png" }, sessionId);
await writeFile(outPath, Buffer.from(shot.data, "base64"));
console.error("wrote " + outPath);

await browser.send("Target.closeTarget", { targetId });
browser.close();
process.exit(0);
