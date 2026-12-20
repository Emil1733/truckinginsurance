/**
 * Attribution keys carried from the landing URL to every lead form.
 * Click IDs are last-touch (a new ad click updates them); the landing page and
 * referrer stay first-touch, so the original source is never overwritten.
 */
export const attributionKeys = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'gclid',
  'gbraid',
  'wbraid',
  'fbclid',
] as const;

/** IDs that prove an ad click, worth stamping with the moment they were seen. */
export const clickIdKeys = ['gclid', 'gbraid', 'wbraid', 'fbclid'] as const;

const ATTRIBUTION_COOKIE = 'tce_attribution';
/** 90 days: covers a trucker's multi-day research before they request a quote. */
const ATTRIBUTION_MAX_AGE_SECONDS = 90 * 24 * 60 * 60;

/**
 * Parse the `tce_attribution` cookie/session copy. Browsers store it URI
 * encoded; Next's cookie reader may already decode it, so accept both.
 */
export function parseLeadAttribution(raw: string | null | undefined): Record<string, string> {
  if (!raw) return {};
  const candidates = [raw];
  try {
    const decoded = decodeURIComponent(raw);
    if (decoded !== raw) candidates.unshift(decoded);
  } catch {
    // Not URI encoded; parse the raw JSON below.
  }
  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) continue;
      const clean: Record<string, string> = {};
      for (const [key, value] of Object.entries(parsed)) {
        if (typeof value === 'string') clean[key] = value;
      }
      return clean;
    } catch {
      // Try the next representation.
    }
  }
  return {};
}

function readCookie(name: string): string {
  if (typeof document === 'undefined') return '';
  const prefix = `${name}=`;
  for (const part of document.cookie.split(';')) {
    const trimmed = part.trim();
    if (!trimmed.startsWith(prefix)) continue;
    try {
      return decodeURIComponent(trimmed.slice(prefix.length));
    } catch {
      return '';
    }
  }
  return '';
}

/**
 * First-party 90-day cookie, with a read fallback to the old sessionStorage
 * copy so sessions started before this change still carry their attribution.
 */
export function readLeadAttribution(): Record<string, string> {
  const fromCookie = parseLeadAttribution(readCookie(ATTRIBUTION_COOKIE));
  if (Object.keys(fromCookie).length > 0) return fromCookie;
  try {
    const legacy = sessionStorage.getItem(ATTRIBUTION_COOKIE) || '';
    return parseLeadAttribution(legacy);
  } catch {
    return {};
  }
}

export function syncMetaCookiesToAttribution(): void {
  if (typeof document === 'undefined') return;
  try {
    const fbp = readCookie('_fbp').trim().slice(0, 200);
    const fbc = readCookie('_fbc').trim().slice(0, 500);
    if (!fbp && !fbc) return;
    const next = readLeadAttribution();
    let changed = false;
    if (fbp && next.fbp !== fbp) {
      next.fbp = fbp;
      changed = true;
    }
    if (fbc && next.fbc !== fbc) {
      next.fbc = fbc;
      changed = true;
    }
    if (changed) writeLeadAttribution(next);
  } catch {
    // Pixel cookies are optional; the server also reads `_fbp`/`_fbc` directly.
  }
}

export function writeLeadAttribution(attribution: Record<string, string>): void {
  if (typeof document === 'undefined') return;
  try {
    const encoded = encodeURIComponent(JSON.stringify(attribution));
    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${ATTRIBUTION_COOKIE}=${encoded}; Max-Age=${ATTRIBUTION_MAX_AGE_SECONDS}; Path=/; SameSite=Lax${secure}`;
    // The cookie is now the source of truth; drop any stale legacy copy.
    sessionStorage.removeItem(ATTRIBUTION_COOKIE);
  } catch {
    // Attribution is helpful, never required: the form still works without storage.
  }
}

export function renewalDate(value: unknown) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return '';
  const parsed = new Date(value);
  return Number.isNaN(parsed.valueOf()) || parsed.toISOString().slice(0, 10) !== value ? '' : value;
}
