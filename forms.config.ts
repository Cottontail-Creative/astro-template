import type { FormsConfig } from "@cottontail/astro-kit";

// Placeholder only: replace with the provisioned static-forms endpoint and site.
// No submissions are delivered by this fixture.
export default {
  endpoint: "https://static-forms.example.invalid",
  site: "example",
  // Cloudflare's public, always-passing test site key. Replace before launch.
  // https://developers.cloudflare.com/turnstile/troubleshooting/testing/
  turnstileSiteKey: "1x00000000000000000000AA",
} satisfies FormsConfig;
