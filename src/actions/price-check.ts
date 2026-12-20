'use server';

import { after } from 'next/server';
import { cookies, headers } from 'next/headers';
import { supabase } from "@/lib/supabase";
import { leadWriteClient } from '@/lib/supabase-lead-write';
import { attributionKeys, parseLeadAttribution, renewalDate } from "@/lib/lead-attribution";
import { META_CURRENCY } from '@/lib/meta-events';
import { sendLeadAlert } from '@/lib/lead-notify';
import {
  buildMetaUserData,
  getMetaLeadValueUsd,
  isMetaCapiConfigured,
  processMetaOutbox,
  queueMetaLeadEvent,
} from '@/lib/meta-capi';

export type PriceCheckLeadState =
  | { error: string }
  | { saved: true; leadId: string; phoneLast4: string; metaEligible: boolean }
  | null;

const expectedHostnames = new Set(
  (process.env.TURNSTILE_HOSTNAMES ?? '')
    .split(',')
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean),
);

/** Fleet runs: the capture step asks about the whole driver seat, not one CDL. */
const DRIVER_EXP_LABELS: Record<string, string> = {
  'Yes, all 2+ years': 'All drivers 2+ years: Yes',
  'Some are newer': 'All drivers 2+ years: No, some are newer',
  'Not sure': 'All drivers 2+ years: Not sure',
};

/** Hauls where a regular license counts, so the notes say license, not CDL. */
const LICENSE_ONLY_HAULS = ['Hot shot (pickup + trailer)', 'Box truck / straight truck'] as const;

/** Build the conversion page URL from the request host, with a safe fallback. */
function requestOrigin(h: { get(name: string): string | null }): string {
  const forwardedHost = h.get('x-forwarded-host')?.split(',')[0]?.trim() || '';
  const host = forwardedHost || h.get('host')?.trim() || '';
  if (!/^[a-z0-9.-]+(?::\d{1,5})?$/i.test(host)) return 'https://www.truckcoverageexperts.com';
  const forwardedProto = h.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase();
  const proto =
    forwardedProto === 'http' || forwardedProto === 'https'
      ? forwardedProto
      : /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host)
        ? 'http'
        : 'https';
  return `${proto}://${host}`;
}

/**
 * Canonical Turnstile siteverify. The token comes from the widget inside the
 * form and is single-use, so the page issues a fresh one after every attempt.
 */
async function verifyTurnstile(token: string | null): Promise<{ ok: true } | { error: string }> {
  const secret = process.env.TURNSTILE_SECRET;
  if (!secret) {
    // No secret configured: local dev stays open, production stays closed.
    if (process.env.VERCEL_ENV === 'production') {
      console.error('Turnstile secret is not configured in production. Rejecting price-check submission.');
      return { error: 'We could not verify your request. Please try again in a moment.' };
    }
    return { ok: true };
  }
  if (typeof token !== 'string' || token.length === 0 || token.length > 2048) {
    return { error: 'Please complete the security check before submitting.' };
  }
  try {
    const h = await headers();
    const remoteip = h.get('x-forwarded-for')?.split(',')[0]?.trim() || undefined;
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      signal: AbortSignal.timeout(10_000),
      body: new URLSearchParams({
        secret,
        response: token,
        ...(remoteip ? { remoteip } : {}),
      }),
    });
    if (!res.ok) {
      console.error(`Turnstile siteverify returned HTTP ${res.status}`);
      return { error: 'We could not verify your request. Please try again.' };
    }
    const result = await res.json();
    if (result.success !== true) {
      return { error: 'Please complete the security check before submitting.' };
    }
    // Cloudflare test secret keys omit `action` and return a placeholder
    // hostname, so parity is enforced only when the fields are present.
    // Real production tokens always include both.
    if (typeof result.action === 'string' && result.action !== 'price-check') {
      return { error: 'Please complete the security check before submitting.' };
    }
    const hostname = typeof result.hostname === 'string' ? result.hostname.toLowerCase() : '';
    if (typeof result.hostname === 'string' && expectedHostnames.size > 0 && !expectedHostnames.has(hostname)) {
      console.error(`Turnstile token hostname rejected: ${hostname || '(none)'}`);
      return { error: 'Please complete the security check before submitting.' };
    }
    return { ok: true };
  } catch {
    // Network error to siteverify: fail closed.
    return { error: 'We could not verify your request. Please try again.' };
  }
}

export async function submitPriceCheckLead(
  _previous: PriceCheckLeadState,
  formData: FormData
): Promise<PriceCheckLeadState> {
  const turnstileTokenRaw = formData.get('cf-turnstile-response');
  const verification = await verifyTurnstile(typeof turnstileTokenRaw === 'string' ? turnstileTokenRaw : null);
  if ('error' in verification) return verification;

  const driver_name = String(formData.get('driver_name') ?? '').trim();
  const phone = String(formData.get('phone') ?? '').trim();
  const email = String(formData.get('email') ?? '').trim(); // optional
  const consent = String(formData.get('consent') ?? '').trim();
  const cdlInput = String(formData.get('cdl_years') ?? '').trim();
  const cdl_years = cdlInput ? Number(cdlInput) : null;
  const driverExpRaw = String(formData.get('driver_exp') ?? '').trim().slice(0, 40);
  const driverExpNote = driverExpRaw
    ? DRIVER_EXP_LABELS[driverExpRaw] ?? `Driver experience: ${driverExpRaw}`
    : null;

  if (!driver_name || !phone || consent !== 'yes') {
    return { error: 'Check your name and phone, and confirm consent before submitting.' };
  }
  const phoneDigits = phone.replace(/\D/g, '');
  if (phoneDigits.length < 7) {
    return { error: 'Enter a valid phone number so the licensed professional can reach you.' };
  }
  if (cdlInput && (!Number.isSafeInteger(cdl_years) || (cdl_years as number) < 0)) {
    return { error: 'Enter your years with a CDL as a whole number.' };
  }

  const dot_number = String(formData.get('dot_number') ?? '').trim().slice(0, 20);
  const problem = String(formData.get('problem') ?? '').trim().slice(0, 100);
  const trucks = String(formData.get('trucks') ?? '').trim().slice(0, 20);
  const haul_type = String(formData.get('trailer') ?? '').trim().slice(0, 100);
  const record = String(formData.get('record') ?? '').trim().slice(0, 120);
  const insured = String(formData.get('insured') ?? '').trim().slice(0, 10);
  const state = String(formData.get('state') ?? '').trim().slice(0, 2).toUpperCase();
  const company = String(formData.get('company') ?? '').trim().slice(0, 200);
  const scoreRaw = String(formData.get('score') ?? '').trim();
  const scoreParsed = scoreRaw && Number.isSafeInteger(Number(scoreRaw)) ? Number(scoreRaw) : null;
  const score = scoreParsed === null ? null : Math.max(0, Math.min(100, scoreParsed));
  const gapsRaw = String(formData.get('gaps') ?? '').trim();
  let gaps: string[] = [];
  try {
    const parsed = JSON.parse(gapsRaw);
    if (Array.isArray(parsed)) gaps = parsed.filter((g): g is string => typeof g === 'string').slice(0, 20);
  } catch {
    gaps = [];
  }
  const callbackWindow = String(formData.get('callback') ?? '').trim().slice(0, 50);
  const segmentRaw = String(formData.get('segment') ?? '').trim().slice(0, 20);
  const segmentLabel =
    segmentRaw === 'new' ? 'New authority' : segmentRaw === 'established' ? 'Established carrier' : null;
  const renewal = renewalDate(formData.get('renewalDate'));

  // Attribution arrives from the 90-day first-party cookie, with the funnel's
  // hidden form fields as a fallback for sessions started before the cookie.
  const requestHeaders = await headers();
  const cookieStore = await cookies();
  const storedAttribution = parseLeadAttribution(cookieStore.get('tce_attribution')?.value);
  const origin = requestOrigin(requestHeaders);
  const attr = (key: string, max = 300): string | null => {
    const fromForm = String(formData.get(key) ?? '').trim();
    const fromCookie = (storedAttribution[key] ?? '').trim();
    const value = fromForm || fromCookie;
    return value ? value.slice(0, max) : null;
  };

  const landingPageRaw =
    String(formData.get('landingPage') ?? '').trim().slice(0, 300) ||
    (storedAttribution.landingPage ?? '').trim().slice(0, 300);
  const sourcePage =
    landingPageRaw.startsWith('/') && !landingPageRaw.startsWith('//') ? landingPageRaw : '/price-check';

  // Meta browser/click signals: read Pixel cookies from the request and, when
  // `_fbc` is missing, build the click ID from the stored fbclid + click time.
  const fbclid = attr('fbclid', 500);
  const fbp =
    (cookieStore.get('_fbp')?.value ?? '').trim().slice(0, 200) ||
    (storedAttribution.fbp ?? '').trim().slice(0, 200) ||
    null;
  const fbcCookie =
    (cookieStore.get('_fbc')?.value ?? '').trim().slice(0, 500) ||
    (storedAttribution.fbc ?? '').trim().slice(0, 500) ||
    null;
  const storedFbclid = (storedAttribution.fbclid ?? '').trim();
  const clickAtRaw = (storedAttribution.clickAt ?? '').trim();
  const storedClickAt = /^\d{10,16}$/.test(clickAtRaw) ? Number(clickAtRaw) : null;
  const sameClick = Boolean(fbclid && storedFbclid === fbclid && storedClickAt);
  let fbc: string | null = null;
  if (fbclid) {
    fbc =
      fbcCookie && fbcCookie.endsWith(`.${fbclid}`)
        ? fbcCookie
        : `fb.1.${sameClick && storedClickAt ? storedClickAt : Date.now()}.${fbclid}`;
  } else if (fbcCookie) {
    fbc = fbcCookie;
  }

  const storedLandingUrl = (storedAttribution.landingUrl ?? '').trim();
  let landingUrl = `${origin}${sourcePage}`;
  if (storedLandingUrl) {
    try {
      const parsedLanding = new URL(storedLandingUrl);
      if (parsedLanding.protocol === 'http:' || parsedLanding.protocol === 'https:') {
        landingUrl = parsedLanding.toString().slice(0, 500);
      }
    } catch {
      // Keep the URL derived from the current request.
    }
  }
  const forwardedFor = requestHeaders.get('x-forwarded-for')?.split(',')[0]?.trim() ?? '';
  const clientIp = (forwardedFor || requestHeaders.get('x-real-ip')?.trim() || '').slice(0, 64) || null;
  const clientUserAgent = (requestHeaders.get('user-agent')?.trim() || '').slice(0, 1000) || null;
  // The server action's own Referer header is the funnel page itself, never
  // the external referrer, so only form/cookie attribution can set this.
  const referrer = attr('referrer', 500);

  const notes = [
    'Price check funnel.',
    dot_number ? `DOT: ${dot_number}` : 'No DOT provided, agent pulls file by name',
    problem && `Shopping for: ${problem}`,
    trucks && `Trucks: ${trucks}`,
    haul_type && `Haul: ${haul_type}`,
    state && `State: ${state}`,
    insured && `Current insurance: ${insured}`,
    renewal && `Renewal date: ${renewal}`,
    record && `Record: ${record}`,
    cdl_years !== null &&
      (LICENSE_ONLY_HAULS.includes(haul_type as (typeof LICENSE_ONLY_HAULS)[number])
        ? `Driving experience: ${cdl_years} years`
        : `CDL experience: ${cdl_years} years`),
    driverExpNote,
    score !== null && `Score: ${score}/100`,
    segmentLabel && `File segment: ${segmentLabel}`,
    gaps.length > 0 && `Gaps: ${gaps.join('; ')}`,
    callbackWindow && `Preferred callback: ${callbackWindow}`,
    `Originating page: ${sourcePage}`,
    ...attributionKeys
      .map((key) => {
        const value = attr(key, key === 'fbclid' ? 500 : 200);
        return value ? `${key}: ${value}` : '';
      })
      .filter(Boolean),
  ]
    .filter(Boolean)
    .join(' | ');

  // Flag repeats without blocking them: every request stays a durable record.
  let status = 'new';
  try {
    const { data: dup, error: dupError } = await supabase.rpc('lead_exists', {
      p_email: email || null,
      p_phone: phone || null,
    });
    if (!dupError && dup === true) status = 'duplicate';
  } catch {
    // Non-blocking: the lead still saves even if the duplicate check fails.
  }

  // The id is generated here so the row needs no SELECT/RETURNING policy to
  // report it back; the success page needs the id to attach optional docs.
  const leadId = crypto.randomUUID();
  const { error } = await leadWriteClient.from('leads').insert({
    id: leadId,
    driver_name,
    phone,
    email: email || null,
    company: company || null,
    dot_number: dot_number || null,
    problem: problem || null,
    trucks: trucks || null,
    haul_type: haul_type || null,
    record: record || null,
    insured: insured || null,
    renewal_date: renewal || null,
    cdl_years,
    state: state || null,
    score,
    gaps,
    callback_window: callbackWindow || null,
    source: `website:${sourcePage}`,
    landing_page: sourcePage,
    landing_url: landingUrl,
    referrer,
    utm_source: attr('utm_source', 200),
    utm_medium: attr('utm_medium', 200),
    utm_campaign: attr('utm_campaign', 200),
    utm_term: attr('utm_term', 200),
    utm_content: attr('utm_content', 200),
    gclid: attr('gclid', 200),
    gbraid: attr('gbraid', 200),
    wbraid: attr('wbraid', 200),
    fbclid,
    fbp,
    fbc,
    notes,
    violation_code: problem || (insured === 'Yes' ? 'Replacing coverage' : 'New coverage'),
    status,
  });

  if (error) {
    console.error('Price check submission error:', error);
    return { error: 'We could not save your request. Please try again.' };
  }

  // Meta Conversions API: queue the website Lead only for real, non-duplicate
  // saves. A queue failure never fails the saved lead. If dataset credentials
  // exist, try an immediate send after the response; the daily cron retries.
  if (status !== 'duplicate') {
    let queued = false;
    try {
      await queueMetaLeadEvent({
        leadId,
        eventTime: Math.floor(Date.now() / 1000),
        eventSourceUrl: `${origin}/price-check`,
        userData: buildMetaUserData({
          phone,
          email,
          name: driver_name,
          state,
          externalId: leadId,
          fbp,
          fbc,
          clientIp,
          clientUserAgent,
        }),
        customData: { value: getMetaLeadValueUsd(), currency: META_CURRENCY },
      });
      queued = true;
    } catch (metaError) {
      console.error('Meta CAPI queue error:', metaError);
    }
    if (queued && isMetaCapiConfigured()) {
      after(async () => {
        try {
          await processMetaOutbox({ limit: 5 });
        } catch (metaError) {
          console.error('Meta CAPI immediate send error:', metaError);
        }
      });
    }
  }

  // Email alert to the owner. Runs after the response so a mail provider
  // problem can never delay or fail the saved lead.
  after(async () => {
    try {
      const result = await sendLeadAlert({
        leadId,
        submittedAt: new Date(),
        driverName: driver_name,
        phone,
        email: email || null,
        company: company || null,
        dotNumber: dot_number || null,
        state: state || null,
        trucks: trucks || null,
        haulType: haul_type || null,
        callbackWindow: callbackWindow || null,
        insured: insured || null,
        renewalDate: renewal,
        cdlYears: cdl_years,
        score,
        gaps,
        problem: problem || null,
        isDuplicate: status === 'duplicate',
        landingUrl,
        referrer,
        utmSource: attr('utm_source', 200),
        utmMedium: attr('utm_medium', 200),
        utmCampaign: attr('utm_campaign', 200),
        utmTerm: attr('utm_term', 200),
        utmContent: attr('utm_content', 200),
        fbclid,
        gclid: attr('gclid', 200),
      });
      if (result.sent) {
        console.info('Lead alert sent:', result.id);
      } else if (result.error !== 'not_configured') {
        console.error('Lead alert not sent:', result.error);
      }
    } catch (notifyError) {
      console.error('Lead alert error:', notifyError);
    }
  });

  // The last four digits travel to the success page so the optional doc
  // upload step can prove it belongs to this lead before accepting files.
  const phoneLast4 = phoneDigits.slice(-4);
  return {
    saved: true,
    leadId,
    phoneLast4,
    // Duplicate-status rows never enter the Meta outbox or browser Pixel.
    metaEligible: status !== 'duplicate',
  } as const;
}
