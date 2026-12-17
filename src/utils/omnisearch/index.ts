import removeMD from "remove-markdown";
import { getBlogEntriesByLang } from "@/utils/content";
import type { Language } from "@/utils/i18n";
import { createIndex, searchIndex, type SearchIndex, type SearchResult } from "./search";

export type { SearchResult };

const indexes = new Map<Language, SearchIndex>();

async function getIndex(lang: Language): Promise<SearchIndex> {
  const cached = indexes.get(lang);
  if (cached) return cached;

  const entries = await getBlogEntriesByLang(lang);
  const index = createIndex(
    entries.map(({ entry }) => ({
      id: entry.id,
      title: entry.data.title,
      description: entry.data.description,
      tags: entry.data.tags,
      body: removeMD(entry.body ?? "", { useImgAltText: false }),
      date: entry.data.date,
    })),
  );

  // The posts only change between deployments, except while writing them in dev
  if (!import.meta.env.DEV) indexes.set(lang, index);
  return index;
}

export async function omnisearch(query: string, lang: Language): Promise<SearchResult[]> {
  return searchIndex(await getIndex(lang), query);
}
