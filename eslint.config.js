import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import prettier from "eslint-config-prettier";
import astro from "eslint-plugin-astro";
import tailwindcss from "eslint-plugin-tailwindcss";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig([
  globalIgnores(["node_modules", ".github", ".changeset", "dist", ".output", ".netlify", ".astro", ".vercel"]),
  js.configs.recommended,
  astro.configs["flat/recommended"],
  astro.configs["flat/jsx-a11y-strict"],
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
      parserOptions: {
        project: true,
        tsconfigRootDir: import.meta.dirname,
        extraFileExtensions: [".astro"],
      },
    },
  },
  {
    ...tailwindcss.configs.recommended,
    files: ["**/*.ts", "**/*.tsx", "**/*.astro"],
    // Satori reads these classes with its own Tailwind implementation
    ignores: ["src/utils/content/open-graph/ImageTemplate.tsx"],
    settings: { tailwindcss: { cssConfigPath: `${import.meta.dirname}/src/layouts/styles/tailwind.css` } },
    rules: { ...tailwindcss.configs.recommended.rules, "tailwindcss/no-custom-classname": "off" },
  },
  {
    files: ["**/*.astro"],
    rules: {
      "astro/no-set-html-directive": "warn",
      "astro/no-set-text-directive": "warn",
      // Stylistic rules
      "astro/prefer-class-list-directive": "error",
      "astro/prefer-object-class-list": "error",
      "astro/prefer-split-class-list": "error",
    },
  },
  {
    files: ["**/*.ts", "**/*.tsx"],
    extends: [tseslint.configs.recommendedTypeChecked, tseslint.configs.strict],
  },
  prettier,
]);
