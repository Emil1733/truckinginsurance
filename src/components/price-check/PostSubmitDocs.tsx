'use client';

import { useActionState, useEffect, useState } from 'react';
import { CheckCircle2, Send, ShieldCheck } from 'lucide-react';
import posthog from 'posthog-js';
import { submitLeadDocs, type LeadDocsState } from '@/actions/lead-docs';
import { CALLER_NUMBER } from '@/lib/caller-id';

const CARGO_OPTIONS = ['$100k', '$250k', '$500k', '$1M+', 'Not sure'] as const;
const DAMAGE_OPTIONS = ['Yes, cover the trucks', 'Liability only', 'Not sure'] as const;
const RADIUS_OPTIONS = ['Local (under 200 mi)', 'Regional (200–500 mi)', 'Long haul (500+ mi)', 'Not sure'] as const;
const INSURED_OPTIONS = ['Yes', 'No'] as const;
const DRIVER_EXP_OPTIONS = ['Yes, all 2+ years', 'Some are newer', 'Not sure'] as const;

/**
 * Optional post-submit step on the thank-you page. The DOT field leads, the
 * rest are one-tap pills, and the whole thing can be skipped without holding
 * up the call. Field names match the server action's whitelist exactly.
 */
function PillGroup({
  label,
  hint,
  options,
  value,
  onChange,
  columns,
}: {
  label: string;
  hint?: string;
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
  columns: string;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="text-[0.7rem] font-bold uppercase tracking-wide text-slate-200">{label}</legend>
      {hint && <p className="mt-0.5 text-[0.66rem] leading-snug text-slate-400">{hint}</p>}
      <div className={`mt-1.5 grid gap-1.5 ${columns}`}>
        {options.map((option) => {
          const selected = value === option;
          const wideOnMobile = option === 'Not sure' && (options.length === 3 || options.length === 5);
          return (
            <button
              key={option}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(selected ? '' : option)}
              className={`flex min-h-9 items-center justify-center rounded-md border px-2 py-1.5 text-center text-[0.72rem] font-semibold leading-tight transition ${
                wideOnMobile ? 'col-span-2 sm:col-span-1' : ''
              } ${
                selected
                  ? 'border-safety-orange bg-safety-orange/15 text-white'
                  : 'border-slate-600 bg-white/5 text-slate-300 hover:border-slate-500 hover:bg-white/10'
              }`}
            >
              {option}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function PostSubmitDocs({ leadId, last4 }: { leadId: string; last4: string }) {
  const [skipped, setSkipped] = useState(false);
  const [showForm, setShowForm] = useState(true);
  const [dot, setDot] = useState('');
  const [cargo, setCargo] = useState('');
  const [damage, setDamage] = useState('');
  const [radius, setRadius] = useState('');
  const [hasInsurance, setHasInsurance] = useState('');
  const [allDriversExperienced, setAllDriversExperienced] = useState('');
  const [state, formAction, pending] = useActionState<LeadDocsState, FormData>(submitLeadDocs, null);

  useEffect(() => {
    if (state && 'saved' in state && state.saved) {
      setShowForm(false);
      posthog.capture('lead_docs_saved', { lead_id: leadId });
    }
  }, [state, leadId]);

  if (state && 'saved' in state && state.saved) {
    return (
      <section className="mt-4 rounded-lg border border-slate-700 bg-slate-900/70 p-4 text-left">
        <p className="flex items-center gap-2 text-sm font-bold text-white">
          <CheckCircle2 className="h-4 w-4 text-green-400" />
          Got it - your expert has the details
        </p>
        <p className="mt-1 text-xs leading-snug text-slate-300">
          Keep your phone nearby for {CALLER_NUMBER}. We&apos;ll use what you shared to tighten the number.
        </p>
      </section>
    );
  }

  if (skipped) {
    return (
      <section className="mt-4 rounded-lg border border-slate-700 bg-slate-900/70 p-4 text-left">
        <p className="flex items-center gap-2 text-sm font-bold text-white">
          <CheckCircle2 className="h-4 w-4 text-safety-orange" />
          Got it — keep your phone nearby for {CALLER_NUMBER}.
        </p>
        <p className="mt-1 text-xs leading-snug text-slate-300">
          Your request is saved. We&apos;ll fill in the rest on the call.
        </p>
        <button
          type="button"
          onClick={() => {
            setSkipped(false);
            setShowForm(true);
          }}
          className="mt-2 min-h-9 text-xs font-bold text-safety-orange underline underline-offset-2"
        >
          Add details now
        </button>
      </section>
    );
  }

  return (
    <section className="mt-4 rounded-lg border border-slate-700 bg-slate-900/70 p-4 text-left">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-bold uppercase tracking-wide text-white">
            Speed up your quote (60 seconds)
          </p>
          <p className="mt-1 text-xs leading-snug text-slate-300">
            Everything below is optional and goes straight to your expert before they dial. The more you share, the tighter your number.
          </p>
        </div>
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-safety-orange" />
      </div>

      {showForm && (
        <form action={formAction} className="mt-4 space-y-4 border-t border-slate-700 pt-4">
          <input type="hidden" name="lead" value={leadId} />
          <input type="hidden" name="p" value={last4} />
          <input type="hidden" name="cargo" value={cargo} />
          <input type="hidden" name="physdam" value={damage} />
          <input type="hidden" name="radius" value={radius} />
          <input type="hidden" name="insured" value={hasInsurance} />
          <input type="hidden" name="driver_exp" value={allDriversExperienced} />

          <div className="min-w-0">
            <label htmlFor="post-dot" className="block text-[0.7rem] font-bold uppercase tracking-wide text-slate-200">
              Your DOT number
            </label>
            <p className="mt-0.5 text-[0.68rem] leading-snug text-slate-400">
              Pop in your DOT# so we can pull your FMCSA file before the call.
            </p>
            <input
              id="post-dot"
              name="dot"
              inputMode="numeric"
              autoComplete="off"
              value={dot}
              onChange={(event) => setDot(event.target.value.replace(/[^\d-]/g, ''))}
              placeholder="e.g. 1234567"
              className="mt-1.5 w-full min-w-0 rounded-md border border-slate-600 bg-slate-950/60 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-safety-orange focus:outline-none"
            />
            <p className="mt-1 text-[0.66rem] text-slate-400">On the truck door, if it&apos;s handy.</p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <PillGroup
              label="Cargo coverage you need"
              options={CARGO_OPTIONS}
              value={cargo}
              onChange={setCargo}
              columns="grid-cols-2 sm:grid-cols-5"
            />
            <PillGroup
              label="Cover the trucks themselves?"
              options={DAMAGE_OPTIONS}
              value={damage}
              onChange={setDamage}
              columns="grid-cols-2 sm:grid-cols-3"
            />
            <PillGroup
              label="How far do your trucks run?"
              options={RADIUS_OPTIONS}
              value={radius}
              onChange={setRadius}
              columns="grid-cols-2"
            />
            <PillGroup
              label="Do you carry insurance today?"
              options={INSURED_OPTIONS}
              value={hasInsurance}
              onChange={setHasInsurance}
              columns="grid-cols-2"
            />
            <PillGroup
              label="Do all drivers have 2+ years of experience?"
              options={DRIVER_EXP_OPTIONS}
              value={allDriversExperienced}
              onChange={setAllDriversExperienced}
              columns="grid-cols-2 sm:grid-cols-3"
            />
          </div>

          {state && 'error' in state && <p className="text-xs text-red-400">{state.error}</p>}

          <button
            type="submit"
            disabled={pending}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-[#c24d13] px-3 py-2.5 text-sm font-bold text-white transition hover:bg-[#d95d20] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? 'Sending...' : 'Send to my expert'}
            {!pending && <Send className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => {
              setSkipped(true);
              posthog.capture('enrichment_skipped', { lead_id: leadId });
            }}
            className="w-full py-1 text-center text-xs font-medium text-slate-300 underline decoration-slate-600 underline-offset-2"
          >
            I&apos;ll answer these on the call
          </button>
        </form>
      )}

      {!showForm && (
        <button
          type="button"
          onClick={() => setShowForm(true)}
          className="mt-3 min-h-10 w-full rounded-md border border-slate-600 px-3 py-2 text-sm font-bold text-white"
        >
          Add details now
        </button>
      )}
    </section>
  );
}
