// Central business configuration for one showroom deployment.
//
// Every value here is PUBLIC information (it is shown on the website). Each deployment
// sets its own values through environment variables so the site can be configured for
// a different showroom without editing components. Public variables are inlined by
// Next.js at build time, so set them BEFORE `npm run build`.
//
// Missing values are never invented: the site shows clearly marked placeholders, and
// `missingBusinessConfig()` lists what the owner still needs to provide.

function read(name: string): string {
  const value = process.env[name];
  return typeof value === "string" ? value.trim() : "";
}

function safeHttpsUrl(raw: string): string {
  if (!raw) return "";
  try {
    const url = new URL(raw);
    return url.protocol === "https:" ? url.toString() : "";
  } catch {
    return "";
  }
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;

function validEmail(raw: string): string {
  return raw && EMAIL_RE.test(raw) && raw.length <= 254 ? raw : "";
}

/** Returns a normalised Indian mobile number (10 digits) or null. */
function normaliseMobileDigits(raw: string): string | null {
  if (!raw) return null;
  const compact = raw.replace(/[\s\-()]/g, "");
  const match = /^(?:\+?91|0)?([6-9]\d{9})$/.exec(compact);
  return match ? match[1] : null;
}

const rawPhone = read("NEXT_PUBLIC_PHONE");
const phoneDigits = normaliseMobileDigits(rawPhone);

const rawWhatsApp = read("NEXT_PUBLIC_WHATSAPP");
const whatsappDigits = normaliseMobileDigits(rawWhatsApp);

const rawEmail = validEmail(read("NEXT_PUBLIC_EMAIL"));
const rawGrievanceEmail = validEmail(read("NEXT_PUBLIC_GRIEVANCE_EMAIL"));

const rawUrl = (read("NEXT_PUBLIC_SITE_URL") || "https://www.revora.in").replace(/\/+$/, "");

function socialLinks(): { label: string; href: string }[] {
  const candidates: [string, string][] = [
    ["Facebook", read("NEXT_PUBLIC_SOCIAL_FACEBOOK")],
    ["Instagram", read("NEXT_PUBLIC_SOCIAL_INSTAGRAM")],
    ["YouTube", read("NEXT_PUBLIC_SOCIAL_YOUTUBE")],
    ["X", read("NEXT_PUBLIC_SOCIAL_X")],
    ["LinkedIn", read("NEXT_PUBLIC_SOCIAL_LINKEDIN")],
  ];
  return candidates
    .map(([label, href]) => ({ label, href: safeHttpsUrl(href) }))
    .filter((item) => item.href !== "");
}

export const business = {
  /** Display name of the showroom / business. */
  name: read("NEXT_PUBLIC_SITE_NAME") || "REVORA",
  /** Optional legal entity name for legal documents. Empty when not configured. */
  legalEntityName: read("NEXT_PUBLIC_LEGAL_ENTITY_NAME"),
  /** Public site URL without trailing slash. */
  url: rawUrl,
  locale: "en_IN",
  tagline: "Drive Your Next Chapter.",
  /** Public contact details. Empty strings mean "not configured yet". */
  phone: rawPhone,
  phoneDigits,
  phoneHref: phoneDigits ? `tel:+91${phoneDigits}` : null,
  email: rawEmail,
  emailHref: rawEmail ? `mailto:${rawEmail}` : null,
  grievanceEmail: rawGrievanceEmail || rawEmail,
  grievanceOfficerName: read("NEXT_PUBLIC_GRIEVANCE_OFFICER_NAME"),
  whatsapp: rawWhatsApp,
  whatsappDigits,
  whatsappHref: whatsappDigits ? `https://wa.me/91${whatsappDigits}` : null,
  address: read("NEXT_PUBLIC_ADDRESS"),
  city: read("NEXT_PUBLIC_CITY"),
  hours: read("NEXT_PUBLIC_HOURS"),
  mapEmbedUrl: safeHttpsUrl(read("NEXT_PUBLIC_MAP_EMBED_URL")) || null,
  legalEffectiveDate: read("NEXT_PUBLIC_LEGAL_EFFECTIVE_DATE"),
  socials: socialLinks(),
} as const;

export type BusinessConfig = typeof business;

/** True when the value is a real configured value, not an empty string. */
export function isConfigured(value: string | null | undefined): value is string {
  return typeof value === "string" && value.trim() !== "";
}

export type MissingConfigItem = { env: string; purpose: string; mandatory: boolean };

const REQUIRED_CONFIG: MissingConfigItem[] = [
  { env: "NEXT_PUBLIC_SITE_URL", purpose: "Public HTTPS domain used for canonicals, sitemap, Open Graph and allowed form origins", mandatory: true },
  { env: "NEXT_PUBLIC_SITE_NAME", purpose: "Business / showroom display name (falls back to REVORA)", mandatory: false },
  { env: "NEXT_PUBLIC_PHONE", purpose: "Public phone number (10-digit Indian mobile or +91 number)", mandatory: true },
  { env: "NEXT_PUBLIC_EMAIL", purpose: "Public contact email address", mandatory: true },
  { env: "NEXT_PUBLIC_WHATSAPP", purpose: "WhatsApp number for click-to-chat", mandatory: false },
  { env: "NEXT_PUBLIC_ADDRESS", purpose: "Showroom / registered office address (contact page and legal documents)", mandatory: true },
  { env: "NEXT_PUBLIC_HOURS", purpose: "Working hours shown on the Contact page", mandatory: false },
  { env: "NEXT_PUBLIC_MAP_EMBED_URL", purpose: "HTTPS Google Maps embed URL", mandatory: false },
  { env: "NEXT_PUBLIC_LEGAL_ENTITY_NAME", purpose: "Registered legal entity name for legal documents", mandatory: true },
  { env: "NEXT_PUBLIC_CITY", purpose: "City for legal jurisdiction clauses", mandatory: true },
  { env: "NEXT_PUBLIC_LEGAL_EFFECTIVE_DATE", purpose: "Effective date printed on legal policies", mandatory: true },
  { env: "NEXT_PUBLIC_GRIEVANCE_OFFICER_NAME", purpose: "Grievance officer name required in the legal policies", mandatory: true },
];

const CONFIGURED_CHECK: Record<string, boolean> = {
  NEXT_PUBLIC_SITE_URL: rawUrl !== "https://www.revora.in" && rawUrl.startsWith("https://"),
  NEXT_PUBLIC_SITE_NAME: read("NEXT_PUBLIC_SITE_NAME") !== "",
  NEXT_PUBLIC_PHONE: phoneDigits !== null,
  NEXT_PUBLIC_EMAIL: rawEmail !== "",
  NEXT_PUBLIC_WHATSAPP: whatsappDigits !== null,
  NEXT_PUBLIC_ADDRESS: business.address !== "",
  NEXT_PUBLIC_HOURS: business.hours !== "",
  NEXT_PUBLIC_MAP_EMBED_URL: business.mapEmbedUrl !== null,
  NEXT_PUBLIC_LEGAL_ENTITY_NAME: business.legalEntityName !== "",
  NEXT_PUBLIC_CITY: business.city !== "",
  NEXT_PUBLIC_LEGAL_EFFECTIVE_DATE: business.legalEffectiveDate !== "",
  NEXT_PUBLIC_GRIEVANCE_OFFICER_NAME: business.grievanceOfficerName !== "",
};

/**
 * Lists the public business details that are still missing for this deployment.
 * Used by documentation, deployment checks and the milestone report. Not shown on the site.
 */
export function missingBusinessConfig(): MissingConfigItem[] {
  return REQUIRED_CONFIG.filter((item) => !CONFIGURED_CHECK[item.env]);
}

/** True when any public contact detail still uses a visible placeholder. */
export function hasPlaceholderContactDetails(): boolean {
  return !phoneDigits || !rawEmail || !business.address;
}
