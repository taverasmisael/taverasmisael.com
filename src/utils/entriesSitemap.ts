import { getCollection, getEntryURL } from "@/utils/content";
import { SitemapStream, EnumChangefreq, type SitemapItemLoose, streamToPromise } from "sitemap";
import { Readable } from "stream";
import type { Language } from "@/utils/i18n";

export const prerender = true;

type SitemapItem = Pick<SitemapItemLoose, "url" | "lastmod" | "changefreq" | "priority" | "links">;

export async function createEntriesSitemap(hostname: string) {
  const sitemapStream = new SitemapStream({ hostname });
  const blogCollection = await getCollection("blog");
  const blogEntries = blogCollection.map(e => {
    const [lang, slug] = e.id.split("/") as [Language, string];
    return {
      id: e.id,
      lang,
      slug,
      url: getEntryURL("blog", e.id),
      date: e.data.date.toISOString(),
    };
  });

  const blogItems = blogEntries.map<SitemapItem>(entry => {
    // Each language has to list all of them, itself included
    const translations = blogEntries.filter(e => e.slug === entry.slug);

    return {
      ...entry,
      changefreq: EnumChangefreq.MONTHLY,
      priority: 0.6,
      links: translations.length > 1 ? translations.map(({ lang, url }) => ({ lang, url })) : [],
    } satisfies SitemapItem;
  });

  const sitemap = await streamToPromise(Readable.from(blogItems).pipe(sitemapStream));
  return sitemap.toString();
}
