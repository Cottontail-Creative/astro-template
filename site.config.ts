import seo from "./seo.config";

/** Default export of the site's root site.config.ts: public facts about the site that pages reuse. */
export interface SiteConfig {
  /** The person or company responsible for the site, as named in the privacy policy. */
  owner: string;
  /** The site's public name. Reuses the SEO site name unless the policy needs another. */
  siteName: string;
  /** Path of the page visitors use to reach the owner. Always a page path, never an email address. */
  contactPath: string;
  privacy: {
    /** When the current privacy policy took effect, as YYYY-MM-DD. */
    effectiveDate: string;
  };
  /** Services the site uses. The privacy policy describes only the ones switched on here. */
  services: {
    /** The site has a form posting to the shared static-forms service. */
    contactForm: boolean;
    /** Forms are protected by Cloudflare Turnstile, as the kit's Form component always is. */
    turnstile: boolean;
  };
  /** Analytics identifiers. Leave unset on a site without analytics. */
  analytics?: {
    /** Google Analytics 4 measurement ID, such as G-XXXXXXXXXX. */
    ga4?: string;
  };
}

// Placeholder values: replace them before launching a real site.
const config: SiteConfig = {
  owner: "Example Company",
  siteName: seo.siteName,
  contactPath: "/contact/",
  privacy: { effectiveDate: "2026-12-22" },
  services: { contactForm: true, turnstile: true },
};

export default config;
