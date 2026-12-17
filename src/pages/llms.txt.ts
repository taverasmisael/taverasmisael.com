import type { APIRoute } from "astro";
import { getBlogEntriesByLang, getEntryURL, slugToCanonical } from "@/utils/content";
import { LANGUAGES, type Language } from "@/utils/i18n";

// Index of the site for AI tools, see https://llmstxt.org
export const prerender = true;

const LANGUAGE_TITLES: Record<Language, string> = { es: "Spanish", en: "English" };

async function getPostsSection(lang: Language): Promise<string> {
  const entries = await getBlogEntriesByLang(lang);
  const links = entries
    .sort((a, b) => +b.entry.data.date - +a.entry.data.date || a.entry.id.localeCompare(b.entry.id, "en"))
    .map(({ entry, meta }) => {
      const url = slugToCanonical(`${getEntryURL("blog", entry.id)}.md`);
      return `- [${meta.title}](${url}): ${meta.description}`;
    });

  return `## Blog posts in ${LANGUAGE_TITLES[lang]}\n\n${links.join("\n")}`;
}

export const GET: APIRoute = async () => {
  const posts = await Promise.all(LANGUAGES.map(getPostsSection));

  const content = `# Misael Taveras

> Personal site and blog of Misael Taveras, a frontend engineer from the Dominican Republic. The posts are about web development, JavaScript, tools and soft skills.

Most posts are in Spanish, some are translated to English. The links below go to the Markdown version of each post. Remove \`.md\` from the URL to get the page for people, and use that one when citing a post.

${posts.join("\n\n")}

## Pages

- [About](${slugToCanonical("/en/about")}): Background, work and core beliefs. [In Spanish](${slugToCanonical("/es/about")}).
- [Contact](${slugToCanonical("/en/contact")}): Contact form and social networks. [In Spanish](${slugToCanonical("/es/contact")}).
- [Easy URL Copy](${slugToCanonical("/en/easy-copy-url")}): Chrome extension to copy and open clean URLs. [In Spanish](${slugToCanonical("/es/easy-copy-url")}).
`;

  return new Response(content, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
