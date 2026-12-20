'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, FileText, PhoneCall } from 'lucide-react';
import { BrandLockup } from '@/components/BrandMark';
import { PostSubmitDocs } from '@/components/price-check/PostSubmitDocs';
import { CALLER_NUMBER, CALLER_TEL_HREF } from '@/lib/caller-id';

/**
 * Time-aware thank-you page for the price-check funnel.
 * Fast window: 5:30am-2:00pm Pacific (call in 1-5 minutes).
 * Home window: 12:00am-5:30am Pacific (call after 5:30am, or sooner if available).
 * Off window: 2:00pm-12:00am Pacific (lead picks tonight or tomorrow morning).
 */
function pacificMinutes() {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    hour: 'numeric',
    minute: 'numeric',
    hour12: false,
  }).formatToParts(new Date());
  const hourPart = parts.find((p) => p.type === 'hour')?.value;
  const minutePart = parts.find((p) => p.type === 'minute')?.value;
  const hour = hourPart === '24' ? 0 : Number(hourPart);
  const minute = Number(minutePart);
  return hour * 60 + minute;
}

function isFastWindow(minutes: number) {
  return minutes >= 5 * 60 + 30 && minutes < 14 * 60;
}

function callState(choice: string, minutes: number) {
  if (choice.includes('After 5:30am')) {
    return {
      active: false,
      headline: `Your expert will call after 5:30am Pacific from ${CALLER_NUMBER}. Takes ~5 minutes for your exact number.`,
      status: 'Call queued - after 5:30am Pacific',
    };
  }
  if (choice.includes('Tonight 12:00am-5:30am')) {
    return {
      active: false,
      headline: `Your call is set for tonight, 12:00am-5:30am Pacific, from ${CALLER_NUMBER}. Takes ~5 minutes for your exact number.`,
      status: 'Scheduled call - tonight, 12:00am-5:30am Pacific',
    };
  }
  if (choice.includes('Tomorrow 5:30am-2:00pm')) {
    return {
      active: false,
      headline: `Your call is set for tomorrow, 5:30am-2:00pm Pacific, from ${CALLER_NUMBER}. Takes ~5 minutes for your exact number.`,
      status: 'Scheduled call - tomorrow, 5:30am-2:00pm Pacific',
    };
  }
  if (isFastWindow(minutes)) {
    return {
      active: true,
      headline: 'An expert is dialing you now (1–5 min). Takes ~5 minutes for your exact number.',
      status: `Call window active — watch for ${CALLER_NUMBER}`,
    };
  }
  return {
    active: false,
    headline: `We're closed right now — we'll call you first thing when we open at 5:30am Pacific from ${CALLER_NUMBER}.`,
    status: 'Call window closed — opens 5:30am Pacific',
  };
}

export default function PriceCheckSuccessPage() {
  const [params, setParams] = useState<{
    score: string;
    callback: string;
    seg: string;
    lead: string;
    p: string;
  }>({
    score: '',
    callback: 'ASAP (1-5 min, 5:30am-2:00pm PT)',
    seg: '',
    lead: '',
    p: '',
  });
  const [minutesNow, setMinutesNow] = useState<number>(9 * 60);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- params come from
       window.location and the clock, so state must start empty and fill in
       after mount to keep the server render and first client paint identical. */
    const query = new URLSearchParams(window.location.search);
    setParams({
      score: query.get('score') ?? '',
      callback: query.get('callback') ?? 'ASAP (1-5 min, 5:30am-2:00pm PT)',
      seg: query.get('seg') ?? '',
      lead: query.get('lead') ?? '',
      p: query.get('p') ?? '',
    });
    setMinutesNow(pacificMinutes());
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const call = callState(params.callback, minutesNow);

  return (
    <div className="min-h-screen bg-industrial-900 text-white">
      <header className="border-b border-industrial-800">
        <div className="mx-auto flex h-11 max-w-2xl items-center px-4">
          <BrandLockup />
        </div>
      </header>

      <main className="mx-auto w-full max-w-lg px-4 pb-10 pt-4 text-center sm:pt-6">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-green-500/10">
          <CheckCircle2 className="h-6 w-6 text-green-400" />
        </div>

        <h1 className="mt-2 font-display text-3xl font-bold uppercase leading-none md:text-4xl">
          You&apos;re in.
        </h1>
        <p className="mx-auto mt-1.5 max-w-md text-sm font-semibold leading-snug text-white sm:text-base">
          {call.headline}
        </p>
        <p
          aria-live="polite"
          className={`mt-1.5 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[0.7rem] font-bold uppercase tracking-wide ${
            call.active
              ? 'border-green-500/30 bg-green-500/10 text-green-300'
              : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
          }`}
        >
          <span className="relative flex h-2 w-2">
            <span
              className={`absolute inline-flex h-full w-full rounded-full opacity-75 ${
                call.active ? 'animate-ping bg-green-400' : 'bg-amber-400'
              }`}
            />
            <span
              className={`relative inline-flex h-2 w-2 rounded-full ${
                call.active ? 'bg-green-400' : 'bg-amber-400'
              }`}
            />
          </span>
          {call.status}
        </p>
        {params.score && (
          <p className="mt-1.5 text-[0.7rem] text-industrial-400">
            Quote readiness: <span className="font-bold text-white">{params.score}/100</span>
            {params.seg && (
              <span className="ml-1.5 rounded-full border border-industrial-600 px-1.5 py-0.5 text-[0.6rem] uppercase text-industrial-300">
                {params.seg === 'new' ? 'New authority' : 'Established file'}
              </span>
            )}
          </p>
        )}

        <div className="mt-3 rounded-xl border border-industrial-700 bg-industrial-800/80 p-3 text-left">
          <div className="flex items-start gap-3">
            <PhoneCall className="mt-0.5 h-5 w-5 shrink-0 text-safety-orange" />
            <div>
              <p className="text-sm font-bold">
                Save / answer{' '}
                <a href={CALLER_TEL_HREF} className="text-safety-orange underline decoration-safety-orange/50 underline-offset-2">
                  {CALLER_NUMBER}
                </a>
              </p>
              <p className="mt-0.5 text-xs leading-snug text-industrial-400">
                We just texted you from this same number. Don&apos;t send it to voicemail.
              </p>
            </div>
          </div>
          <div className="mt-3 flex items-start gap-3 border-t border-industrial-700 pt-3">
            <FileText className="mt-0.5 h-5 w-5 shrink-0 text-safety-orange" />
            <p className="text-xs leading-snug text-industrial-400">
              <span className="font-bold text-industrial-300">Have handy (optional):</span> Your DOT# or current
              declarations page so we can quote faster.
            </p>
          </div>
        </div>

        {params.lead && params.p && (
          <PostSubmitDocs leadId={params.lead} last4={params.p} />
        )}

        <p className="mt-3 text-xs text-industrial-500">
          Questions before then? Reply to our text or call{' '}
          <a href={CALLER_TEL_HREF} className="text-industrial-300 underline decoration-industrial-600 underline-offset-2 hover:text-white">
            {CALLER_NUMBER}
          </a>
          .
        </p>
      </main>
    </div>
  );
}
