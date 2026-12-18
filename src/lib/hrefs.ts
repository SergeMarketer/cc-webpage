import { PLACEHOLDER, type ConfigInput } from './config';

export type ResolvedLinks = {
  email?: string;
  mailto?: string;
  bookingUrl?: string;
  linkedinUrl?: string;
  siteUrl?: string;
  canonical?: string;
};

export const mailtoHref = (email: string): string => `mailto:${email}`;

export function canonicalUrl(siteUrl: string): string {
  return `${new URL(siteUrl).origin}/`;
}

export function absoluteUrl(siteUrl: string, path: string): string {
  return `${new URL(siteUrl).origin}${path.startsWith('/') ? path : `/${path}`}`;
}

/** Placeholders resolve to nothing, so unconfigured actions render as unavailable. Booking URL is kept verbatim. */
export function resolveLinks(c: ConfigInput): ResolvedLinks {
  const out: ResolvedLinks = {};
  if (c.CONTACT_EMAIL !== PLACEHOLDER) {
    out.email = c.CONTACT_EMAIL;
    out.mailto = mailtoHref(c.CONTACT_EMAIL);
  }
  if (c.BOOKING_URL !== PLACEHOLDER) out.bookingUrl = c.BOOKING_URL;
  if (c.LINKEDIN_URL !== PLACEHOLDER) out.linkedinUrl = c.LINKEDIN_URL;
  if (c.SITE_URL !== PLACEHOLDER) {
    out.siteUrl = new URL(c.SITE_URL).origin;
    out.canonical = canonicalUrl(c.SITE_URL);
  }
  return out;
}
