export const PLACEHOLDER = 'TO FILL BEFORE LAUNCH';

export type ConfigInput = {
  CONTACT_EMAIL: string;
  BOOKING_URL: string;
  LINKEDIN_URL: string;
  SITE_URL: string;
  VIDEO_PATH: string;
};
export type FieldIssue = { field: keyof ConfigInput; reason: 'unresolved' | 'invalid'; message: string };
/** launch: every contact field must be real. lenient: placeholders are allowed (actions become unavailable). */
export type ValidationMode = 'launch' | 'lenient';

const EMAIL_RE = /^[A-Za-z0-9.!#$%&'*+/=^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/;

function parseHttps(v: string, label: string): { url: URL } | { error: string } {
  if (typeof v !== 'string' || v.length === 0) return { error: `${label} is empty` };
  if (v !== v.trim() || /\s/.test(v)) return { error: `${label} must not contain whitespace` };
  let url: URL;
  try {
    url = new URL(v);
  } catch {
    return { error: `${label} must be an absolute URL` };
  }
  if (url.protocol !== 'https:') return { error: `${label} must use https` };
  if (url.username || url.password) return { error: `${label} must not contain credentials` };
  return { url };
}

export function validateEmail(v: string): string | null {
  if (typeof v !== 'string' || v.length === 0) return 'CONTACT_EMAIL is empty';
  if (/\s/.test(v) || /%0[ad]/i.test(v)) return 'CONTACT_EMAIL must not contain whitespace or line breaks';
  if (/^[a-z][a-z0-9+.-]*:/i.test(v)) return 'CONTACT_EMAIL must be a bare address without a scheme';
  if (/[?&#]/.test(v)) return 'CONTACT_EMAIL must not contain a query string';
  if (/[,;<>]/.test(v)) return 'CONTACT_EMAIL must be exactly one address';
  if (!EMAIL_RE.test(v)) return 'CONTACT_EMAIL is not a valid email address';
  return null;
}

export function validateBookingUrl(v: string): string | null {
  const r = parseHttps(v, 'BOOKING_URL');
  return 'error' in r ? r.error : null;
}

export function validateLinkedinUrl(v: string): string | null {
  const r = parseHttps(v, 'LINKEDIN_URL');
  if ('error' in r) return r.error;
  const host = r.url.hostname.toLowerCase();
  if (host !== 'linkedin.com' && host !== 'www.linkedin.com') return 'LINKEDIN_URL must be on linkedin.com';
  if (!/^\/in\/[^/]+\/?$/.test(r.url.pathname)) return 'LINKEDIN_URL must be a personal profile (/in/<name>)';
  return null;
}

export function validateSiteUrl(v: string): string | null {
  const r = parseHttps(v, 'SITE_URL');
  if ('error' in r) return r.error;
  if (r.url.pathname !== '/') return 'SITE_URL must be an origin with no path';
  if (r.url.search || r.url.hash || /[?#]/.test(v)) return 'SITE_URL must not contain a query or fragment';
  return null;
}

/** Path safety shared by the video and its caption/transcript companions: local, under /media/, no traversal. */
export function validateMediaPath(v: string): string | null {
  if (typeof v !== 'string' || v.length === 0) return 'VIDEO_PATH is empty';
  if (/[\u0000-\u001f]/.test(v)) return 'VIDEO_PATH contains control characters';
  if (/^[a-z][a-z0-9+.-]*:/i.test(v) || v.startsWith('//')) return 'VIDEO_PATH must be a local path';
  if (/[?#]/.test(v)) return 'VIDEO_PATH must not contain a query or fragment';
  if (v.includes('\\')) return 'VIDEO_PATH must use forward slashes';
  if (!v.startsWith('/media/')) return 'VIDEO_PATH must start with /media/';
  let decoded: string;
  try {
    decoded = decodeURIComponent(v);
  } catch {
    return 'VIDEO_PATH is not valid percent-encoding';
  }
  if (decoded.split('/').some((seg) => seg === '..' || seg === '.') || decoded.includes('\\')) {
    return 'VIDEO_PATH must not traverse directories';
  }
  return null;
}

export function validateVideoPath(v: string): string | null {
  const msg = validateMediaPath(v);
  if (msg) return msg;
  if (!/\.mp4$/i.test(v)) return 'VIDEO_PATH must point to an .mp4 file';
  return null;
}

const CONTACT_CHECKS: Array<[keyof ConfigInput, (v: string) => string | null]> = [
  ['CONTACT_EMAIL', validateEmail],
  ['BOOKING_URL', validateBookingUrl],
  ['LINKEDIN_URL', validateLinkedinUrl],
  ['SITE_URL', validateSiteUrl],
];

export function validateConfig(input: ConfigInput, mode: ValidationMode): { ok: boolean; issues: FieldIssue[] } {
  const issues: FieldIssue[] = [];
  for (const [field, check] of CONTACT_CHECKS) {
    const value = input[field];
    if (value === PLACEHOLDER) {
      if (mode === 'launch') issues.push({ field, reason: 'unresolved', message: `${field} is still "${PLACEHOLDER}"` });
      continue;
    }
    const msg = check(value);
    if (msg) issues.push({ field, reason: 'invalid', message: msg });
  }
  const videoMsg = validateVideoPath(input.VIDEO_PATH);
  if (videoMsg) issues.push({ field: 'VIDEO_PATH', reason: 'invalid', message: videoMsg });
  return { ok: issues.length === 0, issues };
}

export function formatIssues(issues: FieldIssue[]): string {
  return issues.map((i) => `  - ${i.field} (${i.reason}): ${i.message}`).join('\n');
}
