import { createEntriesSitemap } from "@/utils/entriesSitemap";
import { SITE } from "astro:env/client";
import type { APIRoute } from "astro";

export const GET: APIRoute = async () => {
  return new Response(new Uint8Array(await createEntriesSitemap(SITE)), {
    headers: {
      "Content-Type": "application/xml;charset=UTF-8",
    },
  });
};
