# Astro template

A minimal, deliberately unstyled Astro 7 site using `@cottontail/astro-kit` for SEO, JSON-LD, content validation, forms, redirects, and preview protection. Tailwind 4 is installed through its Vite plugin; there are no design tokens or UI components.

This is a GitHub template, copied once per site. Shared fixes arrive through kit releases and Renovate, not by merging this template into existing sites.

## Create a site and run locally

Use Node 24 and pnpm 12.30.1, pinned in `.nvmrc` and `package.json`. With nvm and Corepack available:

```sh
gh auth status
# Confirm aidanweltner is the active account before continuing.
gh repo create Cottontail-Creative/example-com --private --template Cottontail-Creative/astro-template
git clone aidanweltner:Cottontail-Creative/example-com.git sites/static/example-com
cd sites/static/example-com
nvm use
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

Run the create/clone commands from the Cottontail workspace root. Add the new site to the workspace's `sites.yaml` following its instructions. Astro runs its own development server at `http://localhost:4321`; it is not served by Herd. If nvm is not loaded on a Herd-managed machine, source `"$HOME/Library/Application Support/Herd/config/nvm/nvm.sh"` first.

No `.env` file is required. `.env.example` documents the one environment variable. Change the canonical `site` origin in `astro.config.mjs`, the SEO defaults, the site config, example content, and public form configuration before launching a real site.

```sh
pnpm check                 # Astro and TypeScript diagnostics
pnpm lint                  # Shared Prettier rules
pnpm test                  # Actual unset/preview/production builds and assertions
pnpm build                 # Static output in dist/
pnpm preview               # Serve the last build locally
```

`pnpm test` replaces `dist/` three times and leaves the production test build there. Run `pnpm build` again with `SITE_ENV` unset before serving a preview. Generated files, local environment files, and dependencies are ignored by Git.

## Environment and indexing

| Variable   | Value                                                   | Build behavior                                                                                                               |
| ---------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `SITE_ENV` | Unset, `preview`, or anything except exact `production` | Every HTML page gets `noindex, nofollow`; robots disallows all; sitemap contains no URLs.                                    |
| `SITE_ENV` | `production`                                            | Indexing is permitted, robots advertises the sitemap, and sitemap URLs are generated. Page-specific `noindex` still applies. |

This is a **build-time** setting. Rebuild after changing it. Only a final production deployment sets `SITE_ENV=production`; local development and hosted previews leave it unset or use `preview`. No secret environment variables are required by this template.

The kit owns `robots.txt`. Do not add `public/robots.txt`, which would collide with its generated route. The fixture's 404 and thank-you pages explicitly use `noindex` and are excluded from the sitemap. A page's `noindex` prop does not automatically exclude it from a sitemap: update the integration's sitemap filter when adding such pages.

## Fixture and content

| Path           | Demonstrates                                               |
| -------------- | ---------------------------------------------------------- |
| `/`            | Site-wide SEO defaults and Organization JSON-LD            |
| `/about/`      | A content page, LocalBusiness and BreadcrumbList JSON-LD   |
| `/blog/hello/` | Markdown collection, every `Seo` prop, and Article JSON-LD |
| `/contact/`    | Shared form markup around the site's visible fields        |
| `/privacy/`    | Privacy policy generated from `site.config.ts`             |
| `/thanks/`     | Form success destination, excluded from indexing           |
| `/404.html`    | Static error page, excluded from indexing                  |
| `/old-about`   | Worker HTTP redirect                                       |

`src/layouts/Page.astro` renders the kit's `Seo.astro` inside the head, imports the Tailwind stylesheet, and ends with a footer linking to the privacy policy. It is a minimal site-owned layout. Edit `seo.config.ts` for public defaults such as site name, title template, social image, and Twitter handle, and `site.config.ts` for the facts the privacy policy prints (below). The fixture image at `public/images/social.svg` is a placeholder. Page props override defaults; the kit resolves canonical and image URLs against the production origin even in previews.

Collections live in `src/content.config.ts`, use Astro's `glob` loader, and **extend** the kit's schema:

```ts
import { baseSchema } from "@cottontail/astro-kit/content";
import { z } from "astro/zod";

const postSchema = baseSchema.extend({
  publishedAt: z.coerce.date(),
  updatedAt: z.coerce.date().optional(),
});
```

The base requires `title` and `description`; missing descriptions fail the build. It also supplies optional `seoTitle`, `ogImage`, `canonical`, and `noindex`. Add Markdown posts under `src/content/blog/`; `src/pages/blog/[id].astro` generates their routes, renders the body, and passes metadata to `Seo`. Extend the schema for site-specific fields instead of duplicating its SEO fields. Use `astro/zod` for the Astro 7/Zod 4 API. Add `@astrojs/rss` to the site if it needs a feed; the shared kit does not install RSS.

The shared TypeScript, Prettier, and Unlighthouse configs are imported by `tsconfig.json`, `prettier.config.js`, and `unlighthouse.config.ts`. Extend these presets locally only for site-specific choices; request shared plumbing fixes in the kit.

## Forms

`forms.config.ts` contains **public** routing values:

- `endpoint`: the provisioned shared `static-forms` URL, with no trailing site/form path.
- `site`: the site's configured key in that service.
- `turnstileSiteKey`: the public Turnstile site key, intentionally committed.

The fixture uses `https://static-forms.example.invalid` and Cloudflare's [always-passing public test site key](https://developers.cloudflare.com/turnstile/troubleshooting/testing/). It cannot deliver messages. Replace both placeholder service routing values and the test key before using a production form.

```astro
---
import Form from "@cottontail/astro-kit/Form.astro";
---

<Form name="contact" redirect="/thanks/" errorRedirect="/contact/?form=error">
  <label>
    Email <input name="email" type="email" required />
  </label>
  <label>
    Message <textarea name="message" required></textarea>
  </label>
  <button type="submit">Send</button>
</Form>
```

The component posts to `<endpoint>/<site>/<name>` and supplies `_honeypot`, `_redirect`, `_error_redirect`, the Turnstile widget, and its script. Sites own visible fields, styling, and success/error presentation. The fixture's tests inspect markup only; they do not send submissions or verify delivery.

Recipient addresses, allowed origins, server-side validation, storage, notification mail, and secrets belong in the separate private `static-forms` service. Never put Turnstile secrets, Mailgun credentials, or recipient addresses in this site. Provision the service and verify end-to-end submission behavior before enabling a real form.

## Privacy policy

`src/pages/privacy.astro` is a complete, plain-English privacy policy that every site publishes at `/privacy/`, linked from the layout's footer. Its text is shared; the facts come from the root `site.config.ts`, so nothing in the page names a business. Each site fills in:

| Key                     | What it is                                                                                                                                    |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `owner`                 | The person or company responsible for the site, as the policy should name them.                                                               |
| `siteName`              | The site's public name; the fixture reuses `seo.config.ts`'s `siteName`.                                                                      |
| `contactPath`           | The page visitors use to reach the owner. Always a page path; the policy never prints an email address.                                       |
| `privacy.effectiveDate` | When the current policy took effect, as `YYYY-MM-DD`. Update it whenever the policy or the services change.                                   |
| `services.contactForm`  | `true` when the site has a form. Adds the "Information you give us" section and the form-related sentences.                                   |
| `services.turnstile`    | `true` when forms use Cloudflare Turnstile, which the kit's `Form.astro` always does.                                                         |
| `analytics.ga4`         | The Google Analytics 4 measurement ID (`G-…`). When set, the analytics and cookie sections describe it, and the layout loads gtag.js (below). |

A section for a service the site does not use disappears rather than reading "not applicable". The policy does not add a cookie-consent banner. The fixture uses placeholder values, and its tests build the site twice with opposite service flags (`tests/fixtures/`) to prove each section toggles, that the page is indexable and in the sitemap, and that no email address appears. Review the generated page with the client before launch: it is a starting point written for a small business website, not legal advice.

## Analytics

`src/layouts/Page.astro` renders the kit's `Analytics.astro` in the head with `site.config.ts`'s `analytics.ga4`. The component needs astro-kit `^1.1.0`. It emits the Google Analytics 4 gtag.js snippet only in a production build with `SITE_ENV=production` and a measurement ID set; development, previews and sites without an ID emit nothing, and an ID that doesn't match `G-[A-Z0-9]+` fails the build. Leave `analytics` unset until the client has a GA4 property, then set the ID and update `privacy.effectiveDate`, since the privacy policy starts describing analytics at the same time. The tests build the fixture in `tests/fixtures/` with a test ID to prove the snippet appears in production only.

## Redirects

Commit the headerless root `redirects.csv`; ordinary rows need only source and target:

```csv
example.com/old-about,https://example.com/about/
```

The kit generates `dist/_redirects` in every environment, producing `/old-about /about/ 301`. Never commit `public/_redirects`. No source HTML or meta-refresh pages are generated. Workers applies these HTTP redirects; Astro dev/preview does not. Incoming queries are preserved by default. See the kit's `redirects/FORMAT.md` for flags, limits and unsupported cases. Redirects cannot shadow pages or assets.

## CI and dependency updates

`.github/workflows/ci.yml` calls `Cottontail-Creative/ci/.github/workflows/astro.yml` for preview and production builds, and sitemap/redirect checks. Lighthouse is not part of CI; run it locally during a migration and on production after deploys (the workspace's `docs/testing.md`). A separate fixture job runs formatting, type checks, and the three-environment test suite. Both run on pushes to `main`, pull requests, and manual dispatch. No deployment or secrets are involved.

`renovate.json` extends `github>Cottontail-Creative/renovate-config`. Keep the lockfile committed and use `pnpm install --frozen-lockfile` in CI and deploy builds.

The kit dependency uses `github:Cottontail-Creative/astro-kit#semver:^1.1.0`, the first release with `Analytics.astro`; commit the refreshed lockfile when updating. Shared workflow versions use exact immutable tags. Commit the refreshed lockfile and verify CI when updating dependencies.

## Deploy on Cloudflare Workers

1. Set `wrangler.jsonc` `name` to the site's repo name. The assets-only Worker serves `dist/`, with the existing noindex `404.html` as its error page.
2. Aidan connects Workers Builds in the Cloudflare dashboard using Chrome or Safari with popups allowed. Select the site repository, production branch `main`, build command `pnpm build`, and deploy command `npx wrangler deploy`. Use Node 24 and the pinned pnpm version.
3. Leave `SITE_ENV` unset in both production and preview build settings until cutover. Enable preview builds; they run `npx wrangler preview`, which needs the `previews` block already in `wrangler.jsonc`. Keep `workers_dev: false` and `preview_urls: true` in `wrangler.jsonc`: pre-cutover previews use version preview URLs (`<version-prefix>-<worker>.aidan-beb.workers.dev`) or the client custom domain below. The ordinary `<worker>.aidan-beb.workers.dev` address is disabled from the first deploy, preventing a second production address after cutover.
4. Add an unused `<slug>.cottontail.dev` as a Worker custom domain for client previews (rule 5). Use a short lowercase hyphenated slug; do not change reserved or existing records. Coordinate the preview origin in static-forms and Turnstile coverage.
5. At cutover, with Aidan's go-ahead, set `SITE_ENV=production` in production build settings, add the apex and www custom domains, and rebuild. The zone must be in the Worker's Cloudflare account. Leave preview build settings unset; remove the client preview domain with Aidan's go-ahead. Verify TLS, redirects, robots and indexing.

Validate locally after a build with `npx wrangler deploy --dry-run --outdir <scratch>`; no token is needed. `pnpm deploy` performs a real deployment.

## Create a mirror site

A mirror site starts from an **empty repo**, not this template. It has no Astro dependency or Astro config. Commit a reviewed snapshot under `mirror/` and create:

```json
{
  "private": true,
  "packageManager": "pnpm@12.30.1",
  "scripts": { "build": "mirror-build --site https://example.com" },
  "dependencies": {
    "@cottontail/astro-kit": "github:Cottontail-Creative/astro-kit#semver:^1.1.0"
  }
}
```

Add `.nvmrc` containing `24`, ignore `node_modules/`, `dist/`, `.mirror-build-*/`, and local env files, and commit the generated `pnpm-lock.yaml`. Use the same Renovate preset and a workflow calling the shared `ci/.github/workflows/astro.yml@v1.0.0` for ongoing updates and checks; mirrors may omit a sitemap. Copy only the reusable `site` job from this template's workflow, not its Astro-specific `fixture` job.

```sh
nvm use
pnpm install
pnpm build                         # Unset SITE_ENV: protected preview
SITE_ENV=preview pnpm build         # Explicit protected preview
SITE_ENV=production pnpm build      # Original mirror bytes
```

When the root CSV has records, `--site` is required to generate `dist/_redirects`. Never commit `mirror/_redirects` or `public/_redirects`. Copy the template's Wrangler config and add its Wrangler devDependency and deploy script for hosting.

`mirror-build` copies the local snapshot into `dist/`; it does not crawl or download a website. It replaces previous output each time. In previews it adds `noindex, nofollow` inside HTML heads and writes disallow-all robots. **Noindex is additive:** an existing `index` robots tag can remain alongside the new tag; search engines apply the stricter directive ([Google's documented conflict rule](https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag)). In production, all source files are copied byte-for-byte, including the mirror's own `robots.txt`; no robots file is invented if absent. Review the original production indexing rules before launch.

A fresh-folder check verified the minimal package plus three handmade HTML/HTM pages, an asset, and robots: no Astro was installed, unset/preview output was protected, production output matched every original byte, and source files were unchanged. Deploy a mirror using the same static `dist/` setup and `SITE_ENV` discipline above.
