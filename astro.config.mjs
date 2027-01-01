import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import sitemap from "@astrojs/sitemap";

const pages = new URL(process.env.PAGES_URL || "http://localhost:4321/");
export default defineConfig({
  site: pages.origin,
  base: pages.pathname,
  integrations: [sitemap({ filter: (page) => !page.endsWith("/resume/") })],
  vite: { plugins: [tailwindcss()] },
});
