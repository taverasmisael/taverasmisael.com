import type { APIRoute, GetStaticPaths } from "astro";
import type { CollectionEntry } from "astro:content";
import { getCollection, getEntryURL, slugToCanonical } from "@/utils/content";

// Markdown version of each post for AI tools, listed in `/llms.txt`
export const prerender = true;

export const getStaticPaths = (async () => {
  const posts = await getCollection("blog");
  return posts.map(post => {
    const [lang, pid] = post.id.split("/");
    return { params: { lang, pid }, props: { post } };
  });
}) satisfies GetStaticPaths;

// `<Admonition>` and the relative paths of the images only make sense inside the repo
const cleanBody = (body: string) =>
  body
    .replace(/^<\/?Admonition\b[^>]*>\n?/gm, "")
    .replace(/!\[[^\]]*\]\(\.[^)]*\)/g, "")
    .replace(/\n{3,}/g, "\n\n");

export const GET: APIRoute<{ post: CollectionEntry<"blog"> }> = ({ props: { post } }) => {
  const { title, description, date, tags } = post.data;
  const [lang] = post.id.split("/");

  const markdown = `# ${title}

> ${description}

- URL: ${slugToCanonical(getEntryURL("blog", post.id))}
- Author: Misael Taveras
- Date: ${date.toISOString().slice(0, 10)}
- Language: ${lang}
- Tags: ${tags.join(", ")}

${cleanBody(post.body ?? "").trim()}
`;

  return new Response(markdown, { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
};
