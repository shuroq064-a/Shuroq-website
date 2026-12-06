# `main2homepage` — Branch Deployment Guide

_Last updated: 2026-12-07_

This file documents the `main2homepage` branch only: what it is, where it
lives, how it is published to GitHub Pages under `/Shuroqq/`, how to verify it,
and how to recover it. The general deployment notes for the repository (Vercel,
the old user-site mirror, accounts, credentials) stay in `DEPLOYMENT.md` — this
file does not repeat them.

---

## 1. What this branch is

`main2homepage` is the working branch of the rebuilt Shuroq homepage and its
sibling pages. It carries:

- the new homepage (featured spotlight, pointer lighting, tile beams),
- the AI assistant (`/api/assistant`, streaming, Markdown rendering,
  sanitisation, prompt-leak guards, rolling context, persistence, reset),
- the mobile navigation (it reuses the desktop panel, its labels, chevrons and
  grouping),
- and the **sub-path (`basePath`) support** that lets the same build be
  published to a GitHub Pages *project* site, which is served from a folder
  instead of the domain root.

The branch is the source of truth for the static export. Vercel builds the
same commit, but only from the branch that is wired to the production project.

---

## 2. Where it is pushed

| Item | Value |
| --- | --- |
| Branch name | `main2homepage` |
| Remote | `shuroq-website` |
| Remote URL | https://github.com/shuroq064-a/Shuroq-website.git |
| Branch URL | https://github.com/shuroq064-a/Shuroq-website/tree/main2homepage |
| Local checkout | `C:\Users\Akshay\Desktop\shuroq-static-website` (this repo, branch `main2homepage`) |
| Other branches on that remote | `main` (production, untouched by this work), `variation-1` (untouched) |

```bash
git branch --show-current      # main2homepage
git remote -v                  # shuroq-website → Shuroq-website.git
git ls-remote --heads shuroq-website
git push shuroq-website main2homepage:main2homepage
```

`main` and `variation-1` on `Shuroq-website` are **not** touched by this
branch. Only `main2homepage` moves.

---

## 3. Where it is live

| Site | URL | Built from | Notes |
| --- | --- | --- | --- |
| **GitHub Pages project site (primary for this branch)** | **https://shuroq064-a.github.io/Shuroqq/** | `main2homepage` → static export | Static only — no server runtime |
| Vercel production | https://shuroq.vercel.app | the branch Vercel is wired to | The only deployment with a working `/api/assistant` and `/api/contact` |
| Vercel alias | https://shuroq-sigma.vercel.app | same project | |
| Old user-site mirror | https://shuroq064-a.github.io/ | an older `main` build | Left untouched on purpose |

The published URL is `https://shuroq064-a.github.io/Shuroqq/` — the folder
name is the repository name, not a branch name, so no branch name leaks into
the public URL.

---

## 4. The static site repository

| Item | Value |
| --- | --- |
| Repository | https://github.com/shuroq064-a/Shuroqq |
| Visibility | public |
| Branch | `main` |
| Contents | the built export only — HTML, CSS, JS, RSC payloads and every file from `public/` |
| Pages source | `main` branch, `/` root, Jekyll disabled with `.nojekyll` |
| Pages URL | https://shuroq064-a.github.io/Shuroqq/ |

The repository is a *deployment* repository. It is never edited by hand and
never contains source code — it is replaced wholesale on every publish.

Pages settings are managed through the API:

```bash
gh api -X POST repos/shuroq064-a/Shuroqq/pages \
  -f "source[branch]=main" -f "source[path]=/"

gh api repos/shuroq064-a/Shuroqq/pages
gh api repos/shuroq064-a/Shuroqq/pages/builds/latest
```

---

## 5. How the sub-path works

GitHub Pages serves a *project* site from `https://<user>.github.io/<repo>/`,
so the site does not live at the domain root there. Every root-absolute URL
has to carry the `/Shuroqq` prefix. Three pieces work together:

1. **`next.config.ts`** reads `NEXT_PUBLIC_BASE_PATH` and sets Next's
   `basePath`. That covers `next/link` and every generated `/_next/...` URL
   (scripts, stylesheets, chunk preloads).

   ```ts
   const isPagesExport = process.env.PAGES_EXPORT === "1";
   const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
   ...
   ...(basePath ? { basePath } : {}),
   ```

2. **`lib/base-path.ts`** (new in this branch) exports `withBasePath()`, which
   prefixes the URLs the app points at *by hand* — the ones Next.js does not
   know about:

   | What | Where |
   | --- | --- |
   | `public/` images (`<img>`, `next/image`) | `app/layout.tsx`, `components/brand/brand.tsx`, `components/arc/lib/media.ts`, the page data files, … |
   | Raw `<a href="/…">` anchors | the page files, `components/industry/industry-page.tsx`, `components/services/service-shell.tsx`, `components/home/shuroq-assistant.tsx` |
   | Navigation and footer links | `components/unlumen-ui/motion-navigation-menu.tsx`, `components/arc/blocks/site-footer/site-footer.tsx` |
   | The other raw anchors in the Arc blocks | `comparison-table`, `cta-section`, `faq-section`, `newsletter-signup`, `cards/CardStampArc.tsx` |
   | The two API calls | `components/home/shuroq-assistant.tsx`, `components/contact/contact-panels.tsx` |

   `NEXT_PUBLIC_*` variables are inlined by Next at build time, so the same
   helper works in server components, in client components and in the browser
   bundle. It is idempotent: a path that already carries the prefix is left
   alone, and absolute URLs, `mailto:`, `tel:` and fragments are untouched.

   On the domain-root deployments (Vercel, the old user-site mirror)
   `NEXT_PUBLIC_BASE_PATH` is empty, `withBasePath()` returns the path
   unchanged, and nothing changes at all.

3. **`scripts/build-pages.mjs`** post-processes the export:

   - writes `.nojekyll`,
   - rebases the legacy static pages that live in `public/` (they are copied
     into the export verbatim, so their own root-absolute links need the
     prefix too),
   - creates a `foo/index.html` next to every `foo.html`, so both `/foo` and
     `/foo/` resolve — the site mixes links with and without a trailing slash,
   - and copies each per-segment RSC payload to the flat file name the client
     router asks for. Next.js writes them as a directory tree
     (`services/__next.services/__PAGE__.txt`) while the router requests
     `services/__next.services.__PAGE__.txt`; without the copy, every link
     prefetch 404s.

---

## 6. Build and publish

### 6.1 One command

```powershell
npm run build:pages     # -> out/
npm run publish:pages   # clone, replace, commit, push to Shuroqq main
```

`npm run publish:pages` runs `scripts/publish-pages.mjs`, which:

1. refuses to run if `out/` is missing,
2. clones `https://github.com/shuroq064-a/Shuroqq.git` into a fresh temp
   directory (a fresh clone every time — the remote can move between
   publishes, and publishing over a stale clone silently reverts files),
3. deletes everything in the clone except `.git`,
4. copies `out/*` in,
5. commits and pushes to `main`.

Override the target with `PAGES_REPO` and `PAGES_BRANCH` if needed.

### 6.2 What `npm run build:pages` sets

| Variable | Value | Why |
| --- | --- | --- |
| `PAGES_EXPORT=1` | `1` | turns on `output: "export"`, unoptimized images, and no PPR/redirects in `next.config.ts` |
| `NEXT_PUBLIC_BASE_PATH` | `/Shuroqq` (overridable) | the sub-path the site is served from; it is inlined into the bundle |

```bash
NEXT_PUBLIC_BASE_PATH=/Shuroqq npm run build:pages   # explicit
```

### 6.3 The export

| Item | Count |
| --- | --- |
| HTML pages (`.html` + the `index.html` aliases) | 86 |
| RSC payloads (`.txt`) | 174 |
| JS chunks | 88 |
| CSS files | 45 |
| Files copied from `public/` | 273 (all of them — nothing is dropped) |

### 6.4 Manual publish (equivalent, without the script)

```powershell
npm run build:pages

$pages = "$env:TEMP\shuroqq-pages"
git clone https://github.com/shuroq064-a/Shuroqq.git $pages
Get-ChildItem $pages -Force | Where-Object { $_.Name -ne ".git" } |
  Remove-Item -Recurse -Force
Get-ChildItem out -Force | Copy-Item -Destination $pages -Recurse -Force
git -C $pages add -A
git -C $pages commit -m "Publish Shuroq static export"
git -C $pages push origin main
```

Pages deploys on the push; there is no manual build step.

---

## 7. Verifying a publish

### 7.1 The files are correct

```bash
npm run build:pages
node -e "const fs=require('fs');const h=fs.readFileSync('out/index.html','utf8');
console.log([...h.matchAll(/(?:href|src)=\"(\/[^\"]*)\"/g)].map(m=>m[1])
  .filter(v=>!v.startsWith('/Shuroqq')&&v!=='/'));"
```

Every root-absolute URL in the export has to start with `/Shuroqq`. The only
exception is `<link rel="preconnect" href="/">`, which Next.js generates and
which is harmless.

### 7.2 The published site answers

```bash
curl -I https://shuroq064-a.github.io/Shuroqq/            # 200
curl -I https://shuroq064-a.github.io/Shuroqq/about/      # 200
curl -I https://shuroq064-a.github.io/Shuroqq/services/   # 200
curl -I https://shuroq064-a.github.io/Shuroqq/careers/    # 200
curl -I https://shuroq064-a.github.io/Shuroqq/branding/brand-icon.png   # 200
```

### 7.3 The published site is the new build

The chunk names in the live HTML must match the ones in the fresh `out/`:

```bash
curl -s https://shuroq064-a.github.io/Shuroqq/ | grep -o '_next/static/chunks/[a-z0-9_-]*\.css'
```

If the live page names old chunks, the deploy has not propagated yet — wait a
minute and check again.

### 7.4 In a browser

`scripts/cdp-eval.mjs` runs a piece of JavaScript in a headless Chrome and
prints the result, which is how the page was checked after each publish:

```bash
# Chrome with --remote-debugging-port=9333 must be running
node scripts/cdp-eval.mjs https://shuroq064-a.github.io/Shuroqq/ check.js
```

What to look for:

- `brokenImages` empty — every image resolved,
- `rootAbsolute` only contains `LINK[href]=/` — no URL escaped the base path,
- the network log has no 404s, including the RSC payload requests.

Every route was checked this way: `/`, `/about/`, `/services/`, `/shuroq-way/`,
`/industries/`, `/industries/telecom/`, `/careers/`, `/contact/`, `/blogs/`,
`/events/`, `/skill-rubrics/`, `/platformengineering/`, `/botkube/`,
`/fission/`, `/kubernetes-services/`, `/ci-cd-dev/`, `/devsec-ops/`,
`/observability-consult/`, `/sre-consultancy/`, `/data-analytics/`,
`/cutting-edge/`, `/assurance/`, `/automate/`, `/cloud-native/` and
`/product-engineering/`.

---

## 8. Routes published by this branch

```
/                              home
/about                         about
/careers                       careers
/contact                       contact
/services                      services
/shuroq-way                    the Shuroq Way
/industries                    industries
/industries/telecom            industry pages
/industries/automotive
/industries/bfsi
/industries/finance
/industries/healthcare
/blogs                         journal index
/blogs/cloud-native-product-development
/blogs/devsecops-security-first-approach
/blogs/from-monolith-to-microservices
/blogs/observability-with-prometheus-and-grafana
/blogs/site-reliability-engineering-in-practice
/events                        events
/skill-rubrics                 skill rubrics
/platformengineering           platform engineering
/product-engineering           product engineering
/cloud-native                 cloud native
/ci-cd-dev                     CI/CD and developer experience
/sre-consultancy               SRE consultancy
/devsec-ops                    DevSecOps
/observability-consult         observability
/assurance                     assurance
/automate                      automation
/data-analytics                data and analytics
/cutting-edge                  cutting edge
/botkube                       Botkube Enterprise
/kubernetes-services           managed Kubernetes
/fission                       Fission
```

---

## 9. What is different from the domain-root deployment

| Area | `/Shuroqq/` (Pages) | Vercel |
| --- | --- | --- |
| Server runtime | none — static files only | Next.js server |
| `/api/assistant` | not available | available |
| `/api/contact` | not available | available |
| Redirects in `next.config.ts` | not available (server feature) | available |
| Base path | `/Shuroqq` | none |
| Contact form | falls back to `mailto:contact@shuroq.com` | posts to the API |
| Assistant | cannot reach a backend | streams replies |

The assistant and the contact form are the only features that need a server.
Everything else — every route, every image, every animation, the navigation,
the theme switch — behaves identically.

---

## 10. Files this branch added or changed for the deployment

| File | Change |
| --- | --- |
| `lib/base-path.ts` | **new** — `basePath` and `withBasePath()` |
| `scripts/publish-pages.mjs` | **new** — clones, replaces, commits and pushes the export |
| `scripts/build-pages.mjs` | base path in the build env, legacy-page rebasing, RSC payload aliases, alias count in the log |
| `next.config.ts` | optional `basePath` from `NEXT_PUBLIC_BASE_PATH` |
| `package.json` | `publish:pages` script |
| `app/layout.tsx` | metadata icons go through `withBasePath()` |
| `app/about/page.tsx`, `app/careers/page.tsx`, `app/contact/page.tsx`, `app/industries/page.tsx`, `app/page.tsx`, `app/services/page.tsx`, `app/shuroq-way/page.tsx` | asset paths and raw anchors go through `withBasePath()` |
| `components/arc/lib/media.ts`, `components/arc/blocks/blog-grid/blog-grid-data.ts`, `components/brand/brand.tsx`, `components/industry/industry-data.ts`, `components/industry/industry-stacks.ts`, `components/marketplace/*`, `components/resources/*`, `components/services/*`, `components/showcase/connected-tools.tsx`, `components/unlumen-ui/animated-footer.tsx` | asset paths go through `withBasePath()` |
| `components/nav` (via `components/unlumen-ui/motion-navigation-menu.tsx`) | navigation links go through `withBasePath()` |
| `components/arc/blocks/site-footer/site-footer.tsx` | footer links go through `withBasePath()` |
| `components/arc/blocks/comparison-table`, `cta-section`, `faq-section`, `newsletter-signup`, `components/cards/CardStampArc.tsx` | raw anchors go through `withBasePath()` |
| `components/contact/contact-panels.tsx`, `components/home/shuroq-assistant.tsx` | the API calls go through `withBasePath()` |

The helper is idempotent, so a path that already carries the prefix is never
prefixed twice.

---

## 11. Checks before every publish

```bash
npx tsc --noEmit        # types
npm run lint            # lint (3 pre-existing <img> warnings, no errors)
npm run check:assistant # assistant regression suite
npm run build:pages     # the static export
```

`npm run build:pages` runs the production build itself, so a plain
`npm run build` is only needed when the Vercel deployment is what is being
checked.

---

## 12. Recovering

### The published site is broken

Rebuild and publish again — the export is replaced wholesale:

```powershell
npm run build:pages
npm run publish:pages
```

### Roll the published site back to an older build

```bash
cd $env:TEMP\shuroqq-pages
git log --oneline -5            # every publish is one commit
git checkout <old-commit>
git push --force origin main
```

Pages rebuilds from the pushed commit. Force-pushing is safe here: the
repository holds generated output only.

### Roll the source back

```bash
git log --oneline -10
git revert <commit>            # keeps the history intact
git push shuroq-website main2homepage:main2homepage
npm run build:pages
npm run publish:pages
```

---

## 13. Gotchas

- **Never commit the export into the source repository.** `out/` is
  git-ignored; only the `Shuroqq` deployment repository holds it.
- **Never hand-edit the `Shuroqq` repository.** The next publish replaces it.
- **The base path must be set at build time.** It is inlined into the
  JavaScript bundle, so changing it after the build has no effect — rebuild.
- **A stale clone reverts other people's publish.** `npm run publish:pages`
  always clones fresh for this reason.
- **The commit is large.** Next.js regenerates hashed chunks on every build,
  so hundreds of changed files is normal. A diff of a handful of files means
  the build was stale.
- **Do not copy `.next/` or `node_modules/`** into the deployment repository —
  only `out/*`.
- **`public/` is never trimmed.** All 273 files are copied into the export;
  a missing file is a bug, not a cleanup.
- **The legacy pages in `public/`** (`nav.html`, `footer.html`, the
  `.legacy/` folder, the old per-page folders) are still published and are
  rebased to `/Shuroqq` by the build script, but they are not part of the
  Next.js app.
