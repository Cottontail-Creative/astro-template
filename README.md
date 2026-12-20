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

No `.env` file is required. `.env.example` documents the one environment variable. Change the canonical `site` origin in `astro.config.mjs`, the SEO defaults, example content, and public form configuration before launching a real site.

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
| `/thanks/`     | Form success destination, excluded from indexing           |
| `/404.html`    | Static error page, excluded from indexing                  |
| `/old-about/`  | Example static redirect fallback                           |

`src/layouts/Page.astro` renders the kit's `Seo.astro` inside the head and imports the Tailwind stylesheet. It is a minimal site-owned layout. Edit `seo.config.ts` for public defaults such as site name, title template, social image, and Twitter handle. The fixture image at `public/images/social.svg` is a placeholder. Page props override defaults; the kit resolves canonical and image URLs against the production origin even in previews.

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

## Redirects

Commit `redirects.csv` at the repository root, even if empty. It uses the Cloudflare Bulk Redirects import layout with **no header**:

```csv
example.com/old-about,https://example.com/about/,301,FALSE,FALSE,FALSE,FALSE
```

Columns are `source,target,status,preserve_query_string,include_subdomains,subpath_matching,preserve_path_suffix`. Trailing columns may be omitted. Sources are `host/path` without a scheme; targets are absolute HTTP(S) URLs. Status defaults to 301. Flags use uppercase `TRUE` or `FALSE`. Replace the example hostname and row with the site's actual map.

`loadRedirects()` in `astro.config.mjs` validates and loads the map. Shared CI also checks that same-site destinations exist in `dist/`. On static hosting, Astro emits **meta-refresh pages, not HTTP 301 responses**. Those pages are a fallback; they cannot implement every CSV matching or query-preservation option.

Real HTTP redirects remain a decision at the first migration that changes URLs: Aidan can import Cloudflare Bulk Redirects, or a separate redirects Worker can apply the map. Neither is built or configured by this template, and redirects do not belong in `static-forms`. Every URL change needs a deliberate redirect.

## CI and dependency updates

`.github/workflows/ci.yml` calls `Cottontail-Creative/ci/.github/workflows/astro.yml` for preview and production builds, sitemap/redirect checks, and a production Unlighthouse audit with budget 90. A separate fixture job runs formatting, type checks, and the three-environment test suite. Both run on pushes to `main`, pull requests, and manual dispatch. No deployment or secrets are involved.

`renovate.json` extends `github>Cottontail-Creative/renovate-config`. Keep the lockfile committed and use `pnpm install --frozen-lockfile` in CI and deploy builds.

**Initial release status:** the kit dependency currently uses `github:Cottontail-Creative/astro-kit#main` and the shared workflow uses `@main` while their initial release is validated. Before releasing the template, switch them to `github:Cottontail-Creative/astro-kit#semver:^0.1.0` and workflow `@v0.1.0`, refresh the lockfile, and verify CI again. Subsequent workflow versions use exact immutable tags; the kit's semver Git constraint lets Renovate track package tags.

## Deploy to Laravel Cloud

Follow the workspace's Laravel Cloud MCP instructions and `prepare-javascript-application` / `deploy-application` skills when performing these steps. This checklist documents the setup; it does not provision hosting.

1. Create one application named exactly like the site repo, with a `production` environment deploying `main`.
2. Enable **Run as a static website** and set the published directory to `dist/`.
3. Use Node 24 and the pinned pnpm version. Install with `pnpm install --frozen-lockfile`, then run `pnpm build`. If the build image needs Corepack activated, use `corepack enable` first.
4. Before cutover, use Cloud's default domain and keep `SITE_ENV` unset or set to `preview`, even though the environment is named `production`. No database, cache, bucket, or other billable service is needed.
5. Check page output, preview robots, noindex tags, assets, and form configuration on the hosted preview.
6. At cutover, obtain Aidan's go-ahead for that specific site, add its custom domain through the MCP, set `SITE_ENV=production`, and rebuild. Aidan changes DNS himself. Verify the certificate, live pages, robots, and sitemap afterward.

## Create a mirror site

A mirror site starts from an **empty repo**, not this template. It has no Astro dependency or Astro config. Commit a reviewed snapshot under `mirror/` and create:

```json
{
  "private": true,
  "packageManager": "pnpm@12.30.1",
  "scripts": { "build": "mirror-build" },
  "dependencies": {
    "@cottontail/astro-kit": "github:Cottontail-Creative/astro-kit#main"
  }
}
```

The `#main` spec is temporary until `v0.1.0` exists; then use `#semver:^0.1.0`. Add `.nvmrc` containing `24`, ignore `node_modules/`, `dist/`, `.mirror-build-*/`, and local env files, and commit the generated `pnpm-lock.yaml`. Use the same Renovate preset and a workflow calling the shared `ci/.github/workflows/astro.yml` for ongoing updates and checks; mirrors may omit a sitemap. Copy only the reusable `site` job from this template's workflow, not its Astro-specific `fixture` job.

```sh
nvm use
pnpm install
pnpm build                         # Unset SITE_ENV: protected preview
SITE_ENV=preview pnpm build         # Explicit protected preview
SITE_ENV=production pnpm build      # Original mirror bytes
```

`mirror-build` copies the local snapshot into `dist/`; it does not crawl or download a website. It replaces previous output each time. In previews it adds `noindex, nofollow` inside HTML heads and writes disallow-all robots. **Noindex is additive:** an existing `index` robots tag can remain alongside the new tag; search engines apply the stricter directive ([Google's documented conflict rule](https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag)). In production, all source files are copied byte-for-byte, including the mirror's own `robots.txt`; no robots file is invented if absent. Review the original production indexing rules before launch.

A fresh-folder check verified the minimal package plus three handmade HTML/HTM pages, an asset, and robots: no Astro was installed, unset/preview output was protected, production output matched every original byte, and source files were unchanged. Deploy a mirror using the same static `dist/` setup and `SITE_ENV` discipline above.
