import { SITE } from "astro:env/client";
import type { APIRoute } from "astro";

export const GET: APIRoute = () => {
  const sitemapIndex = generateSitemapIndex(SITE);
  return new Response(sitemapIndex, {
    headers: {
      "Content-Type": "application/xml;charset=UTF-8",
    },
  });
};

const generateSitemapIndex = (hostname: string) => {
  return `<?xml version="1.0" encoding="UTF-8"?>
  <sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
    <sitemap>
      <loc>${new URL("sitemap-entries.xml", hostname).href}</loc>
    </sitemap>
    <sitemap>
      <loc>${new URL("sitemap-static.xml", hostname).href}</loc>
    </sitemap>
  </sitemapindex>
  `;
};
