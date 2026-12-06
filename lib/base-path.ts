/**
 * The sub-path the site is served from.
 *
 * A GitHub Pages *project* site (shuroq064-a/Shuroqq) is published at
 * "https://shuroq064-a.github.io/Shuroqq", so the site does not live at the
 * domain root there. next/link, next/script and next/image handle that
 * prefix on their own, but anything the app points at by hand - an <img>
 * from the public folder, a raw <a> to a route, a fetch to an API route -
 * has to carry the prefix itself.
 *
 * NEXT_PUBLIC_BASE_PATH is inlined at build time, so the same helper works
 * in server components, in client components and in the browser bundle.
 * It is empty for the domain-root deployments (Vercel, and the user site).
 */
export const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/**
 * Prefix a root-absolute path with the configured base path.
 *
 * Absolute URLs, protocol-relative URLs, fragments, mail/tel links and
 * paths that already carry the prefix are returned untouched.
 */
export function withBasePath(path: string): string {
  if (!basePath) return path;
  if (!path.startsWith("/") || path.startsWith("//")) return path;
  if (path === basePath || path.startsWith(`${basePath}/`)) return path;
  return `${basePath}${path}`;
}
