# Deployment Guide — Shuroq Website

_Last updated: 2026-12-07_

Everything needed to push, deploy and recover this project. No passwords or
tokens are stored in this file — only where to find them.

**Live sites**
- Production (Vercel): https://shuroq.vercel.app (alias https://shuroq-sigma.vercel.app)
- GitHub Pages (project site): https://shuroq064-a.github.io/Shuroqq/
- Static mirror (GitHub Pages user site): https://shuroq064-a.github.io/

---

## 1. Stack

| Item | Value |
| --- | --- |
| Framework | Next.js 16.4.5 (App Router) |
| React | 19.3.0 |
| Node | 24.15.0 |
| npm | 11.12.1 |
| Dev server | `npm run dev` → http://localhost:3000 |
| Build | `npm run build` → `npm run start` |
| Lint | `npm run lint` |
| Extra tooling | Agentation MCP (dev only, port 4747) |

---

## 2. Repositories

| Purpose | Remote name | URL | Branches |
| --- | --- | --- | --- |
| **Primary — deploy source** | `shuroq-website` | https://github.com/shuroq064-a/Shuroq-website.git | `main` (production), `variation-1` (working), `main2homepage` (homepage source) |
| **GitHub Pages site (published files)** | `Shuroqq` | https://github.com/shuroq064-a/Shuroqq.git | `main` (site output only) |
| GitHub Pages mirror (published files) | — | https://github.com/shuroq064-a/shuroq064-a.github.io | `main` (site output only) |
| Legacy — code migrated out | `origin` | https://github.com/shuroq064-a/shuroq-static-website.git | `main` only (`variation-1` deleted after migration) |
| Original source | `upstream` | https://github.com/Shuroq-Tech/shuroq-static-website.git | read reference |

The site is built from **`Shuroq-website`**. Do not push production work to
`shuroq-static-website`.

`Shuroqq` holds the built static export only — it is the repository GitHub
Pages serves from `https://shuroq064-a.github.io/Shuroqq/`.

```bash
git remote -v
```

---

## 3. Accounts

### GitHub

| Item | Value |
| --- | --- |
| Git author | Vuppala Akshay `<akshay.dunny08@gmail.com>` |
| Active CLI account | `shuroq064-a` (repo owner, `admin` on both repos) |
| Other CLI accounts | `VUPPALA-AKSHAY`, `Akshay392938` (read-only on these repos) |
| Token scopes (active) | `repo`, `workflow`, `gist`, `read:org` |
| Auth protocol | HTTPS |
| Local branch tracking | `variation-1` → `shuroq-website/variation-1` |

Check with:

```bash
gh auth status
git config user.name
git config user.email
```

### Vercel

| Item | Value |
| --- | --- |
| CLI user | `shuroq064-5343` |
| Login email | `shuroq064@gmail.com` |
| Auth method | GitHub OAuth (signed in with the `shuroq064-a` GitHub account) |
| Scope / team | `shuroq064-5343s-projects` (personal scope) |
| Project name | `shuroq` |
| Project ID | see `.vercel/project.json` (git-ignored) |
| Production domain | https://shuroq.vercel.app |
| Extra alias | https://shuroq-sigma.vercel.app (same project) |
| Dashboard | https://vercel.com/shuroq064-5343s-projects/shuroq |
| Framework preset | Next.js (`npm run build`, Next default output) |

Project link is stored locally in `.vercel/project.json` (git-ignored).

```bash
vercel whoami
vercel link --project shuroq   # re-link if the project/machine changes
vercel project inspect shuroq  # framework / node settings
```

> **Old Vercel account removed — project deleted.** The old account
> `honeyrao189-7273` (scope `vuppala-akshays-projects`) had its own project
> `shuroq` on `shuroq.vercel.app`. That account was logged in, the project was
> **deleted** (`vercel project rm shuroq --scope vuppala-akshays-projects`), and
> the CLI was logged back out. `shuroq.vercel.app` is now attached to the new
> project, so there is only one live site.

> **Git auto-deploy is connected.** The Vercel GitHub App is installed on
> `shuroq064-a/Shuroq-website`, so every push to `main` builds and promotes to
> production automatically. If it ever stops, re-check the app install at
> https://github.com/apps/vercel/installations and re-run
> `vercel git connect https://github.com/shuroq064-a/Shuroq-website`.

---

## 4. Where credentials live (never in the repo)

| Credential | Stored in | Notes |
| --- | --- | --- |
| GitHub token | OS keyring via `gh auth login` | Git over HTTPS reuses it; re-auth with `gh auth login` |
| Vercel token | `%APPDATA%\com.vercel.cli\Data\auth.json` | Created by `vercel login`; re-auth with `vercel login` |
| App environment variables | Vercel → Project → Settings → Environment Variables | Local values go in `.env.local` (git-ignored) |

Ignored by git (see `.gitignore`): `.env*`, `.vercel`, `.next`, `node_modules`,
`tsconfig.tsbuildinfo`, `.agentation.log`, `.baby-ui/`, `.stitch/`.

> Never commit tokens, `.env*` files or `.vercel/`. Rotate a token immediately
> if it is ever exposed.

---

## 5. Push workflow

```bash
git status
git add -A
git commit -m "Describe the change"

# working branch
git push shuroq-website variation-1:variation-1

# production branch
git push shuroq-website variation-1:main
```

Verify what landed:

```bash
git ls-remote --heads shuroq-website
```

---

## 6. Deploying

**Current setup — automatic.** Every push to the production branch `main` in
`shuroq064-a/Shuroq-website` triggers a Vercel build and promotes it to
production (`https://shuroq.vercel.app`). No manual step needed.

Manual deploy is still available from a local clone:

```bash
vercel          # preview deployment
vercel --prod   # production deployment → https://shuroq.vercel.app
```

**Re-connect if auto-deploy ever breaks** (Vercel GitHub App must be installed on
the repo — see section 3):

```bash
vercel git connect https://github.com/shuroq064-a/Shuroq-website
```

Production branch `main`.

### Build gotcha

Swiper reads the clock during render (autoplay), which Next 16 rejects while
prerendering (`blocking-prerender-current-time-client`). `Carousel_001` mounts
Swiper only after the first client render, so `/careers` builds statically —
keep that guard if the carousel is edited.

### Verifying production

```bash
curl -I https://shuroq.vercel.app/                 # 200
curl -I https://shuroq.vercel.app/careers          # 200
curl -I https://shuroq.vercel.app/about            # 200
curl -I https://shuroq.vercel.app/careers/index.html  # 307 → /careers
```

---

## 7. GitHub Pages (static mirror)

### 7.1 Project site — https://shuroq064-a.github.io/Shuroqq/

**Live:** https://shuroq064-a.github.io/Shuroqq/

| Item | Value |
| --- | --- |
| Site repo | `shuroq064-a/Shuroqq` (public project site → served from `/Shuroqq/`) |
| Pages source | `main` branch, `/` root, Jekyll disabled with `.nojekyll` |
| Source of truth | this repo (`main2homepage`), same as Vercel |
| Build script | `npm run build:pages` → `PAGES_EXPORT=1` + `NEXT_PUBLIC_BASE_PATH=/Shuroqq` |
| Publish script | `npm run publish:pages` → clone, replace, commit, push |

A project site is served from `/<repo>/` and not from the domain root, so
every root-absolute URL the app renders has to carry that prefix:

- `next.config.ts` reads `NEXT_PUBLIC_BASE_PATH` and sets `basePath`, which
  covers `next/link` and the generated `/_next/...` URLs.
- `lib/base-path.ts` exports `withBasePath()`, which covers everything the app
  points at by hand: `<img>` and `next/image` sources from `public/`, raw
  `<a href>` elements, the navigation and footer links, and the two API
  calls. `NEXT_PUBLIC_BASE_PATH` is inlined at build time, so the same
  helper works in client components and in the browser bundle.
- `scripts/build-pages.mjs` rebases the legacy static pages that live in
  `public/`, adds the `foo/index.html` aliases so both `/foo` and `/foo/`
  resolve, and copies the per-segment RSC payloads to the flat file names
  the client router asks for, so link prefetching finds them.

Publish after landing changes on `main2homepage`:

```powershell
npm run build:pages    # -> out/ (with .nojekyll and the aliases)
npm run publish:pages  # fresh clone, replace, commit, push to Shuroqq main
```

`npm run publish:pages` always clones fresh — the remote can move between
publishes, and publishing over a stale clone would silently revert files.
Override the target with `PAGES_REPO` / `PAGES_BRANCH` if needed.

Verify after ~1 minute:

```bash
curl -I https://shuroq064-a.github.io/Shuroqq/          # 200
curl -I https://shuroq064-a.github.io/Shuroqq/about/    # 200
```

Static limitations: GitHub Pages has no server runtime, so the redirects in
`next.config.ts` do not run and `/api/assistant` and `/api/contact` have no
backend — the assistant and the contact form only work on the Vercel
deployment.

### 7.2 User site mirror — https://shuroq064-a.github.io/

**Live:** https://shuroq064-a.github.io/

| Item | Value |
| --- | --- |
| Site repo | `shuroq064-a/shuroq064-a.github.io` (public user site → domain root) |
| Pages source | `main` branch, `/` root, Jekyll disabled with `.nojekyll` |
| Source of truth | this repo (`variation-1` → `main`), same as Vercel |
| Build script | `npm run build:pages` → sets `PAGES_EXPORT=1`, writes `out/` |

A user site repo is used instead of a project site because Pages serves project
sites from `/<repo>/`, while this app uses absolute `/…` links, images and
scripts. Serving from the domain root keeps every URL working unchanged.
With `PAGES_EXPORT=1`, `next.config.ts` enables `output: "export"`, unoptimized
images and no PPR/redirects; normal Vercel builds are unaffected.

Publish after landing changes on `main`. Full worked example (PowerShell,
2026-12-02 — a fresh clone is used so the publish never mixes with other
checkouts):

```powershell
# 1. Build the static export from the commit that is live on main.
npm run build:pages # → out/ (117 items, .nojekyll, foo/index.html aliases)

# 2. Fresh clone of the Pages repo (one-off; reuse it for later publishes).
git clone https://github.com/shuroq064-a/shuroq064-a.github.io.git `
  C:\Users\Akshay\AppData\Local\Temp\opencode\pages-clone

# 3. Replace the repo's files with out/* (keep .git!).
$pages = "C:\Users\Akshay\AppData\Local\Temp\opencode\pages-clone"
Get-ChildItem $pages -Force | Where-Object { $_.Name -ne ".git" } |
  Remove-Item -Recurse -Force
Get-ChildItem out -Force | Copy-Item -Destination $pages -Recurse -Force

# 4. Commit and push — the push itself triggers the Pages deploy.
git -C $pages add -A
git -C $pages commit -m "Publish Shuroq static export"
git -C $pages push origin main
```

Gotchas learned from real publishes:

- **Always a fresh clone** (or `git pull` first). The remote can move (e.g.
  `Publish ridgeline mobile labels` from another account); publishing over a
  stale clone would silently revert those files.
- **Delete everything except `.git`** before copying — the export never
  contains every old file, and leftovers (stale hashed chunks, removed
  branding images, old manifest files) would stay live forever.
- **The commit reports hundreds of changed files — that is normal.** Next.js
  regenerates hashed `_next/static/chunks/*` per build and deletes the old
  ones; a text-only diff of a few files usually means the build was stale.
- **Do not copy `.next/` or `node_modules/`** — only `out/*` goes to the repo.
- **PowerShell**: `Copy-Item -Force` on directories merges; that is fine
  after the wipe, but never skip the wipe step.

Verify after ~1 minute (Pages deploys on push, no manual step):

```bash
curl -I https://shuroq064-a.github.io/ # 200 (also /about, /careers, /services)
```

Confirm the publish actually took: the homepage's referenced
`_next/static/chunks/*.css` filename should match the one in the fresh
`out/index.html` — old chunk names mean the deploy hasn't propagated yet.

Publishing is a manual step (two repos, no cross-repo CI token); each push to
the Pages repo's `main` goes live automatically through its branch source.

Static limitations: server redirects in `next.config.ts` don't run on Pages,
and `/api/contact` has no server, so the contact form falls back to `mailto:`.
`scripts/build-pages.mjs` writes `.nojekyll` plus `foo/index.html` aliases so
both `/foo` and `/foo/` resolve.

Verify: `curl -I https://shuroq064-a.github.io/` → 200 (also `/about`, `/careers`).

Recent updates (2026-12-01):
- Branding: added `components/brand/brand.tsx` (icon + wordmark) used in the nav
  bar and every footer; favicon is now the Shuroq brand icon.
- Nav wordmark keeps its original colours in both themes; the circular icon was
  removed from the nav lockup (still shown in footers).
- Contact form falls back to `mailto:contact@shuroq.com` on the static site.
- Repository cleanup: all `.md` files except `README.md` are gitignored (kept
  locally); removed unused `IMAGES3/`, `images2/`, `careersimages/`, root junk
  and editor folders from git; renamed branding JPGs to `brand-logo.jpg` /
  `brand-icon.jpg`.
- Latest source commits: `9a0d4df` (visual pass: mobile hero flare strip,
  orbital wheel scroll tuning, centered footer wordmark, hover/contrast
  fixes; pushed to `variation-1` and `main`), `7eb52fe` (mobile parity sweep),
  `52c4bea` (mobile responsiveness fixes). Latest Pages publish: commit
  `dd559b0` ("Publish Shuroq static export", 2026-12-02) on
  `shuroq064-a/shuroq064-a.github.io` (`main`), built from `9a0d4df`.

### Mobile parity sweep (2026-12-01)

Every route was audited at 320/375/400px with headless Chrome (CDP device
metrics, no Playwright). Components now keep their desktop content on a phone:

- **Skill rubrics** — folded table columns (`Expected level`, `What good looks
  like`) reappear as a second line under each row; short headers (`Area`,
  `Share`) stop the header strip truncating; treemap role names wrap to two lines
  with a taller header reserved; inner tiles take a smaller face so long area
  names stay readable, and a tap opens them at full size.
- **Services cards** — title, subtitle and pill stack at ≤430px instead of
  ellipsising the name.
- **Bar charts / sparklines / usage meter** — long periods and category names
  wrap (they were nowrap and ran past the card); the meter legend drops to one
  column at ≤480px.
- **Ridgeline (response times)** — the service names keep their full text instead
  of "pa…"; the name gutter widens on a phone and the ticks step down a size so
  the scale stays spaced.
- **Contact** — the three channels keep their own line of meta text (response
  time, opening hours, office) and wrap as full-width rows, instead of the last
  one being cut off and the meta line being hidden.
- **Code blocks** — the header wraps to two rows so the full file path, language
  and the labelled "Copy code" action all stay (the action used to become a bare
  icon at ≤420px).
- **Onboarding checklist** — the "Hide" button keeps its word at ≤380px; the
  title takes its own row instead of breaking mid-word.
- **Blog pagination** — "Previous"/"Next" keep their words; the numbers take the
  first line and the steps share the second.
- **Newsletter card** — the date and reading time stay when a recipient is shown.
- **Comparison tables** — the narrow stacked layout still fits its action pill.
- **Fission experts** — removed a stray ":" label cell; names wrap on words.
- **Where we work ("HoverExpand")** — tapping a row on a phone now shows the
  sector description that desktop gets on hover.
- **Donut legend / blog bylines / tree view** — labels wrap or tighten instead of
  ending in an ellipsis.

Nothing is deleted from the mobile view: every section, column and control is
still rendered, reflowed or reachable by one tap (tree-table detail line, chart
legend, channel rows, treemap zoom, comparison-table picker).

### Visual pass — mobile spacing, footer, orbit scroll (2026-12-02)

- **Hero flare (mobile)** — the flare strip got a dedicated 120px band at the
  hero bottom; heroes reserve 150px bottom padding at ≤1024px, so the glow no
  longer overlaps CTAs. Applied to shared `hero-band` pages and the custom
  `/services` hero.
- **Orbital services wheel (`/`)** — mobile title rail now sits a fixed 32px
  below the focused card's *resting* position (computed from ring geometry
  once, not per-frame), so it never rides the card animation. Scroll mapping
  is linear (`scrollSensitivity={1}`) with `turns={0.5}` across
  `scrollLength={700}` and a hard 90°/s rotation cap — the ring can no longer
  spin faster than the eye can follow.
- **Footer wordmark (mobile)** — centered instead of left-aligned; hands keep
  ~144px vertical clearance at 320/390px.
- **Hover/contrast fixes** — `.btn-white` hover is now
  `color-mix(in srgb, var(--fg) 4%, var(--bg))` so it stays on-theme on
  inverted bands; the base `a { color: inherit }` reset moved into
  `@layer base` so Tailwind text-color utilities win (fixed grey text on the
  `/services` dialog CTA).
- **Lint** — `.stitch/**` added to eslint global ignores (local-only tooling);
  `skiper47` mounts Swiper via `useSyncExternalStore` instead of
  setState-in-effect. `npm run lint` is now clean of errors.

Remaining audit hits are intentional: the orbital image wheel, Swiper on
careers, the draggable CI/CD carousel, the closed filter menu, and progress
fills that slide under their track.

> This file **is tracked** (`.gitignore` has `*.md` with `!README.md` and
> `!DEPLOYMENT.md` — see commit `2b6c401` "Track DEPLOYMENT.md"), so these
> notes ship with the repo and are pushed to GitHub. It contains no secrets —
> keep it that way.

---

## 8. Pre-push checklist

```bash
npx tsc --noEmit        # types
npm run lint            # lint
npm run build           # production build
```

Then confirm the routes respond:

- `/` — home
- `/about` — about
- `/careers` — careers
- Legacy `*.html` URLs → 307 redirects (see `next.config.ts`)

---

## 9. Migration record — 2026-11-09

1. Work on `shuroq-static-website` branch `variation-1` was pushed to
   `Shuroq-website` as both `main` and `variation-1`
   (commit `418ba07`, pushed as `8cf4170..418ba07`).
2. Pushed commits verified on the remote (`git ls-remote --heads shuroq-website`
   shows `418ba07` on both branches).
3. Backup tag `backup-variation-1-pre-migration` (`8cf4170`) pushed to
   `Shuroq-website` so the old branch tip stays reachable.
4. Branch `variation-1` was then deleted from `shuroq-static-website`
   (`main` and every other team branch left intact).

Rollback: the same commit is reachable from `Shuroq-website` (`main`,
`variation-1`, tag `backup-variation-1-pre-migration`) and from the local
clone. Restore the old branch with:

```bash
git push origin 8cf4170:refs/heads/variation-1
```
