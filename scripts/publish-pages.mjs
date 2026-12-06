// Publish the static export to the GitHub Pages project site.
//
// The site is published as a GitHub Pages *project* site, so the exported
// files are the whole repository: GitHub Pages serves them from
// https://shuroq064-a.github.io/Shuroqq/.
//
// The export has to be built first (npm run build:pages), because the base
// path is inlined into the bundle at build time.
//
// Run with: npm run publish:pages

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const root = process.cwd();
const outDir = path.join(root, "out");
if (!fs.existsSync(outDir)) {
  console.error("out/ is missing - run `npm run build:pages` first.");
  process.exit(1);
}

const repo = process.env.PAGES_REPO ?? "https://github.com/shuroq064-a/Shuroqq.git";
const branch = process.env.PAGES_BRANCH ?? "main";
const workDir = path.join(os.tmpdir(), "shuroqq-pages");

function git(args, cwd, { allowFail = false } = {}) {
  const result = spawnSync("git", args, { cwd, stdio: "inherit" });
  if (result.status !== 0 && !allowFail) process.exit(result.status ?? 1);
  return result.status === 0;
}

// A fresh clone every time: the remote can move between publishes, and
// publishing over a stale clone would silently revert those files.
if (fs.existsSync(workDir)) fs.rmSync(workDir, { recursive: true, force: true });
fs.mkdirSync(workDir, { recursive: true });

console.log(`\nCloning ${repo} ...`);
git(["clone", repo, workDir], root, { allowFail: true });
if (!fs.existsSync(path.join(workDir, ".git"))) {
  console.error("Clone failed.");
  process.exit(1);
}

// Replace the repository's files with the export (keep .git).
for (const entry of fs.readdirSync(workDir)) {
  if (entry === ".git") continue;
  fs.rmSync(path.join(workDir, entry), { recursive: true, force: true });
}
fs.cpSync(outDir, workDir, { recursive: true });

git(["add", "-A"], workDir);
git(["commit", "-m", "Publish Shuroq static export"], workDir);
git(["push", "origin", `HEAD:${branch}`], workDir);

console.log(`\nPushed the static export to ${repo} (${branch}).`);
