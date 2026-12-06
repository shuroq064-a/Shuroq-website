/**
 * A probe for the route's own upstream request.
 *
 * It sends the exact body the route sends, so a rejection from Cloudflare
 * comes back with its own error message instead of a bare 502. It also shows
 * the frames as they arrive, which is how the shape of the model's own
 * stream was checked.
 *
 * Run with:
 *   node scripts/probe-upstream.mjs "What services does Shuroq offer?" 1
 */

import { readFileSync } from "node:fs";
import { SYSTEM_PROMPT, STOP_SEQUENCES } from "../app/api/assistant/reply-stream.ts";

const env = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
const pick = (key) =>
  (env.match(new RegExp(`^${key}\\s*=\\s*"?([^"\\r\\n]+)"?`, "m")) || [])[1]?.trim();

const accountId = pick("CLOUDFLARE_ACCOUNT_ID");
const token = pick("CLOUDFLARE_API_TOKEN");
const endpoint = `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/v1/chat/completions`;

const question = process.argv[2] ?? "What services does Shuroq offer?";
const rounds = Number(process.argv[3] ?? 1);

for (let round = 0; round < rounds; round += 1) {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "@cf/mistralai/mistral-small-3.1-24b-instruct",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: question },
      ],
      max_tokens: 600,
      temperature: 0.3,
      stop: STOP_SEQUENCES,
      stream: true,
    }),
  });

  const text = await response.text();
  const lines = text.split("\n").filter((line) => line.startsWith("data:"));
  const content = lines
    .filter((line) => !line.includes("[DONE]"))
    .map((line) => {
      try {
        const frame = JSON.parse(line.slice(5).trim());
        const value = frame?.choices?.[0]?.delta?.content;
        return typeof value === "string" ? value : value === undefined ? "" : String(value);
      } catch {
        return "";
      }
    })
    .join("");

  console.log(
    `round ${round + 1}: status ${response.status} frames ${lines.length} chars ${content.length}` +
      ` done ${lines.some((line) => line.includes("[DONE]"))}`,
  );

  if (!response.ok) {
    console.log(text.slice(0, 1200));
  } else if (content.length === 0) {
    /* An empty reply: the raw frames say why. */
    console.log(lines.slice(0, 4).join("\n").slice(0, 1200));
  } else {
    console.log("first frames:");
    for (const line of lines.slice(0, 16)) {
      const frame = JSON.parse(line.slice(5).trim());
      const value = frame?.choices?.[0]?.delta?.content;
      console.log("  " + (typeof value === "string" ? JSON.stringify(value) : String(value)));
    }
    console.log("---");
    console.log(content.slice(0, 200));
  }
}
