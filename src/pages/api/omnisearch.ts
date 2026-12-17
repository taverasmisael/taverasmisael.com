import type { APIRoute } from "astro";
import { DEFAULT_LOCALE, isSupportedLang } from "@/utils/i18n";
import { omnisearch } from "@/utils/omnisearch";

const MAX_QUERY_LENGTH = 100;

// Vercel's cache starts empty on each deployment, which is also the only time the posts change.
// The response can only depend on the URL: that's the cache key.
const CACHE_HEADERS = {
  "Cache-Control": "public, max-age=0, must-revalidate",
  "Vercel-CDN-Cache-Control": "max-age=31536000",
};

export const GET: APIRoute = async ({ url }) => {
  const query = url.searchParams.get("query")?.trim() ?? "";
  const requestedLang = url.searchParams.get("lang") ?? "";
  const lang = isSupportedLang(requestedLang) ? requestedLang : DEFAULT_LOCALE;

  if (!query || query.length > MAX_QUERY_LENGTH) {
    return Response.json({ items: [] }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }

  try {
    return Response.json({ items: await omnisearch(query, lang) }, { headers: CACHE_HEADERS });
  } catch (e) {
    console.error(e);
    return Response.json({ items: [] }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
};
