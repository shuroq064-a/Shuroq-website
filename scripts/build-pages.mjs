// Build the site as a static export for GitHub Pages and make the output safe
// for a static file server:
//   - .nojekyll stops GitHub Pages from running Jekyll over Next's `_next/` dir
//   - every `foo.html` also gets a `foo/index.html`, so both `/foo` and `/foo/`
//     resolve (the site mixes links with and without a trailing slash)
// Run with: npm run build:pages
//
// The site is published as a GitHub Pages *project* site
// (shuroq064-a/Shuroqq), so it is served from "/Shuroqq" and not from the
// domain root. NEXT_PUBLIC_BASE_PATH carries that prefix into the build:
// Next.js adds it to next/link and to the generated `/_next/...` URLs, and
// lib/base-path.ts adds it to the URLs the app renders by hand.

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "/Shuroqq";
const env = { ...process.env, PAGES_EXPORT: "1", NEXT_PUBLIC_BASE_PATH: basePath };
const nextCli = path.join(root, "node_modules", "next", "dist", "bin", "next");

const build = spawnSync(process.execPath, [nextCli, "build"], {
  cwd: root,
  env,
  stdio: "inherit",
});
if (build.status !== 0) process.exit(build.status ?? 1);

const outDir = path.join(root, "out");
if (!fs.existsSync(outDir)) throw new Error("Build did not produce an out/ directory");

fs.writeFileSync(path.join(outDir, ".nojekyll"), "");

let duplicated = 0;
function visit(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== ".legacy" && !entry.name.startsWith("_")) visit(full);
      continue;
    }
    if (!entry.name.endsWith(".html")) continue;
    if (["index.html", "404.html", "_not-found.html"].includes(entry.name)) continue;

    const targetDir = full.slice(0, -".html".length);
    fs.mkdirSync(targetDir, { recursive: true });
    fs.copyFileSync(full, path.join(targetDir, "index.html"));
    duplicated++;
  }
}

/*
 * The legacy static pages that live in public/ are copied into the export
 * as they are, so their root-absolute links and assets still point at the
 * domain root. Rewrite them to the base path, the same way the app's own
 * URLs are prefixed. This runs before the aliases are made, so the aliases
 * pick up the rewritten pages too.
 */
let legacyFixed = 0;
const publicDir = path.join(root, "public");
function rewriteLegacy(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      rewriteLegacy(full);
      continue;
    }
    if (!entry.name.endsWith(".html")) continue;

    const target = path.join(outDir, path.relative(publicDir, full));
    if (!fs.existsSync(target)) continue;
    const code = fs.readFileSync(target, "utf8");
    const next = code.replace(
      /\b(href|src|poster|data-src)\s*=\s*"(\/[^"]*)"/g,
      (match, attr, value) => {
        if (value.startsWith("//")) return match;
        if (value === basePath || value.startsWith(`${basePath}/`)) return match;
        return `${attr}="${basePath}${value}"`;
      },
    );
    if (next !== code) {
      fs.writeFileSync(target, next, "utf8");
      legacyFixed++;
    }
  }
}
rewriteLegacy(publicDir);

/*
 * Next.js writes the per-segment RSC payloads as a directory tree
 * ("services/__next.services/__PAGE__.txt"), but the client router asks for
 * them as one flat file name ("services/__next.services.__PAGE__.txt"). Copy
 * each payload next to its directory under the flat name the router expects,
 * so link prefetching finds them instead of 404-ing.
 */
let aliased = 0;
function flattenSegmentPayloads(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const full = path.join(dir, entry.name);
    if (entry.name.startsWith("__next.")) {
      const collect = (current, prefix) => {
        for (const child of fs.readdirSync(current, { withFileTypes: true })) {
          if (child.isDirectory()) {
            collect(path.join(current, child.name), `${prefix}.${child.name}`);
          } else if (child.name.endsWith(".txt")) {
            const flat = path.join(dir, `__next${prefix}.${child.name}`);
            fs.writeFileSync(flat, fs.readFileSync(path.join(current, child.name)));
            aliased++;
          }
        }
      };
      collect(full, entry.name.slice("__next".length));
      continue;
    }
    flattenSegmentPayloads(full);
  }
}
flattenSegmentPayloads(outDir);

visit(outDir);

console.log(
  `\nGitHub Pages export ready in out/ (${duplicated} index.html aliases created, ${legacyFixed} legacy pages rebased, ${aliased} RSC payload aliases, base path "${basePath}").`,
);
