'use client'

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import posthog from "posthog-js";
import {
  attributionKeys,
  clickIdKeys,
  readLeadAttribution,
  syncMetaCookiesToAttribution,
  writeLeadAttribution,
} from "@/lib/lead-attribution";

export default function PostHogPageView() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (pathname) {
      try {
        const stored = readLeadAttribution();
        const next: Record<string, string> = { ...stored };
        let changed = false;
        const now = String(Date.now());

        // First touch: where they originally landed and how they got here.
        if (!next.landingPage) {
          next.landingPage = pathname;
          next.landingUrl = `${window.location.origin}${pathname}${window.location.search || ''}`.slice(0, 1000);
          next.referrer = document.referrer || '';
          next.landedAt = now;
          changed = true;
        }

        // Last touch for campaign and click IDs: an ad click later in the
        // journey must replace an earlier organic visit, or the ad gets no credit.
        let hasNewClickId = false;
        for (const key of attributionKeys) {
          const value = searchParams?.get(key)?.slice(0, key === 'fbclid' ? 500 : 200);
          if (!value) continue;
          if (next[key] !== value) {
            next[key] = value;
            changed = true;
            if ((clickIdKeys as readonly string[]).includes(key)) hasNewClickId = true;
          }
        }
        if (hasNewClickId) {
          next.clickAt = now;
          changed = true;
        }

        if (changed) writeLeadAttribution(next);
        // Once the browser Pixel is live, fold its `_fbp`/`_fbc` cookies into
        // the same 90-day first-party attribution record.
        syncMetaCookiesToAttribution();
      } catch {
        // Attribution never blocks a page view.
      }
    }
    // Track pageview
    if (pathname && posthog) {
      let url = window.origin + pathname;
      if (searchParams && searchParams.toString()) {
        url = url + `?${searchParams.toString()}`;
      }
      posthog.capture('$pageview', {
        '$current_url': url,
      });
    }
  }, [pathname, searchParams]);

  return null;
}
