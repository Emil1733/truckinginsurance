'use client';

import Script from 'next/script';
import { useEffect, useRef, useState } from 'react';

type TurnstileWidgetId = string;

declare global {
  interface Window {
    turnstile: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          action: string;
          theme?: 'auto' | 'light' | 'dark';
          retry?: 'auto' | 'never';
          callback?: (token: string) => void;
          'expired-callback'?: () => void;
          'error-callback'?: () => void;
        }
      ) => TurnstileWidgetId;
      reset: (widgetId: TurnstileWidgetId) => void;
    };
  }
}

/**
 * Sitekey is public and compiled into the client bundle from the env at build
 * time. The secret never leaves the server.
 */
export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? '';
export const TURNSTILE_ACTION = 'price-check';

export function TurnstileWidget({
  enabled,
  onToken,
  onFailure,
  resetSignal,
}: {
  enabled: boolean;
  /** Token issued by the widget, or '' when expired or reset. */
  onToken: (token: string) => void;
  /** The script or widget could not load: the parent blocks the submit. */
  onFailure: () => void;
  /** Bump this after every submit attempt so the widget issues a fresh token. */
  resetSignal: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const idRef = useRef<TurnstileWidgetId | null>(null);
  const handledResetRef = useRef(resetSignal);
  const [scriptReady, setScriptReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!enabled || !scriptReady || failed || idRef.current !== null) return;
    const container = containerRef.current;
    if (!container) return;
    try {
      idRef.current = window.turnstile.render(container, {
        sitekey: TURNSTILE_SITE_KEY,
        action: TURNSTILE_ACTION,
        theme: 'dark',
        retry: 'auto',
        callback: (token: string) => onToken(token),
        'expired-callback': () => onToken(''),
        'error-callback': () => onToken(''),
      });
    } catch {
      setFailed(true);
      onFailure();
    }
  }, [enabled, scriptReady, failed, onToken, onFailure]);

  useEffect(() => {
    if (!enabled || resetSignal === handledResetRef.current) return;
    handledResetRef.current = resetSignal;
    if (idRef.current !== null) {
      window.turnstile.reset(idRef.current);
      onToken('');
    }
  }, [enabled, resetSignal, onToken]);

  if (!enabled) return null;

  return (
    <div>
      <Script
        id="turnstile-script"
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onReady={() => setScriptReady(true)}
        onError={() => {
          setFailed(true);
          onFailure();
        }}
      />
      <div ref={containerRef} aria-label="Security check" />
      {failed && (
        <p role="alert" className="text-sm text-red-300">
          The security check did not load. Refresh the page and try again.
        </p>
      )}
    </div>
  );
}
