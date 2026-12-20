import 'server-only';

import { createHash } from 'node:crypto';
import { leadWriteClient } from '@/lib/supabase-lead-write';
import {
  META_CURRENCY,
  META_PLACEHOLDER_VALUE_USD,
  type MetaEventName,
} from '@/lib/meta-events';

/**
 * Meta Conversions API bridge for the price-check funnel.
 *
 * Env contract (names only, values live in the deployment settings):
 * - NEXT_PUBLIC_META_PIXEL_ID: the dataset/pixel ID; also turns on the browser Pixel.
 * - META_DATASET_ID: optional server-only alias for the dataset ID.
 * - META_CAPI_ACCESS_TOKEN: dataset access token. Without it, events queue and wait.
 * - META_TEST_EVENT_CODE: optional Test Events code while verifying.
 * - META_LEAD_VALUE_USD / META_QUALIFIED_VALUE_USD / META_BOUND_VALUE_USD:
 *   optional flat event values in USD. Unset uses META_PLACEHOLDER_VALUE_USD.
 * - META_GRAPH_API_VERSION (default v27.0, current Graph API release Nov 2026)
 *   and META_GRAPH_API_BASE_URL (default https://graph.facebook.com; override
 *   only for local mock-server tests).
 */

export type { MetaEventName } from '@/lib/meta-events';

export type MetaConfig = {
  configured: boolean;
  datasetId: string;
  token: string;
  testEventCode: string;
  graphVersion: string;
  baseUrl: string;
};

export type MetaProcessResult = {
  configured: boolean;
  dryRun: boolean;
  pending: number;
  claimed: number;
  sent: number;
  failed: number;
  expired: number;
  error?: string;
  preview?: Array<{
    id: string;
    event_name: MetaEventName;
    event_id: string;
    payload: Record<string, unknown>;
  }>;
};

type MetaOutboxRow = {
  id: string;
  lead_id: string;
  event_name: MetaEventName;
  event_id: string;
  event_time: number;
  event_source_url: string | null;
  user_data: Record<string, unknown>;
  custom_data: Record<string, unknown> | null;
  attempts: number;
};

const MAX_ATTEMPTS = 5;
const SEND_TIMEOUT_MS = 8000;
const STALE_LOCK_MS = 10 * 60 * 1000;
/** Meta rejects events whose event_time is more than 7 days old. */
const MAX_EVENT_AGE_SECONDS = 7 * 24 * 60 * 60;
const DEFAULT_GRAPH_VERSION = 'v27.0';
const DEFAULT_GRAPH_BASE_URL = 'https://graph.facebook.com';

const VALUE_ENV: Record<MetaEventName, string> = {
  Lead: 'META_LEAD_VALUE_USD',
  QualifiedLead: 'META_QUALIFIED_VALUE_USD',
  PolicyBound: 'META_BOUND_VALUE_USD',
};

export function getMetaConfig(): MetaConfig {
  const datasetId = (process.env.META_DATASET_ID || process.env.NEXT_PUBLIC_META_PIXEL_ID || '').trim();
  const token = (process.env.META_CAPI_ACCESS_TOKEN || '').trim();
  const testEventCode = (process.env.META_TEST_EVENT_CODE || '').trim();
  const graphVersion = (process.env.META_GRAPH_API_VERSION || DEFAULT_GRAPH_VERSION).trim();
  const baseUrl = (process.env.META_GRAPH_API_BASE_URL || DEFAULT_GRAPH_BASE_URL).trim().replace(/\/+$/, '');
  return {
    configured: Boolean(datasetId && token),
    datasetId,
    token,
    testEventCode,
    graphVersion,
    baseUrl,
  };
}

export function isMetaCapiConfigured(): boolean {
  return getMetaConfig().configured;
}

function readValueOverride(envName: string): number | null {
  const raw = (process.env[envName] || '').trim();
  if (!raw) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

/** Browser and server Lead events both use this value so they stay consistent. */
export function getMetaLeadValueUsd(): number {
  return readValueOverride(VALUE_ENV.Lead) ?? META_PLACEHOLDER_VALUE_USD;
}

/** Flat per-stage value from env, falling back to the shared placeholder. */
export function metaEventDefaultValue(eventName: MetaEventName): number {
  return readValueOverride(VALUE_ENV[eventName]) ?? META_PLACEHOLDER_VALUE_USD;
}

/** Meta wants digits only with country code: 10-digit US numbers get a leading 1. */
export function normalizePhoneForMeta(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return digits.length === 10 ? `1${digits}` : digits;
}

export function hashForMeta(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

/**
 * Meta wants names lowercase with no punctuation, letters and spaces only.
 * Roman a-z is recommended; accented characters stay as UTF-8.
 */
function normalizeNamePart(value: string): string {
  return value
    .replace(/[^\p{L}\s]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/** First token becomes the first name, last token the last name; middles drop. */
function splitNameForMeta(fullName: string): { first: string; last: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { first: '', last: '' };
  return {
    first: normalizeNamePart(parts[0]),
    last: parts.length > 1 ? normalizeNamePart(parts[parts.length - 1]) : '',
  };
}

/**
 * Hashed contact data plus browser signals. Raw phone, email and name never
 * reach the outbox; only their SHA-256 hex digests do. `fbc`/`fbp` and the IP
 * and user agent are the only plain-text values here, and Meta forbids hashing
 * those.
 */
export function buildMetaUserData(input: {
  phone?: string | null;
  email?: string | null;
  name?: string | null;
  state?: string | null;
  externalId?: string | null;
  fbp?: string | null;
  fbc?: string | null;
  clientIp?: string | null;
  clientUserAgent?: string | null;
}): Record<string, unknown> {
  const userData: Record<string, unknown> = {};
  const phone = normalizePhoneForMeta(input.phone || '');
  if (phone.length >= 10) userData.ph = [hashForMeta(phone)];
  const email = (input.email || '').trim().toLowerCase();
  if (email) userData.em = [hashForMeta(email)];

  // Person identifiers Meta scores separately from email and phone. The
  // external ID is the advertiser's own lead ID, deliberately distinct from
  // the em/ph hashes so it adds a second match key rather than repeating one.
  const externalId = (input.externalId || '').trim();
  if (externalId) userData.external_id = [hashForMeta(externalId)];

  const { first, last } = splitNameForMeta(input.name || '');
  if (first) userData.fn = [hashForMeta(first)];
  if (last) userData.ln = [hashForMeta(last)];

  // Meta wants the 2-character ANSI state code in lowercase before hashing.
  const state = (input.state || '').trim().toLowerCase();
  if (/^[a-z]{2}$/.test(state)) userData.st = [hashForMeta(state)];

  if (input.fbp) userData.fbp = input.fbp;
  if (input.fbc) userData.fbc = input.fbc;
  if (input.clientIp) userData.client_ip_address = input.clientIp;
  if (input.clientUserAgent) userData.client_user_agent = input.clientUserAgent;
  return userData;
}

/**
 * Queue the website Lead event for server-side sending. The browser Pixel uses
 * the same event_id (the lead UUID) so Meta deduplicates the pair.
 */
export async function queueMetaLeadEvent(input: {
  leadId: string;
  eventTime: number;
  eventSourceUrl: string;
  userData: Record<string, unknown>;
  customData?: Record<string, unknown> | null;
}): Promise<void> {
  const { error } = await leadWriteClient.from('meta_conversion_events').insert({
    lead_id: input.leadId,
    event_name: 'Lead',
    event_id: input.leadId,
    event_time: input.eventTime,
    event_source_url: input.eventSourceUrl,
    user_data: input.userData,
    custom_data: input.customData ?? null,
    status: 'pending',
  });
  if (error && error.code !== '23505') {
    throw new Error(error.message);
  }
}

/** Website leads happen on the site; qualified/bound stages happen on the call. */
export function buildMetaEventPayload(
  row: Pick<
    MetaOutboxRow,
    'event_name' | 'event_id' | 'event_time' | 'event_source_url' | 'user_data' | 'custom_data'
  >
): Record<string, unknown> {
  const isWebsiteEvent = row.event_name === 'Lead';
  const payload: Record<string, unknown> = {
    event_name: row.event_name,
    event_time: Number(row.event_time),
    event_id: row.event_id,
    action_source: isWebsiteEvent ? 'website' : 'phone_call',
    user_data: row.user_data,
  };
  if (isWebsiteEvent && row.event_source_url) {
    payload.event_source_url = row.event_source_url;
  }
  const custom: Record<string, unknown> = { ...(row.custom_data || {}) };
  const value =
    typeof custom.value === 'number' && Number.isFinite(custom.value)
      ? custom.value
      : metaEventDefaultValue(row.event_name);
  custom.value = value;
  custom.currency = typeof custom.currency === 'string' && custom.currency ? custom.currency : META_CURRENCY;
  payload.custom_data = custom;
  return payload;
}

type SendResult = {
  ok: boolean;
  response?: Record<string, unknown>;
  error?: string;
};

async function sendMetaEvents(config: MetaConfig, data: Record<string, unknown>[]): Promise<SendResult> {
  const url = `${config.baseUrl}/${encodeURIComponent(config.graphVersion)}/${encodeURIComponent(config.datasetId)}/events?access_token=${encodeURIComponent(config.token)}`;
  const body: Record<string, unknown> = { data };
  if (config.testEventCode) body.test_event_code = config.testEventCode;
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
      cache: 'no-store',
    });
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? `Network error: ${error.message}` : 'Network error',
    };
  }
  let json: Record<string, unknown> | null = null;
  try {
    json = (await res.json()) as Record<string, unknown>;
  } catch {
    json = null;
  }
  const received = typeof json?.events_received === 'number' ? json.events_received : 0;
  if (res.ok && received > 0) {
    return { ok: true, response: json ?? {} };
  }
  const apiError = json?.error as { message?: unknown } | undefined;
  const messages = Array.isArray(json?.messages)
    ? `Meta messages: ${JSON.stringify(json.messages).slice(0, 300)}`
    : '';
  return {
    ok: false,
    error:
      (typeof apiError?.message === 'string' && apiError.message) ||
      messages ||
      `HTTP ${res.status}`,
    response: json ?? undefined,
  };
}

/**
 * Send pending outbox events, oldest first. Missing credentials leave rows
 * untouched so nothing is ever marked sent without Meta accepting it.
 * dryRun builds the exact payloads without claiming or sending anything.
 */
export async function processMetaOutbox(
  options: { limit?: number; dryRun?: boolean } = {}
): Promise<MetaProcessResult> {
  const limit = Math.max(1, Math.min(options.limit ?? 25, 100));
  const dryRun = options.dryRun === true;
  const config = getMetaConfig();
  const empty: MetaProcessResult = {
    configured: config.configured,
    dryRun,
    pending: 0,
    claimed: 0,
    sent: 0,
    failed: 0,
    expired: 0,
  };

  try {
    if (!config.configured && !dryRun) {
      const { count, error } = await leadWriteClient
        .from('meta_conversion_events')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'pending');
      if (error) throw new Error(error.message);
      return { ...empty, pending: count ?? 0 };
    }

    if (!dryRun) {
      const staleBefore = new Date(Date.now() - STALE_LOCK_MS).toISOString();
      const { error: unlockError } = await leadWriteClient
        .from('meta_conversion_events')
        .update({ status: 'pending', locked_at: null, updated_at: new Date().toISOString() })
        .eq('status', 'sending')
        .lt('locked_at', staleBefore);
      if (unlockError) throw new Error(unlockError.message);
    }

    const { data: pending, error: pendingError } = await leadWriteClient
      .from('meta_conversion_events')
      .select('id, lead_id, event_name, event_id, event_time, event_source_url, user_data, custom_data, attempts')
      .eq('status', 'pending')
      .lt('attempts', MAX_ATTEMPTS)
      .order('event_time', { ascending: true })
      .limit(limit);
    if (pendingError) throw new Error(pendingError.message);
    const rows = (pending ?? []) as MetaOutboxRow[];

    if (dryRun) {
      return {
        ...empty,
        pending: rows.length,
        preview: rows.map((row) => ({
          id: row.id,
          event_name: row.event_name,
          event_id: row.event_id,
          payload: buildMetaEventPayload(row),
        })),
      };
    }

    let claimed = 0;
    let sent = 0;
    let failed = 0;
    let expired = 0;
    const nowIso = () => new Date().toISOString();
    const nowSeconds = Math.floor(Date.now() / 1000);

    for (const row of rows) {
      const eventTime = Number(row.event_time);
      if (!Number.isFinite(eventTime) || nowSeconds - eventTime > MAX_EVENT_AGE_SECONDS) {
        const { error: expireError } = await leadWriteClient
          .from('meta_conversion_events')
          .update({
            status: 'failed',
            locked_at: null,
            last_error: 'Expired: event_time is older than 7 days before sending to Meta',
            updated_at: nowIso(),
          })
          .eq('id', row.id)
          .eq('status', 'pending');
        if (expireError) console.error('Meta outbox expiry update error:', expireError);
        expired += 1;
        continue;
      }

      const attempts = row.attempts + 1;
      const { data: claimedRows, error: claimError } = await leadWriteClient
        .from('meta_conversion_events')
        .update({ status: 'sending', locked_at: nowIso(), attempts, updated_at: nowIso() })
        .eq('id', row.id)
        .eq('status', 'pending')
        .select('id');
      if (claimError) {
        console.error('Meta outbox claim error:', claimError);
        continue;
      }
      if (!claimedRows || claimedRows.length === 0) continue;
      claimed += 1;

      const result = await sendMetaEvents(config, [buildMetaEventPayload(row)]);
      if (result.ok) {
        const { error: markError } = await leadWriteClient
          .from('meta_conversion_events')
          .update({
            status: 'sent',
            sent_at: nowIso(),
            locked_at: null,
            last_error: null,
            response: result.response,
            updated_at: nowIso(),
          })
          .eq('id', row.id);
        if (markError) console.error('Meta outbox sent-mark error:', markError);
        sent += 1;
      } else {
        const terminal = attempts >= MAX_ATTEMPTS;
        const { error: failError } = await leadWriteClient
          .from('meta_conversion_events')
          .update({
            status: terminal ? 'failed' : 'pending',
            locked_at: null,
            last_error: (result.error ?? `HTTP failure`).slice(0, 500),
            response: result.response ?? null,
            updated_at: nowIso(),
          })
          .eq('id', row.id);
        if (failError) console.error('Meta outbox failure-mark error:', failError);
        failed += 1;
      }
    }

    return { configured: true, dryRun: false, pending: rows.length, claimed, sent, failed, expired };
  } catch (error) {
    console.error('Meta outbox processing error:', error);
    return {
      ...empty,
      error: error instanceof Error ? error.message : 'Meta outbox processing failed',
    };
  }
}
