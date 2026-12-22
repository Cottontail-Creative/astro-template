# Changelog

## Unreleased

## 1.1.0 — 2026-12-22

- Add a `previews` block to `wrangler.jsonc` so Workers Builds preview deployments, which run `wrangler preview` on non-production branches, no longer fail on a missing block.
- Add a privacy policy page at `/privacy/`, written in plain English and filled from a new root `site.config.ts` (owner, site name, contact path, effective date, service flags and an optional GA4 measurement ID). Sections for unused services are omitted. The layout gains a footer linking to it, and the tests build with opposite service flags to prove the sections toggle and that no email address is printed.
- Render the kit's `Analytics.astro` in the layout head with `site.config.ts`'s optional `analytics.ga4` measurement ID. Requires astro-kit `^1.1.0`. The gtag.js snippet appears only in a production build with `SITE_ENV=production`; the tests prove the default fixture never emits it and the fixture with an ID emits it in production only.

## 1.0.0 — 2026-12-22

- Use astro-kit `^1.0.0` and ci `v1.0.0`, the post-pilot stable kits.

- Disable the workers.dev production address by default while retaining version preview URLs; document pre-cutover preview options.

- Turn off the Unlighthouse audit in CI (`unlighthouse: false`); Lighthouse runs by hand
  during migrations and on production instead.
- Update shared CI to v0.2.0 to verify Cloudflare Workers `_redirects`.

- Deploy static assets on Cloudflare Workers with Wrangler, observability and the existing noindex 404 page.
- Adopt the astro-kit 0.2.0 release through a semver Git dependency; generate HTTP redirects from CSV and verify six HTML pages without meta-refresh redirects in all three environments.
- Document Workers Builds, preview domains and production cutover.

Initial `v0.1.0` template:

- Astro 7, Node 24, pnpm 12, and Tailwind 4 scaffold using the shared Cottontail kit and config presets.
- Minimal pages, Markdown blog collection, SEO and JSON-LD examples, form markup with public test configuration, and redirect CSV.
- Tests proving unset/preview indexing protection and production output, plus shared CI and a production audit.
- Setup, content, forms, redirects, Laravel Cloud deployment, and standalone mirror documentation.

- Use the v0.1.0 kit release through a semver Git dependency and pin shared CI to `@v0.1.0`, including the documented mirror consumer.
