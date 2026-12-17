# taverasmisael.com

Personal site and blog in Spanish and English: Astro, Solid 2 and Tailwind CSS 4, deployed on Vercel.

## Real side effects

- Build with `pnpm build:local`. Plain `pnpm build` also uploads the posts to Algolia.
- A valid contact form submission sends a real email. Test with invalid data or a stubbed `/api/contact`.

## Before you finish

Run `pnpm lint`, `pnpm format` and `pnpm build:local`. There is no CI. They can all pass with these broken, so check them by hand:

- **OG images:** `image.png.ts` catches its errors, so a failed image is still published. Confirm `dist/client/**/image.png` are real PNGs.
- **Solid components:** use them in `pnpm dev` with the console open. Solid 2 only reports misuse there.

## Gotchas

- `ImageTemplate.tsx` classes are read by Satori, which has its own Tailwind implementation.
- Keep `astroCompressHTML` in `.prettierrc` in sync with `compressHTML` in `astro.config.mjs`, or formatting changes the spaces in the page.
- Collections come out in a different order on each build. Sort them before slicing or comparing.
- TypeScript stays on 6 until `@astrojs/check` and `typescript-eslint` support 7. `remove-markdown` stays on 0.5, newer versions leave a stray `[` in link text.
