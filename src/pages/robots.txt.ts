import { SITE } from "astro:env/client";

export function GET() {
  return new Response(
    `
User-agent: *
Allow: /
Disallow: /api/

Sitemap: ${new URL("sitemap.xml", SITE).href}
  `.trim(),
    { headers: { "Content-Type": "text/plain; charset=utf-8" } },
  );
}
