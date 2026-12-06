import type { NextConfig } from "next";
import { wgslTurbopackRule } from "@vgpu/wgsl/next";

// GitHub Pages builds a static site with PAGES_EXPORT=1.
//
// A GitHub Pages *project* site (shuroq064-a/Shuroqq) is served from a
// sub-path instead of the domain root, so NEXT_PUBLIC_BASE_PATH carries that
// prefix ("/Shuroqq"). Next.js inlines it into the client bundle, so it must
// be set at build time. It is empty for the domain-root deployments (Vercel
// and the shuroq064-a.github.io user site), which need no basePath.
const isPagesExport = process.env.PAGES_EXPORT === "1";
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  /* config options here */
  ...(isPagesExport ? { output: "export" as const } : {}),
  // Serve the site under a sub-path when one is configured (GitHub Pages
  // project sites). Empty for the domain-root deployments.
  ...(basePath ? { basePath } : {}),
  // PPR/partial prefetching need a server; static export must opt out.
  cacheComponents: !isPagesExport,
  partialPrefetching: !isPagesExport,
  // The card posters are swapped in place at the same file name, so they carry
  // a version query (?v=2) to drop the browser's cached copy. next/image only
  // allows query strings on local paths that match one of these patterns. Omit
  // the search pattern so any version query is allowed (a specific value like
  // "?v=2" would have to be bumped in lock-step with the URL).
  images: {
    // Static exports have no image-optimization server; serve the originals.
    ...(isPagesExport ? { unoptimized: true } : {}),
    // Allow any public asset (logo.png, images/**, animated-footer/*, ...).
    // The card posters add a ?v=2 cache-busting query, which requires an
    // entry; allowing "/**" keeps the default permissive behaviour.
    localPatterns: [{ pathname: "/**" }],
  },
  turbopack: {
    rules: {
      // The hero word flare is a WebGPU pipeline, so the WGSL shaders are
      // compiled into shader sources at build time.
      "*.wgsl": wgslTurbopackRule(),
      // Tailwind v4 has no PostCSS config here, so global stylesheets go through
      // its Turbopack loader. `.module.css` files are plain scoped CSS, so they
      // use Turbopack's built-in CSS-module type instead — routing them through
      // `as: "*.css"` would flatten their class names to empty strings.
      "*.css": {
        condition: { not: { path: /\.module\.css$/ } },
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Keep legacy static pages reachable at clean URLs, while redirecting retired
  // specialist pages to their consolidated core service destinations.
  // /about, /careers, /shuroq-way, /contact and /services are now Next.js routes
  // so they have no clean-path redirect.
  // Keep their legacy .html URLs working as aliases to the new pages.
  async redirects() {
    // GitHub Pages serves static files only; redirects are a server feature.
    if (isPagesExport) return [];
    return [
      { source: "/about/index.html", destination: "/about", permanent: false },
      { source: "/careers/index.html", destination: "/careers", permanent: false },
      { source: "/shuroq-way/index.html", destination: "/shuroq-way", permanent: false },
      { source: "/contact/index.html", destination: "/contact", permanent: false },
      { source: "/services/index.html", destination: "/services", permanent: false },
      { source: "/cutting-edge/index.html", destination: "/cutting-edge", permanent: false },
      { source: "/assurance/index.html", destination: "/assurance", permanent: false },
      { source: "/automate/index.html", destination: "/automate", permanent: false },
      {
        source: "/Data Analytics",
        destination: "/data-analytics",
        permanent: false,
      },
      {
        source: "/Data Analytics/",
        destination: "/data-analytics",
        permanent: false,
      },
      {
        source: "/Data Analytics/index.html",
        destination: "/data-analytics",
        permanent: false,
      },
      {
        source: "/Data%20Analytics",
        destination: "/data-analytics",
        permanent: false,
      },
      {
        source: "/Data%20Analytics/",
        destination: "/data-analytics",
        permanent: false,
      },
      {
        source: "/Data%20Analytics/index.html",
        destination: "/data-analytics",
        permanent: false,
      },
      // Product engineering and cloud native are Next.js routes; keep the old
      // .html URLs as aliases and point retired specialist pages at the routes.
      { source: "/product-engineering/index.html", destination: "/product-engineering", permanent: false },
      { source: "/cloud-native/index.html", destination: "/cloud-native", permanent: false },
      { source: "/faas", destination: "/product-engineering", permanent: false },
      { source: "/faas/", destination: "/product-engineering", permanent: false },
      { source: "/faas/index.html", destination: "/product-engineering", permanent: false },
      { source: "/monolith", destination: "/product-engineering", permanent: false },
      { source: "/monolith/", destination: "/product-engineering", permanent: false },
      { source: "/monolith/index.html", destination: "/product-engineering", permanent: false },
      {
        source: "/platformengineering/index.html",
        destination: "/platformengineering",
        permanent: false,
      },
      {
        source: "/platform-services/index.html",
        destination: "/platformengineering",
        permanent: false,
      },
      { source: "/platform-services", destination: "/platformengineering", permanent: false },
      { source: "/platform-services/", destination: "/platformengineering", permanent: false },
      { source: "/backstage", destination: "/platformengineering#backstage", permanent: false },
      { source: "/backstage/", destination: "/platformengineering#backstage", permanent: false },
      { source: "/backstage/index.html", destination: "/platformengineering#backstage", permanent: false },
      { source: "/ci-cd-dev/index.html", destination: "/ci-cd-dev", permanent: false },
      {
        source: "/progressive-delivery",
        destination: "/platformengineering#progressive-delivery",
        permanent: false,
      },
      {
        source: "/progressive-delivery/",
        destination: "/platformengineering#progressive-delivery",
        permanent: false,
      },
      {
        source: "/progressive-delivery/index.html",
        destination: "/platformengineering#progressive-delivery",
        permanent: false,
      },
      {
        source: "/site_reliability_engineering",
        destination: "/sre-consultancy",
        permanent: false,
      },
      {
        source: "/site_reliability_engineering.html",
        destination: "/sre-consultancy",
        permanent: false,
      },
      { source: "/sre-consultancy/index.html", destination: "/sre-consultancy", permanent: false },
      { source: "/service-mesh", destination: "/sre-consultancy", permanent: false },
      { source: "/service-mesh/", destination: "/sre-consultancy", permanent: false },
      { source: "/service-mesh/index.html", destination: "/sre-consultancy", permanent: false },
      {
        source: "/cloud-native-network",
        destination: "/sre-consultancy",
        permanent: false,
      },
      {
        source: "/cloud-native-network/",
        destination: "/sre-consultancy",
        permanent: false,
      },
      { source: "/cloud-native-network/index.html", destination: "/sre-consultancy", permanent: false },
      { source: "/linkerd-services", destination: "/sre-consultancy", permanent: false },
      { source: "/linkerd-services/", destination: "/sre-consultancy", permanent: false },
      { source: "/linkerd-services/index.html", destination: "/sre-consultancy", permanent: false },
      { source: "/terraform", destination: "/sre-consultancy", permanent: false },
      { source: "/terraform/", destination: "/sre-consultancy", permanent: false },
      { source: "/terraform/index.html", destination: "/sre-consultancy", permanent: false },
      {
        source: "/observability_devsecops",
        destination: "/observability-consult",
        permanent: false,
      },
      {
        source: "/observability_devsecops.html",
        destination: "/observability-consult",
        permanent: false,
      },
      { source: "/devsec-ops/index.html", destination: "/devsec-ops", permanent: false },
      {
        source: "/observability-consult/index.html",
        destination: "/observability-consult",
        permanent: false,
      },
      { source: "/grafana", destination: "/observability-consult", permanent: false },
      { source: "/grafana/", destination: "/observability-consult", permanent: false },
      { source: "/grafana/index.html", destination: "/observability-consult", permanent: false },
      { source: "/prometheus", destination: "/observability-consult", permanent: false },
      { source: "/prometheus/", destination: "/observability-consult", permanent: false },
      { source: "/prometheus/index.html", destination: "/observability-consult", permanent: false },
      // The Marketplace and Resources pages are now Next.js routes. The old
      // static URLs stay reachable as aliases of the new pages.
      { source: "/botkube/index.html", destination: "/botkube", permanent: false },
      { source: "/botkube/", destination: "/botkube", permanent: false },
      {
        source: "/kubernetes-services/index.html",
        destination: "/kubernetes-services",
        permanent: false,
      },
      {
        source: "/kubernetes-services/",
        destination: "/kubernetes-services",
        permanent: false,
      },
      { source: "/fission/index.html", destination: "/fission", permanent: false },
      { source: "/fission/", destination: "/fission", permanent: false },
      { source: "/blogs/blogs", destination: "/blogs", permanent: false },
      { source: "/blogs/blogs.html", destination: "/blogs", permanent: false },
      { source: "/blogs/blog.html", destination: "/blogs", permanent: false },
      { source: "/events/index.html", destination: "/events", permanent: false },
      { source: "/events/", destination: "/events", permanent: false },
      {
        source: "/skill-rubrics/index.html",
        destination: "/skill-rubrics",
        permanent: false,
      },
      { source: "/skill-rubrics/", destination: "/skill-rubrics", permanent: false },
      // The old Resources hub folded into the three resources routes; the
      // journal is the closest successor.
      { source: "/resources", destination: "/blogs", permanent: false },
      { source: "/resources/", destination: "/blogs", permanent: false },
      { source: "/resources/index.html", destination: "/blogs", permanent: false },

    ];
  },
};

export default nextConfig;
