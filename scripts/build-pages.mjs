// Build the site as a static export for GitHub Pages and make the output safe
// for a static file server:
//   - .nojekyll stops GitHub Pages from running Jekyll over Next's `_next/` dir
//   - every `foo.html` also gets a `foo/index.html`, so both `/foo` and `/foo/`
//     resolve (the site mixes links with and without a trailing slash)
// Run with: npm run build:pages

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const env = { ...process.env, PAGES_EXPORT: "1" };
const command = process.platform === "win32" ? "next.cmd" : "next";

const build = spawnSync(path.join(root, "node_modules", ".bin", command), ["build"], {
  cwd: root,
  env,
  stdio: "inherit",
  shell: process.platform === "win32",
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
visit(outDir);

console.log(`\nGitHub Pages export ready in out/ (${duplicated} index.html aliases created).`);
