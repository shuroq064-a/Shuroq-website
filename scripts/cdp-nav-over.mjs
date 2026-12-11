/**
 * Puts the sticky nav over page content and captures it, twice: once as
 * rendered, and once with the SVG refraction removed from the backdrop
 * filter. The two images show whether the sharp corners come from the
 * refraction filter or from the element's own clipping.
 *
 * Usage: node scripts/cdp-nav-over.mjs <url> <outPrefix> <scrollY>
 */

import { writeFile } from "node:fs/promises";

const [url, outPrefix, scrollArg] = process.argv.slice(2);
const scrollY = Number(scrollArg ?? 1100);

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

/* Reduced motion turns off Lenis, so the page scrolls natively and the
   sticky nav lands exactly where we ask for it. */
await browser.send("Emulation.setEmulatedMedia", {
  features: [{ name: "prefers-reduced-motion", value: "reduce" }],
}, sessionId);
await browser.send("Emulation.setDeviceMetricsOverride", {
  width: 1536, height: 872, deviceScaleFactor: 1, mobile: false,
}, sessionId);
await browser.send("Page.navigate", { url }, sessionId);
await new Promise((r) => setTimeout(r, 4500));

await browser.send("Runtime.evaluate", {
  expression: `window.scrollTo(0, ${scrollY});`,
}, sessionId);
await new Promise((r) => setTimeout(r, 1500));

const pos = await browser.send("Runtime.evaluate", {
  expression: "JSON.stringify({ scrollY: Math.round(scrollY) })",
  returnByValue: true,
}, sessionId);
console.error("scroll: " + pos.result?.value);

async function shot(name, clip) {
  const s = await browser.send("Page.captureScreenshot", { format: "png", clip }, sessionId);
  await writeFile(`${outPrefix}-${name}.png`, Buffer.from(s.data, "base64"));
  console.error(`wrote ${outPrefix}-${name}.png`);
}

/* Screenshot clips are in page coordinates, not viewport coordinates, so the
   sticky nav sits at scrollY + 16. */
const clip = { x: 290, y: scrollY + 6, width: 950, height: 90, scale: 2.5 };
await shot("as-is", clip);

/* Same view with the refraction filter dropped, so only the blur remains. */
await browser.send("Runtime.evaluate", {
  expression: `(() => {
    const el = document.querySelector('.nav-glass');
    el.style.backdropFilter = 'blur(6px) saturate(1.28)';
    el.style.webkitBackdropFilter = 'blur(6px) saturate(1.28)';
  })()`,
}, sessionId);
await new Promise((r) => setTimeout(r, 600));
await shot("no-refraction", clip);

/* And with the blur dropped too, so only the refraction remains. */
await browser.send("Runtime.evaluate", {
  expression: `(() => {
    const el = document.querySelector('.nav-glass');
    const id = el.style.backdropFilter.match(/url\\("#([^"]+)"\\)/)?.[1];
    el.style.backdropFilter = 'url(#' + id + ')';
    el.style.webkitBackdropFilter = 'url(#' + id + ')';
  })()`,
}, sessionId);
await new Promise((r) => setTimeout(r, 600));
await shot("refraction-only", clip);

await browser.send("Target.closeTarget", { targetId });
browser.close();
process.exit(0);
