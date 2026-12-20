import { createHash, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { processMetaOutbox } from '@/lib/meta-capi';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' };

function tokenMatches(provided: string, expected: string): boolean {
  if (!provided) return false;
  const a = createHash('sha256').update(provided).digest();
  const b = createHash('sha256').update(expected).digest();
  return timingSafeEqual(a, b);
}

function isAuthorized(request: Request, secret: string): boolean {
  const auth = request.headers.get('authorization') ?? '';
  const bearer = /^Bearer\s+(.+)$/i.exec(auth)?.[1]?.trim() ?? '';
  const headerSecret = request.headers.get('x-cron-secret')?.trim() ?? '';
  return tokenMatches(bearer, secret) || tokenMatches(headerSecret, secret);
}

async function handle(request: Request): Promise<Response> {
  const secret = (process.env.CRON_SECRET ?? '').trim();
  if (!secret) {
    console.error('CRON_SECRET is not configured; the Meta CAPI processor is locked.');
    return NextResponse.json(
      { error: 'CRON_SECRET is not configured' },
      { status: 503, headers: NO_STORE }
    );
  }
  if (!isAuthorized(request, secret)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE });
  }

  const url = new URL(request.url);
  const dryRunParam = url.searchParams.get('dryRun');
  const dryRun = dryRunParam === '1' || dryRunParam === 'true';
  const limitRaw = Number(url.searchParams.get('limit') ?? '');
  const limit = Number.isFinite(limitRaw) && limitRaw > 0 ? Math.floor(limitRaw) : 25;

  const result = await processMetaOutbox({ dryRun, limit });
  return NextResponse.json(result, { status: result.error ? 500 : 200, headers: NO_STORE });
}

/** Vercel Cron calls GET with `Authorization: Bearer $CRON_SECRET`. */
export async function GET(request: Request) {
  return handle(request);
}

/** Manual trigger from a server or admin tool with the same secret. */
export async function POST(request: Request) {
  return handle(request);
}
