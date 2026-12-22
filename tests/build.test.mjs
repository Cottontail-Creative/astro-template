import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
} from "node:fs";
import os from "node:os";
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

function headings(html) {
  return [...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)].map(([, text]) =>
    text.replace(/\s+/g, " ").trim(),
  );
}

const emailAddress = /[\w.+-]+@[\w-]+(\.[\w-]+)+/;
const privacyHeadings = {
  always: [
    "Who we are",
    "Information collected automatically",
    "Cookies",
    "How we use information",
    "Service providers",
    "How long we keep information",
    "Your choices and rights",
    "Children",
    "Changes to this policy",
    "Contact",
  ],
  contactForm: "Information you give us",
};

const gtag = /googletagmanager\.com/;

// Builds with tests/fixtures/site.config.ts: analytics on, contact form and
// Turnstile off, the inverse of the root fixture's flags.
for (const siteEnv of [undefined, "preview", "production"]) {
  test(`inverse fixture build with SITE_ENV=${siteEnv ?? "unset"}`, () => {
    const outDir = mkdtempSync(
      path.join(os.tmpdir(), "astro-template-inverse-"),
    );
    try {
      const env = { ...process.env };
      delete env.SITE_ENV;
      if (siteEnv !== undefined) env.SITE_ENV = siteEnv;
      execFileSync(
        "pnpm",
        [
          "exec",
          "astro",
          "build",
          "--config",
          "tests/fixtures/astro.config.mjs",
          "--outDir",
          outDir,
        ],
        { cwd: root, env, stdio: "pipe", encoding: "utf8" },
      );
      const privacy = readFileSync(
        path.join(outDir, "privacy/index.html"),
        "utf8",
      );
      assert.deepEqual(headings(privacy), privacyHeadings.always);
      assert.doesNotMatch(privacy, /contact form/i);
      assert.doesNotMatch(privacy, /Turnstile/);
      assert.match(privacy, /Google Analytics/);
      assert.match(privacy, /href="https:\/\/policies\.google\.com\/privacy"/);
      assert.match(
        privacy,
        /Google's <a href="https:\/\/tools\.google\.com\/dlpage\/gaoptout">browser add-on<\/a> or block/,
      );
      assert.match(privacy, /Cloudflare<\/a> hosts the website\./);
      assert.doesNotMatch(privacy, /does not set cookies/);
      assert.doesNotMatch(privacy, emailAddress);

      const pages = files(outDir).filter((filename) =>
        filename.endsWith(".html"),
      );
      assert.equal(pages.length, 7);
      for (const filename of pages) {
        const html = readFileSync(filename, "utf8");
        const head = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1] ?? "";
        if (siteEnv === "production") {
          assert.ok(
            tags(head, "script").some(
              (tag) =>
                tag.src ===
                "https://www.googletagmanager.com/gtag/js?id=G-TEST000000",
            ),
            `${filename} loads gtag.js in production`,
          );
          assert.match(head, /gtag\("config",\s*"G-TEST000000"\)/, filename);
        } else {
          assert.doesNotMatch(html, gtag, `${filename} must not load gtag.js`);
        }
      }
    } finally {
      rmSync(outDir, { recursive: true, force: true });
    }
  });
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
    assert.equal(htmlFiles.length, 7, "all fixture pages must build");
    const routes = [
      "index.html",
      "about/index.html",
      "blog/hello/index.html",
      "contact/index.html",
      "privacy/index.html",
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
      assert.ok(locations.includes("https://example.com/privacy/"));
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
    const privacy = read("privacy/index.html");
    assert.match(privacy, /<title>Privacy policy · Example<\/title>/);
    assert.match(privacy, /<h1[^>]*>Privacy policy<\/h1>/);
    assert.match(
      privacy,
      /<time datetime="2026-12-22">December 22, 2026<\/time>/,
    );
    assert.match(privacy, /Example is operated by Example Company/);
    assert.deepEqual(headings(privacy), [
      privacyHeadings.always[0],
      privacyHeadings.contactForm,
      ...privacyHeadings.always.slice(1),
    ]);
    assert.match(privacy, /Turnstile/);
    assert.match(
      privacy,
      /Cloudflare<\/a> hosts the website, receives contact form submissions and provides Turnstile\./,
    );
    assert.match(privacy, /use our <a href="\/contact\/">contact page<\/a>\./);
    assert.match(privacy, /does not set cookies/);
    assert.doesNotMatch(privacy, /Google Analytics/);
    assert.doesNotMatch(privacy, emailAddress);
    assert.ok(
      tags(privacy, "a").filter((tag) => tag.href === "/contact/").length >= 2,
      "the policy links to the contact page, never an email address",
    );
    for (const filename of htmlFiles) {
      const html = readFileSync(filename, "utf8");
      assert.ok(
        tags(html, "a").some((tag) => tag.href === "/privacy/"),
        `${filename} links to the privacy policy`,
      );
      assert.doesNotMatch(
        html,
        gtag,
        `${filename}: no analytics without an ID`,
      );
    }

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
