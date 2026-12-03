/**
 * Three-35 Studios — site settings.
 *
 * Every value still in [square brackets] is a placeholder and shows on the
 * site exactly as written until it is replaced. Launch is blocked until each
 * one is filled in.
 */
export const settings = {
  /** Public email address. Footer on every page, and the Contact page. */
  email: '[hello@yourdomain]',

  /** Reply time, as it reads in a sentence: "We'll reply within ___". Home, About, Contact. */
  replyTime: '[one business day]',

  /** Prices on the Services page. */
  prices: {
    webDesign: '[YOUR PRICE]', // shows as "From ___ · fixed quote after the intro call"
    marketing: '[YOUR PRICE]', // shows as "From ___ · one-off or monthly"
    consulting: '[YOUR RATE]', // shows as "___ per session"
  },

  /** Booking page (Cal.com or Calendly). Leave the brackets in until there is a real link. */
  schedulingUrl: '[Scheduling link]',

  /**
   * Domain the site is served from, with https:// and no trailing slash.
   * Used for canonical URLs, the sitemap and sharing tags.
   */
  domain: 'https://[yourdomain]',

  /**
   * Analytics. Off until you choose:
   * - 'plausible': no cookie banner needed; add the site in Plausible using the domain above.
   * - 'ga4': Google Analytics 4; put the Measurement ID (G-…) in ga4Id.
   * Tracks page views plus: form submitted, "Choose a time" clicked, email link clicked.
   */
  analytics: {
    provider: 'none' as 'none' | 'plausible' | 'ga4',
    ga4Id: '[G-XXXXXXXXXX]',
  },

  /** Founder's LinkedIn profile (already final). */
  linkedIn: 'https://www.linkedin.com/in/jonah-gould-0a2b901b6/',
} as const;

/** True while a value is still a [bracketed] placeholder. */
export const isPlaceholder = (value: string) => value.includes('[');

/** A URL that is safe to put in an href: the real link, or "#" while it is a placeholder. */
export const hrefOrHash = (value: string) => (isPlaceholder(value) ? '#' : value);

export const mailto = () => (isPlaceholder(settings.email) ? '#' : `mailto:${settings.email}`);

/**
 * Preview mode: on while the domain is still a placeholder. Every page then tells search engines
 * not to index it, and robots.txt blocks crawlers, so the preview (with its [placeholders]) never
 * shows up in search. It switches off automatically once a real domain is set above.
 */
export const isPreview = isPlaceholder(settings.domain);

/**
 * The site's address, used for canonical URLs, the sitemap and sharing tags. While the domain is a
 * placeholder this is the Netlify address (Netlify sets URL during its builds), or a reserved
 * example domain for local builds.
 */
export const siteUrl = isPreview
  ? ((globalThis as any).process?.env?.URL as string | undefined) ?? 'https://three35.example'
  : settings.domain;
