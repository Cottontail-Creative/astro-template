import { defineConfig } from "astro/config";
import cottontailKit from "@cottontail/astro-kit";
import { loadRedirects } from "@cottontail/astro-kit/redirects";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // Replace with the site's canonical production origin before launch.
  site: "https://example.com",
  output: "static",
  integrations: [
    cottontailKit({
      sitemap: {
        filter: (page) =>
          !["/404/", "/404", "/thanks/", "/thanks"].includes(
            new URL(page).pathname,
          ),
      },
    }),
  ],
  redirects: loadRedirects(),
  vite: { plugins: [tailwindcss()] },
});
