import type { SiteConfig } from "../../site.config";

// The inverse of the root fixture's service flags, so the privacy policy's
// sections are tested both present and absent.
const config: SiteConfig = {
  owner: "Example Company",
  siteName: "Example",
  contactPath: "/contact/",
  privacy: { effectiveDate: "2026-12-22" },
  services: { contactForm: false, turnstile: false },
  analytics: { ga4: "G-TEST000000" },
};

export default config;
