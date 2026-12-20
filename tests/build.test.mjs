import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const root = fileURLToPath(new URL("../", import.meta.url));
const dist = path.join(root, "dist");
const read = (file) => readFileSync(path.join(dist, file), "utf8");

function files(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const filename = path.join(directory, entry.name);
    return entry.isDirectory() ? files(filename) : [filename];
  });
}

function attributes(tag) {
  return Object.fromEntries(
    [...tag.matchAll(/([\w:-]+)\s*=\s*["']([^"']*)["']/g)].map(
      ([, key, value]) => [key, value],
    ),
  );
}

function tags(html, name) {
  return [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, "gi"))].map(
    ([tag]) => attributes(tag),
  );
}

function meta(html, name) {
  return tags(html, "meta").find(
    (tag) => tag.name === name || tag.property === name,
  )?.content;
}

function jsonLd(html) {
  return [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(([, attrs]) => attributes(attrs).type === "application/ld+json")
    .map(([, , body]) => JSON.parse(body));
}

for (const siteEnv of [undefined, "preview", "production"]) {
  test(`fixture build with SITE_ENV=${siteEnv ?? "unset"}`, () => {
    const env = { ...process.env };
    delete env.SITE_ENV;
    if (siteEnv !== undefined) env.SITE_ENV = siteEnv;
    execFileSync("pnpm", ["build"], {
      cwd: root,
      env,
      stdio: "pipe",
      encoding: "utf8",
    });

    const production = siteEnv === "production";
    const htmlFiles = files(dist).filter((filename) =>
      filename.endsWith(".html"),
    );
    assert.equal(htmlFiles.length, 6, "all fixture pages must build");
    const routes = [
      "index.html",
      "about/index.html",
      "blog/hello/index.html",
      "contact/index.html",
    ];
    for (const route of [...routes, "404.html", "thanks/index.html"]) {
      assert.ok(existsSync(path.join(dist, route)), `${route} exists`);
    }

    if (!production) {
      for (const filename of htmlFiles) {
        const html = readFileSync(filename, "utf8");
        const head = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1] ?? "";
        assert.match(
          meta(head, "robots") ?? "",
          /noindex,\s*nofollow/i,
          filename,
        );
      }
      assert.match(read("robots.txt"), /User-agent:\s*\*\s+Disallow:\s*\//i);
      assert.doesNotMatch(read("robots.txt"), /^Allow:|^Sitemap:/im);
    } else {
      for (const route of routes) {
        assert.doesNotMatch(
          meta(read(route), "robots") ?? "",
          /noindex/i,
          route,
        );
      }
      assert.doesNotMatch(read("robots.txt"), /^Disallow:\s*\/\s*$/im);
      assert.match(
        read("robots.txt"),
        /^Sitemap: https:\/\/example\.com\/sitemap-index\.xml$/m,
      );
      for (const route of ["404.html", "thanks/index.html"]) {
        assert.match(meta(read(route), "robots"), /noindex/i);
      }
    }

    const sitemaps = files(dist).filter((filename) =>
      /sitemap[^/]*\.xml$/.test(filename),
    );
    const locations = sitemaps.flatMap((filename) =>
      [...readFileSync(filename, "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map(
        ([, url]) => url,
      ),
    );
    if (!production) {
      assert.deepEqual(locations, [], "previews must expose no sitemap URLs");
    } else {
      assert.ok(locations.includes("https://example.com/about/"));
      assert.ok(locations.includes("https://example.com/blog/hello/"));
      assert.ok(
        !locations.some((url) => /\/(404|thanks|old-about)\/?$/.test(url)),
      );
      for (const location of locations) {
        const url = new URL(location);
        assert.equal(url.origin, "https://example.com");
        const pathname = decodeURIComponent(url.pathname).replace(/^\//, "");
        assert.ok(
          [
            pathname,
            path.join(pathname, "index.html"),
            `${pathname}.html`,
          ].some((candidate) => {
            const filename = path.join(dist, candidate);
            return existsSync(filename) && statSync(filename).isFile();
          }),
          `sitemap URL resolves: ${location}`,
        );
      }
    }

    const post = read("blog/hello/index.html");
    assert.match(post, /<h1[^>]*>Hello from the fixture<\/h1>/);
    assert.match(post, /<title>An example blog post · Example blog<\/title>/);
    assert.equal(
      meta(post, "description"),
      "A sample Markdown post using the shared content schema and article metadata.",
    );
    assert.equal(
      tags(post, "link").find((tag) => tag.rel === "canonical")?.href,
      "https://example.com/blog/hello/",
    );
    assert.equal(meta(post, "og:type"), "article");
    assert.equal(
      meta(post, "og:image"),
      "https://example.com/images/social.svg",
    );
    assert.equal(meta(post, "og:locale"), "en_US");
    assert.equal(meta(post, "twitter:card"), "summary_large_image");
    assert.equal(meta(post, "twitter:site"), "@example");
    assert.equal(
      meta(post, "article:published_time"),
      "2026-12-19T00:00:00.000Z",
    );
    assert.equal(
      meta(post, "article:modified_time"),
      "2026-12-20T00:00:00.000Z",
    );
    assert.deepEqual(
      jsonLd(read("index.html")).map((item) => item["@type"]),
      ["Organization"],
    );
    assert.deepEqual(
      jsonLd(read("about/index.html")).map((item) => item["@type"]),
      ["LocalBusiness", "BreadcrumbList"],
    );
    assert.deepEqual(
      jsonLd(post).map((item) => item["@type"]),
      ["Article"],
    );
    assert.ok(
      tags(read("index.html"), "link").some((tag) => tag.rel === "stylesheet"),
      "Tailwind stylesheet is included",
    );

    const contact = read("contact/index.html");
    assert.equal(
      tags(contact, "form")[0].action,
      "https://static-forms.example.invalid/example/contact",
    );
    assert.equal(tags(contact, "form")[0].method.toLowerCase(), "post");
    const inputs = tags(contact, "input");
    assert.equal(
      inputs.find((input) => input.name === "_redirect")?.value,
      "/thanks/",
    );
    assert.equal(
      inputs.find((input) => input.name === "_error_redirect")?.value,
      "/contact/?form=error",
    );
    assert.ok(inputs.some((input) => input.name === "_honeypot"));
    assert.ok(
      tags(contact, "div").some(
        (tag) => tag["data-sitekey"] === "1x00000000000000000000AA",
      ),
    );
    assert.equal(
      tags(contact, "script").filter(
        (tag) =>
          tag.src === "https://challenges.cloudflare.com/turnstile/v0/api.js",
      ).length,
      1,
    );
    assert.equal(read("_redirects").trim(), "/old-about /about/ 301");
    assert.ok(!existsSync(path.join(dist, "old-about")));
    assert.ok(!existsSync(path.join(dist, "old-about.html")));
    for (const filename of htmlFiles) {
      assert.ok(
        !tags(readFileSync(filename, "utf8"), "meta").some(
          (tag) => tag["http-equiv"]?.toLowerCase() === "refresh",
        ),
        filename,
      );
    }
  });
}
