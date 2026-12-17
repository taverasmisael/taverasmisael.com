import { loadEnv } from "vite";
import { defineConfig, envField } from "astro/config";
import path from "node:path";
import { createRequire } from "node:module";
import tailwindcss from "@tailwindcss/vite";
import { rehypeHeadingIds, unified } from "@astrojs/markdown-remark";
import mdx from "@astrojs/mdx";
import solidjs from "@astrojs/solid-js";
import vercel from "@astrojs/vercel";
import node from "@astrojs/node";
import { sitemap } from "./integrations/sitemap";
import { algolia } from "./integrations/algolia";
import { trimHeadingIds } from "./integrations/trimHeadingIds";

const env = loadEnv(import.meta.env.MODE, process.cwd(), "") || process.env;
const site = env.PUBLIC_SITE_URL || `https://${env.VERCEL_URL}/` || "https://localhost:4321/";
const require = createRequire(import.meta.url);
const fontsourceDir = path.join(path.dirname(require.resolve("@fontsource/inter/package.json")), "files");
const ogFontPaths = {
  display: path.join(fontsourceDir, "inter-latin-600-normal.woff"),
  body: path.join(fontsourceDir, "inter-latin-400-normal.woff"),
  light: path.join(fontsourceDir, "inter-latin-300-normal.woff"),
};

// Vercel adapter doesn't support SSR yet, so we use node adapter for local builds
// This is useful for testing SSR locally
const adapter = env.LOCAL_BUILD ? node({ mode: "standalone" }) : vercel();
const algoliaOutputName = "algolia.json";
// For local builds, we don't want to update the index
const algoliaIntegration = localBuild =>
  !localBuild
    ? [
        algolia({
          apiKey: env.ALGOLIA_API_KEY,
          appId: env.ALGOLIA_APP_ID,
          indexName: env.ALGOLIA_INDEX_NAME,
          name: algoliaOutputName,
        }),
      ]
    : [];

// Astro only trusts the request's host if it's listed here, otherwise `Astro.url.origin` (used for canonical,
// alternate and OpenGraph URLs) falls back to "localhost".
const allowedDomains = [
  new URL(site).hostname,
  env.VERCEL_URL,
  env.VERCEL_BRANCH_URL,
  env.VERCEL_PROJECT_PRODUCTION_URL,
]
  .filter(Boolean)
  .map(hostname => ({ hostname }));

// vite-plugin-solid only bundles the Solid libraries for the `ssr` environment. Without this, prerendered pages load
// their browser build and fail. It has to be a plugin, Astro overwrites `vite.environments.prerender` when building.
const bundleSolidOnPrerender = {
  name: "bundle-solid-on-prerender",
  configEnvironment: name =>
    name === "prerender"
      ? { resolve: { noExternal: ["@kobalte/*", "@corvu/*", "solid-presence", "solid-prevent-scroll"] } }
      : undefined,
};

export default defineConfig({
  adapter,
  site,
  security: { allowedDomains },
  build: { inlineStylesheets: "auto" },
  compressHTML: true,
  prefetch: true,
  integrations: [
    mdx(),
    solidjs(),
    sitemap({ name: "sitemap-static.xml", ignoredPaths: [`/${algoliaOutputName}`] }),
    ...algoliaIntegration(env.LOCAL_BUILD),
  ],
  markdown: {
    // Astro's new default processor generates different punctuation and markup
    processor: unified({ rehypePlugins: [rehypeHeadingIds, trimHeadingIds] }),
    shikiConfig: { theme: "css-variables" },
  },
  output: "server",
  vite: {
    plugins: [tailwindcss(), bundleSolidOnPrerender],
    define: {
      __OG_FONT_DISPLAY_PATH__: JSON.stringify(ogFontPaths.display),
      __OG_FONT_BODY_PATH__: JSON.stringify(ogFontPaths.body),
      __OG_FONT_LIGHT_PATH__: JSON.stringify(ogFontPaths.light),
    },
    ssr: { external: ["@resvg/resvg-js"] },
    optimizeDeps: { exclude: ["@resvg/resvg-js"] },
    build: {
      // Same browsers Tailwind CSS 4 supports, keeps vendor prefixes such as `-webkit-backdrop-filter`
      cssTarget: ["chrome111", "edge111", "firefox128", "safari16.4", "ios16.4"],
      rolldownOptions: { external: ["@resvg/resvg-js"] },
    },
  },
  env: {
    validateSecrets: true,
    schema: {
      SITE: envField.string({ context: "client", access: "public", default: site, url: true }),
      PUBLIC_SITE_URL: envField.string({ context: "client", access: "public", default: site, url: true }),
      PUBLIC_ALGOLIA_SEARCH_KEY: envField.string({ context: "client", access: "public", min: 1 }),
      MAILGUN_DOMAIN: envField.string({ context: "server", access: "public", min: 1 }),
      MAILGUN_API_KEY: envField.string({ context: "server", access: "public", min: 1 }),
      CONTACT_EMAIL: envField.string({ context: "server", access: "public", min: 1 }),
      ALGOLIA_APP_ID: envField.string({ context: "server", access: "public", min: 1 }),
      ALGOLIA_API_KEY: envField.string({ context: "server", access: "public", min: 1 }),
      ALGOLIA_INDEX_NAME: envField.string({ context: "server", access: "public", min: 1 }),
      VERCEL_GIT_COMMIT_SHA: envField.string({
        context: "server",
        access: "public",
        optional: true,
        default: "DEVMODE",
      }),
    },
  },
});
