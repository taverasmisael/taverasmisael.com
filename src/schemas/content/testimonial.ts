import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob } from "astro/loaders";

// This is to hel give credit to any amazing people who helped with the site.
// Probaby in the future will get it directly from GitHub, and we can just
// add a link to their profile, and delete this collection.
export const testimonialCollection = defineCollection({
  loader: glob({ pattern: "**/[^_]*.yaml", base: "./src/content/testimonial" }),
  schema: ({ image }) =>
    z.object({
      name: z.string().min(1),
      title: z.string().min(1),
      link: z.url(),
      image: image(),
      quote: z.string().min(1),
    }),
});
