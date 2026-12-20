'use client';

import { useEffect } from 'react';
import { META_CURRENCY, META_LEAD_EVENT } from '@/lib/meta-events';
import { syncMetaCookiesToAttribution } from '@/lib/lead-attribution';

type MetaPixelFn = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push?: unknown;
  loaded?: boolean;
  version?: string;
};

type MetaWindow = Window & { fbq?: MetaPixelFn; _fbq?: MetaPixelFn };

let initializedPixelId: string | null = null;
const firedLeadIds = new Set<string>();
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Load the Meta Pixel only when NEXT_PUBLIC_META_PIXEL_ID exists (the server
 * page renders this component conditionally). Commands are queued until
 * fbevents.js finishes loading, the same way Meta's base snippet works.
 */
function ensurePixel(pixelId: string): MetaPixelFn | null {
  const w = window as MetaWindow;
  if (!w.fbq) {
    const stub = function (...args: unknown[]) {
      if (stub.callMethod) Reflect.apply(stub.callMethod, stub, args);
      else stub.queue.push(args);
    } as MetaPixelFn;
    stub.queue = [];
    stub.loaded = true;
    stub.version = '2.0';
    w.fbq = stub;
    w._fbq = stub;
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(script);
  }
  const fbq = w.fbq;
  if (!fbq) return null;
  if (initializedPixelId !== pixelId) {
    fbq('init', pixelId);
    fbq('track', 'PageView');
    initializedPixelId = pixelId;
  }
  return fbq;
}

export function MetaPixel({ pixelId, leadValue }: { pixelId: string; leadValue: number }) {
  useEffect(() => {
    if (!pixelId) return;
    ensurePixel(pixelId);

    const onLead = (event: Event) => {
      const leadId = (event as CustomEvent<{ leadId?: unknown }>).detail?.leadId;
      if (typeof leadId !== 'string' || !UUID_RE.test(leadId) || firedLeadIds.has(leadId)) return;
      const fbq = (window as MetaWindow).fbq;
      if (!fbq) return;
      firedLeadIds.add(leadId);
      fbq('track', 'Lead', { value: leadValue, currency: META_CURRENCY }, { eventID: leadId });
    };

    window.addEventListener(META_LEAD_EVENT, onLead);
    // fbevents.js loads asynchronously and drops `_fbp`/`_fbc` once initialized;
    // copy them into the 90-day attribution cookie shortly after mount.
    const syncTimer = window.setTimeout(syncMetaCookiesToAttribution, 2000);
    return () => {
      window.removeEventListener(META_LEAD_EVENT, onLead);
      window.clearTimeout(syncTimer);
    };
  }, [pixelId, leadValue]);

  return null;
}
