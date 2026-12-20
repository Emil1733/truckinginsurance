'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import posthog from 'posthog-js';
import { ArrowRight, Truck, CalendarClock, ChevronLeft } from 'lucide-react';
import type { FMCSAOverview } from '@/types/fmcsa';
import { attributionKeys, readLeadAttribution } from '@/lib/lead-attribution';
import { META_LEAD_EVENT } from '@/lib/meta-events';
import { submitPriceCheckLead } from '@/actions/price-check';
import { TurnstileWidget, TURNSTILE_SITE_KEY } from './TurnstileWidget';
import { BrandLockup } from '@/components/BrandMark';

type Step = 'quiz' | 'range' | 'capture';

/** One question per screen, in order: easy-and-welcoming first, scariest story last. Last answer flows straight into the range. */
const QUIZ_QUESTIONS = [
  'Where is your business based?',
  'How many trucks on your authority?',
  'What do you haul?',
  "What's your insurance story?",
] as const;

type Answers = {
  trucks: string;
  trailer: string;
  record: string;
  state: string;
  insured: string;
  renewalDate: string;
  cdlYears: string;
};

const EMPTY_ANSWERS: Answers = {
  trucks: '',
  trailer: '',
  record: '',
  state: '',
  insured: '',
  renewalDate: '',
  cdlYears: '',
};

const STATES = ['CA', 'TX', 'FL', 'AL', 'AK', 'AZ', 'AR', 'CO', 'CT', 'DE', 'GA', 'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD', 'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ', 'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC', 'SD', 'TN', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY'];

const STATE_NAMES: Record<string, string> = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California',
  CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', FL: 'Florida', GA: 'Georgia',
  HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa',
  KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland',
  MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri',
  MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey',
  NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio',
  OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina',
  SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont',
  VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
};

/** The three states the agency quotes daily sit as tap-once pills; the rest go through the search. */
const TOP_STATES = ['CA', 'TX', 'FL'] as const;
const OTHER_STATES = STATES.filter((s) => !TOP_STATES.includes(s as (typeof TOP_STATES)[number]));

/**
 * The story question is multi-select: lapse, tickets and OOS often travel
 * together, and the caller wants the whole list. Labels are what the visitor
 * taps, values are what the formula and the leads table already understand.
 * "Insured today" lives in the capture step, so the clean chip stays short.
 * "New venture" is identity, not a risk flag: it combines with everything and
 * never lifts the band or lowers the score.
 */
const STORY_FLAGS = [
  { label: 'New venture, new authority', value: 'New venture' },
  { label: 'Clean record', value: 'Clean record' },
  { label: 'Coverage lapsed', value: 'Coverage lapse' },
  { label: 'A ticket or at-fault accident', value: 'Moving violation' },
  { label: 'OOS, DUI, or suspension', value: 'Out-of-service or DUI' },
] as const;

/** Risk flags lift the band and lower the score; identity chips do neither. */
const RISK_FLAGS = ['Coverage lapse', 'Moving violation', 'Out-of-service or DUI'] as const;
const isRiskFlag = (f: string) => (RISK_FLAGS as readonly string[]).includes(f);

/** Planning estimate bands. Anchored to real new-authority premiums (TIS,
 * FreightWaves Checkpoint, First Load trucker-post medians, and the agency's
 * own $16k-19k/yr closes): 1 clean truck ~$1,300-$1,800/mo. Tops stay close to
 * the real ceiling so the range builds hope without setting up a shock call. */
const PRICE_ESTIMATE: {
  base: Record<string, [number, number]>;
  trailer: Record<string, number>;
  record: number;
} = {
  base: { '1': [1300, 1800], '2': [2200, 3200], '3+': [3300, 4800] },
  trailer: {
    'Dry van / general freight': 0,
    'Hot shot (pickup + trailer)': 0,
    'Box truck / straight truck': 0,
    'Reefer': 0.15,
    'Flatbed / step deck': 0.15,
    'Dump / end dump': 0.2,
    'Auto hauler': 0.25,
    'Heavy haul / lowboy': 0.25,
    'Hazmat / tanker': 0.4,
  },
  record: 0.25,
};

function estimateRange(answers: Answers): string {
  const [low, high] = PRICE_ESTIMATE.base[answers.trucks] ?? [1800, 3200];
  const trailerMult = PRICE_ESTIMATE.trailer[answers.trailer] ?? 0;
  // Story flags are joined with " | "; only risk flags lift the band.
  // 0 flags: clean. 1 flag: +25%. 2+ flags: +50%. Identity chips ("New
  // venture") carry no multiplier. Placeholder math, replace with real agency
  // numbers when available.
  const riskFlags = (answers.record ?? '')
    .split('|')
    .map((f) => f.trim())
    .filter(isRiskFlag);
  const recordMult =
    riskFlags.length === 0 ? 0 : riskFlags.length === 1 ? PRICE_ESTIMATE.record : PRICE_ESTIMATE.record * 2;
  const mult = 1 + trailerMult + recordMult;
  const round = (n: number) => Math.round((n * mult) / 50) * 50;
  return `$${round(low).toLocaleString()} - $${round(high).toLocaleString()} / month`;
}

/**
 * One line under the range so the number reads as built from their answers,
 * not pulled out of thin air: "Based on 1 truck, dry van / general freight,
 * CA, new authority."
 */
function rangeReason(answers: Answers): string {
  const truckLabel =
    answers.trucks === '1'
      ? '1 truck'
      : answers.trucks === '2'
        ? '2 trucks'
        : answers.trucks === '3+'
          ? '3+ trucks'
          : 'your fleet';
  const trailer = answers.trailer ? answers.trailer.toLowerCase() : 'your freight';
  const state = answers.state ? answers.state : 'your state';
  const flags = (answers.record ?? '')
    .split('|')
    .map((f) => f.trim())
    .filter(Boolean);
  const risk = flags.filter(isRiskFlag);
  const parts = [truckLabel, trailer, state];
  if (flags.includes('New venture')) parts.push('new authority');
  if (risk.length > 0) parts.push(risk.map((f) => f.toLowerCase()).join(' + '));
  return `Based on ${parts.join(', ')}.`;
}

/**
 * Quote readiness, not a safety report card. A brand-new authority has no
 * history by design, so it gets scored on what it can control, not on not
 * existing yet. History only costs points once a carrier actually has any.
 */
function computeScore(data: FMCSAOverview | null, answers: Answers) {
  if (!data) {
    return { score: null as number | null, gaps: [] as string[], segment: null as 'new' | 'established' | null };
  }
  const carrier = data.content.carrier;
  const basics = data.content.basics?.basic ?? [];

  const inspections = parseInt(carrier.inspectionsTotal || '0');
  const crashes = parseInt(carrier.crashTotal || '0');
  const hasHistory = inspections > 0 || crashes > 0 || Boolean(carrier.safetyRating);
  const segment: 'new' | 'established' = hasHistory ? 'established' : 'new';

  let score = 100;
  const gaps: string[] = [];

  if (hasHistory) {
    if (carrier.safetyRating === 'Unsatisfactory') {
      score -= 30;
      gaps.push('Unsatisfactory safety rating');
    } else if (carrier.safetyRating === 'Conditional') {
      score -= 15;
      gaps.push('Conditional safety rating');
    }

    const find = (name: string) =>
      basics.find((b) => b.basic.basicsType.basicsShortDesc.toLowerCase().includes(name.toLowerCase()));
    const checkBasic = (name: string, label: string) => {
      const found = find(name);
      const raw = found?.basic.basicsPercentile;
      const pct = raw && raw !== 'Not Public' ? parseInt(raw) : 0;
      const status = found?.basic.basicsStatus;
      if (status === 'Alert' || pct > 85) {
        score -= 20;
        gaps.push(`${label} in the alert range`);
      } else if (pct > 65) {
        score -= 5;
        gaps.push(`${label} elevated`);
      }
    };
    checkBasic('Unsafe', 'Unsafe driving');
    checkBasic('Vehicle', 'Vehicle maintenance');
    checkBasic('Hours', 'Hours-of-service');

    if (crashes >= 3) {
      score -= 22;
      gaps.push(`${crashes} crashes on record`);
    } else if (crashes === 2) {
      score -= 15;
      gaps.push('Two crashes on record');
    } else if (crashes === 1) {
      score -= 8;
      gaps.push('A crash on record');
    }

    if (carrier.allowedToOperate !== 'Y') {
      score -= 30;
      gaps.push('Not authorized to operate right now');
    }
  } else {
    // New authority: an inactive FMCSA flag is the norm before the first
    // binder, not evidence against them.
    if (carrier.allowedToOperate !== 'Y') {
      score -= 10;
      gaps.push('Authority still activating on the FMCSA file');
    }
  }

  const recordFlags = (answers.record ?? '')
    .split('|')
    .map((f) => f.trim())
    .filter(isRiskFlag);
  if (recordFlags.length > 0) {
    score -= 15;
    gaps.push(`Record: ${recordFlags.join(', ').toLowerCase()}`);
  }
  if (answers.insured === 'No') {
    score -= 5;
    gaps.push('No current insurance policy');
  }

  return { score: Math.max(1, Math.min(100, score)), gaps, segment };
}

type CallbackMode = 'fast' | 'home' | 'pick';

function getPacificMinutes() {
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

function getCallbackMode(minutes: number): CallbackMode {
  const fastStart = 5 * 60 + 30; // 5:30am
  const fastEnd = 14 * 60; // 2:00pm
  if (minutes >= fastStart && minutes < fastEnd) return 'fast';
  if (minutes >= 0 && minutes < fastStart) return 'home';
  return 'pick';
}

export default function PriceCheckFunnel() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('quiz');
  const [answers, setAnswers] = useState<Answers>(EMPTY_ANSWERS);
  const [consent, setConsent] = useState(false);
  const [driverName, setDriverName] = useState('');
  const [callbackMode, setCallbackMode] = useState<CallbackMode>('fast');
  const [callbackChoice, setCallbackChoice] = useState('ASAP (1-5 min, 5:30am-2:00pm PT)');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileReset, setTurnstileReset] = useState(1);
  const [turnstileFailed, setTurnstileFailed] = useState(false);
  const [stateQuery, setStateQuery] = useState('');
  const turnstileEnabled = TURNSTILE_SITE_KEY !== '';
  const tracked = useRef(false);

  useEffect(() => {
    const mode = getCallbackMode(getPacificMinutes());
    setCallbackMode(mode);
    if (mode === 'fast') setCallbackChoice('ASAP (1-5 min, 5:30am-2:00pm PT)');
    if (mode === 'home') setCallbackChoice('After 5:30am Pacific (or sooner if available)');
    if (mode === 'pick') setCallbackChoice('Tomorrow 5:30am-2:00pm Pacific (fastest)');
  }, []);

  const [quizIndex, setQuizIndex] = useState(0);
  const advancingRef = useRef(false);

  const [submission, submitForm, isSubmitting] = useActionState(
    async (previous: Parameters<typeof submitPriceCheckLead>[0], form: FormData) => {
      const stored = readLeadAttribution();
      const query = new URLSearchParams(window.location.search);
      form.set('landingPage', stored.landingPage || '/price-check');
      if (stored.referrer) form.set('referrer', stored.referrer.slice(0, 500));
      for (const key of attributionKeys) {
        const value = query.get(key) || stored[key];
        if (value) form.set(key, value);
      }
      try {
        return await submitPriceCheckLead(previous, form);
      } finally {
        // Tokens are single-use: every attempt ends with a fresh widget so a
        // retry never submits a redeemed token.
        setTurnstileToken('');
        setTurnstileReset((n) => n + 1);
      }
    },
    null
  );

  const saved = submission !== null && 'saved' in submission;
  const submissionError = submission && 'error' in submission ? submission.error : null;

  // The file pull moved to the thank-you step, so the score stays dormant here
  // until the FMCSA key is live again. Answers alone don't move it.
  const scoreInfo = computeScore(null, answers);

  /** Story flags are stored joined with " | " so the rest of the app sees one string. */
  const selectedRecord = answers.record
    ? answers.record.split('|').map((f) => f.trim()).filter(Boolean)
    : [];
  /** A brand-new authority has no current policy, so the capture step skips the insurance question. */
  const isNewVentureRecord = selectedRecord.includes('New venture');

  /** Hot shot and box truck runs need no CDL, a regular license counts. */
  const LICENSE_ONLY_HAULS = ['Hot shot (pickup + trailer)', 'Box truck / straight truck'] as const;
  const isLicenseOnlyHaul = LICENSE_ONLY_HAULS.includes(
    answers.trailer as (typeof LICENSE_ONLY_HAULS)[number]
  );
  /** More than one truck means more than one driver, so the experience question covers the whole seat. */
  const isFleet = answers.trucks === '2' || answers.trucks === '3+';

  useEffect(() => {
    if (!saved || tracked.current) return;
    tracked.current = true;
    try {
      posthog.capture('price_check_lead_saved', {
        page_path: '/price-check',
        score: scoreInfo.score,
        file_pulled: false,
      });
    } catch {
      console.warn('Price check analytics event could not be queued.');
    } finally {
      // The browser Pixel (when configured) listens for this and fires Lead
      // with eventID = lead id, matching the server CAPI event for dedupe.
      // Duplicate-status leads are already excluded server-side; skip Pixel too.
      if (submission.metaEligible) {
        try {
          window.dispatchEvent(
            new CustomEvent(META_LEAD_EVENT, { detail: { leadId: submission.leadId } })
          );
        } catch {
          // Pixel is optional; the server CAPI Lead is already queued.
        }
      }
      const query = new URLSearchParams();
      if (scoreInfo.score !== null) query.set('score', String(scoreInfo.score));
      if (driverName) query.set('name', driverName);
      if (callbackChoice) query.set('callback', callbackChoice);
      if (scoreInfo.segment) query.set('seg', scoreInfo.segment);
      if (answers.insured) query.set('insured', answers.insured);
      if (answers.trucks) query.set('trucks', answers.trucks);
      query.set('nv', isNewVentureRecord ? '1' : '0');
      if (answers.trailer) query.set('haul', answers.trailer);
      if (submission.leadId) query.set('lead', submission.leadId);
      if (submission.phoneLast4) query.set('p', submission.phoneLast4);
      router.replace(`/price-check/success${query.size ? `?${query.toString()}` : ''}`);
    }
  }, [saved, router, scoreInfo.score, scoreInfo.segment, driverName, callbackChoice, answers.insured, answers.trucks, answers.trailer, isNewVentureRecord, submission]);

  const track = (event: string) => {
    try {
      posthog.capture(event, { page_path: '/price-check' });
    } catch {
      console.warn('Analytics event could not be queued.');
    }
  };

  const setAnswer = (key: keyof Answers, value: string) => setAnswers((a) => ({ ...a, [key]: value }));

  /** Story flags are stored joined with " | " so the rest of the app sees one string. */
  const toggleRecord = (value: string) => {
    // Identity and risk play by different rules. "New venture" combines with
    // everything. "Clean record" contradicts risk flags, so picking it clears
    // them and picking any risk flag clears it. Lapse, ticket and OOS combine
    // freely, because in the real world they do.
    if (value === 'New venture') {
      const next = selectedRecord.includes(value)
        ? selectedRecord.filter((f) => f !== value)
        : [...selectedRecord, value];
      setAnswer('record', next.join(' | '));
      return;
    }
    if (value === 'Clean record') {
      const keepNewVenture = selectedRecord.filter((f) => f === 'New venture');
      setAnswer(
        'record',
        selectedRecord.includes(value) ? keepNewVenture.join(' | ') : [value, ...keepNewVenture].join(' | ')
      );
      return;
    }
    const withoutClean = selectedRecord.filter((f) => f !== 'Clean record');
    const next = withoutClean.includes(value)
      ? withoutClean.filter((f) => f !== value)
      : [...withoutClean, value];
    setAnswer('record', next.join(' | '));
  };

  const goToRange = () => {
    setStep('range');
    track('price_check_quiz_completed');
  };

  /**
   * One tap answers and advances. A short pause lets the chosen pill register
   * visually before the next question takes its place. The last answer goes
   * straight into the range, no extra button.
   */
  const answerAndAdvance = (key: keyof Answers, value: string) => {
    if (advancingRef.current) return;
    setAnswer(key, value);
    advancingRef.current = true;
    setTimeout(() => {
      advancingRef.current = false;
      if (quizIndex >= QUIZ_QUESTIONS.length - 1) {
        goToRange();
      } else {
        setQuizIndex((i) => Math.min(i + 1, QUIZ_QUESTIONS.length - 1));
      }
    }, 320);
  };

  const goBack = () => {
    if (advancingRef.current) return;
    setQuizIndex((i) => Math.max(0, i - 1));
  };

  const goToCapture = () => {
    setStep('capture');
    track('price_check_captured');
  };

  return (
    <div className="min-h-screen bg-industrial-900 text-white">
      {/* Minimal brand bar, no exits */}
      <header className="border-b border-industrial-800">
        <div className="mx-auto flex h-16 max-w-2xl items-center gap-3 px-4">
          <BrandLockup />
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl px-4 py-10 md:py-14">
        {/* STEP: QUIZ (three taps, then the range) */}
        {step === 'quiz' && (
          <section className="text-center">
            <p className="font-mono text-[0.65rem] font-bold uppercase tracking-[0.3em] text-safety-orange">
              Free price check. No email or DOT number needed.
            </p>
            <h1
              className={`font-display font-bold uppercase leading-[1.05] ${
                quizIndex > 0 ? 'text-2xl md:text-3xl' : 'text-4xl md:text-5xl'
              }`}
            >
              Check your truck insurance price
            </h1>
            {quizIndex === 0 && (
              <p className="mx-auto mt-4 max-w-md text-industrial-400">
                Four quick questions, your rough range in under a minute. A licensed professional gives you the exact
                number on the call.
              </p>
            )}

            <div className="mx-auto mt-10 max-w-md text-left">
              <div className="flex items-center gap-3">
                <span className="font-mono text-[0.65rem] font-bold uppercase tracking-[0.25em] text-industrial-400">
                  Question {quizIndex + 1} of {QUIZ_QUESTIONS.length}
                </span>
                <div
                  className="flex flex-1 gap-1.5"
                  role="progressbar"
                  aria-valuenow={quizIndex + 1}
                  aria-valuemin={1}
                  aria-valuemax={QUIZ_QUESTIONS.length}
                  aria-label="Quiz progress"
                >
                  {QUIZ_QUESTIONS.map((_, i) => (
                    <span
                      key={i}
                      className={`h-1 flex-1 rounded-full transition-colors ${i <= quizIndex ? 'bg-safety-orange' : 'bg-industrial-700'}`}
                    />
                  ))}
                </div>
              </div>

              <div className="mt-6">
                {quizIndex === 0 && (
                  <Question label={QUIZ_QUESTIONS[0]} hint="Your state sets your market rate.">
                    <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="state">
                      {TOP_STATES.map((code) => (
                        <button
                          key={code}
                          type="button"
                          role="radio"
                          aria-checked={answers.state === code}
                          onClick={() => {
                            setStateQuery('');
                            answerAndAdvance('state', code);
                          }}
                          className={`rounded-xl border-2 px-2 py-3 transition-colors ${
                            answers.state === code
                              ? 'border-safety-orange bg-safety-orange text-industrial-900'
                              : 'border-industrial-600 text-industrial-400 hover:border-safety-orange hover:text-white'
                          }`}
                        >
                          <span className="block text-lg font-bold leading-none">{code}</span>
                          <span className="mt-1.5 block text-[0.68rem] font-semibold leading-none opacity-80">
                            {STATE_NAMES[code]}
                          </span>
                        </button>
                      ))}
                    </div>

                    <div className="mt-5 flex items-center gap-3" aria-hidden="true">
                      <div className="h-px flex-1 bg-industrial-700" />
                      <span className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-industrial-500">
                        or any other state
                      </span>
                      <div className="h-px flex-1 bg-industrial-700" />
                    </div>

                    <input
                      type="text"
                      value={stateQuery}
                      onChange={(e) => setStateQuery(e.target.value)}
                      placeholder="Start typing: Georgia, Ohio..."
                      aria-label="Search for another state"
                      autoComplete="off"
                      spellCheck={false}
                      className="mt-5 w-full rounded-xl border-2 border-industrial-700 bg-industrial-800 px-4 py-3 text-sm font-semibold text-white placeholder-industrial-500 outline-none transition-colors focus:border-safety-orange"
                    />

                    {(() => {
                      const q = stateQuery.trim().toLowerCase();
                      const results = q
                        ? OTHER_STATES.filter(
                            (code) =>
                              STATE_NAMES[code].toLowerCase().includes(q) ||
                              code.toLowerCase().includes(q)
                          ).slice(0, 6)
                        : [];
                      return results.length > 0 ? (
                        <div className="mt-2 flex flex-col gap-2" role="listbox" aria-label="State search results">
                          {results.map((code) => (
                            <button
                              key={code}
                              type="button"
                              role="option"
                              aria-selected="false"
                              onClick={() => {
                                setStateQuery('');
                                answerAndAdvance('state', code);
                              }}
                              className="flex w-full items-center justify-between rounded-lg border border-industrial-600 px-4 py-3 text-left text-sm font-bold text-white transition-colors hover:border-safety-orange hover:bg-industrial-800"
                            >
                              <span>{STATE_NAMES[code]}</span>
                              <span className="font-mono text-[0.65rem] font-bold tracking-[0.2em] text-industrial-500">
                                {code}
                              </span>
                            </button>
                          ))}
                        </div>
                      ) : q ? (
                        <p className="mt-2 text-xs text-industrial-500">
                          No state matches “{stateQuery.trim()}”. Check the spelling or pick a nearby state.
                        </p>
                      ) : null;
                    })()}

                    <p className="mt-3 text-xs text-industrial-500">
                      We quote California, Texas, and Florida daily, and we can place most other states too.
                    </p>
                  </Question>
                )}

                {quizIndex === 1 && (
                  <Question label={QUIZ_QUESTIONS[1]} hint="Trucks set the base rate.">
                    <OptionGroup
                      name="trucks"
                      options={['1', '2', '3+']}
                      value={answers.trucks}
                      onChange={(v) => answerAndAdvance('trucks', v)}
                    />
                  </Question>
                )}

                {quizIndex === 2 && (
                  <Question label={QUIZ_QUESTIONS[2]} hint="What you haul is the biggest lever on the rate.">
                    <OptionGroup
                      name="trailer"
                      options={[
                        'Dry van / general freight',
                        'Hot shot (pickup + trailer)',
                        'Box truck / straight truck',
                        'Reefer',
                        'Flatbed / step deck',
                        'Dump / end dump',
                        'Auto hauler',
                        'Heavy haul / lowboy',
                        'Hazmat / tanker',
                      ]}
                      value={answers.trailer}
                      onChange={(v) => answerAndAdvance('trailer', v)}
                    />
                  </Question>
                )}

                {quizIndex === 3 && (
                  <Question label={QUIZ_QUESTIONS[3]} hint="If more than one fits, tap them all. Your answers stay between us.">
                    <div className="flex flex-wrap gap-2" role="group" aria-label="record">
                      {STORY_FLAGS.map(({ label, value }) => {
                        const on = selectedRecord.includes(value);
                        return (
                          <button
                            key={value}
                            type="button"
                            aria-pressed={on}
                            onClick={() => toggleRecord(value)}
                            className={`rounded-full border px-4 py-2.5 text-sm font-bold transition-colors ${
                              on
                                ? 'border-safety-orange bg-safety-orange text-industrial-900'
                                : 'border-industrial-600 text-industrial-400 hover:border-safety-orange hover:text-white'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      onClick={goToRange}
                      disabled={!answers.record}
                      className="mt-6 w-full rounded-xl bg-safety-orange px-6 py-3.5 text-sm font-bold uppercase tracking-wide text-industrial-900 transition-colors hover:bg-safety-yellow disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Show my range
                    </button>
                    {!answers.record && (
                      <p className="mt-2 text-center text-xs text-industrial-400">
                        Tap one or more chips above to see your range.
                      </p>
                    )}
                  </Question>
                )}
              </div>

              <div className="mt-6 flex items-center justify-between">
                {quizIndex > 0 ? (
                  <button
                    type="button"
                    onClick={goBack}
                    aria-label="Previous question"
                    className="flex items-center gap-1 rounded-lg border border-industrial-700 px-4 py-2.5 text-sm font-bold text-industrial-400 transition-colors hover:border-industrial-500 hover:text-white"
                  >
                    <ChevronLeft className="h-4 w-4" /> Back
                  </button>
                ) : (
                  <span />
                )}
              </div>
            </div>
          </section>
        )}

        {/* STEP: RANGE + OPTIONAL FILE PULL */}
        {step === 'range' && (
          <section className="text-center">
            <h2 className="font-display text-2xl font-bold uppercase md:text-3xl">Your rough planning range</h2>

            <div className="mx-auto mt-6 max-w-md rounded-xl border border-industrial-700 bg-industrial-800 p-6">
              <p className="font-display text-4xl font-bold text-safety-yellow">{estimateRange(answers)}</p>
              <p className="mt-2 text-xs text-industrial-400">{rangeReason(answers)}</p>
              <p className="mt-3 text-sm text-industrial-400">
                Estimate only, not a quote. Your exact number comes from a licensed professional.
              </p>
              <button
                type="button"
                onClick={() => setStep('quiz')}
                className="mt-3 text-xs text-industrial-500 underline transition-colors hover:text-white"
              >
                Change my answers
              </button>
            </div>

            <div className="mx-auto mt-8 max-w-md">
              <button
                type="button"
                onClick={goToCapture}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-safety-orange py-4 font-bold text-industrial-900 transition-colors hover:bg-safety-yellow"
              >
                CONTINUE TO THE EXACT QUOTE <ArrowRight className="h-4 w-4" />
              </button>
              <p className="mt-3 text-xs text-industrial-500">
                No file needed. Your expert pulls it before the call.
              </p>
            </div>

          </section>
        )}

        {/* STEP: CAPTURE */}
        {step === 'capture' && (
          <section>
            <h2 className="text-center font-display text-2xl font-bold uppercase md:text-3xl">
              Last step: where do we call you?
            </h2>

            <form action={submitForm} className="mx-auto mt-8 max-w-md space-y-5">
              <input type="hidden" name="trucks" value={answers.trucks} />
              <input type="hidden" name="trailer" value={answers.trailer} />
              <input type="hidden" name="record" value={answers.record} />
              <input type="hidden" name="state" value={answers.state} />
              <input type="hidden" name="insured" value="" />
              <input type="hidden" name="cdl_years" value="" />
              <input type="hidden" name="driver_exp" value="" />
              <input type="hidden" name="dot_number" value="" />
              <input type="hidden" name="company" value="" />
              {scoreInfo.score !== null && <input type="hidden" name="score" value={String(scoreInfo.score)} />}
              {scoreInfo.gaps.length > 0 && <input type="hidden" name="gaps" value={JSON.stringify(scoreInfo.gaps)} />}
              {scoreInfo.segment && <input type="hidden" name="segment" value={scoreInfo.segment} />}

              <div>
                <label htmlFor="name" className="mb-2 block text-xs font-bold uppercase text-industrial-500">Full name</label>
                <input
                  id="name"
                  name="driver_name"
                  type="text"
                  placeholder="John Doe"
                  required
                  value={driverName}
                  onChange={(e) => setDriverName(e.target.value)}
                  className="w-full rounded-lg border-2 border-industrial-700 bg-industrial-800 px-4 py-3 outline-none transition-colors focus:border-safety-orange"
                />
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label htmlFor="phone" className="mb-2 block text-xs font-bold uppercase text-industrial-500">Phone number</label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    placeholder="(555) 123-4567"
                    required
                    className="w-full rounded-lg border-2 border-industrial-700 bg-industrial-800 px-4 py-3 outline-none transition-colors focus:border-safety-orange"
                  />
                </div>
                <div>
                  <label htmlFor="email" className="mb-2 block text-xs font-bold uppercase text-industrial-500">Email (optional)</label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="you@email.com"
                    className="w-full rounded-lg border-2 border-industrial-700 bg-industrial-800 px-4 py-3 outline-none transition-colors focus:border-safety-orange"
                  />
                </div>
              </div>



              {callbackMode === 'fast' ? (
                <div className="rounded-lg border border-industrial-700 bg-industrial-800/60 p-4">
                  <p className="flex items-center gap-2 text-xs font-bold uppercase text-industrial-500">
                    <CalendarClock className="h-4 w-4" /> Call timing
                  </p>
                  <p className="mt-2 text-sm text-industrial-300">
                    We&apos;re on now. Expect a call in the next 1-5 minutes after you submit.
                  </p>
                  <input type="hidden" name="callback" value={callbackChoice} />
                </div>
              ) : callbackMode === 'home' ? (
                <div className="rounded-lg border border-industrial-700 bg-industrial-800/60 p-4">
                  <p className="flex items-center gap-2 text-xs font-bold uppercase text-industrial-500">
                    <CalendarClock className="h-4 w-4" /> Call timing
                  </p>
                  <p className="mt-2 text-sm text-industrial-300">
                    It&apos;s late in Pacific time. We&apos;ll call you after 5:30am Pacific, or sooner if we&apos;re available.
                  </p>
                  <input type="hidden" name="callback" value={callbackChoice} />
                </div>
              ) : (
                <div>
                  <label htmlFor="callback" className="mb-2 flex items-center gap-2 text-xs font-bold uppercase text-industrial-500">
                    <CalendarClock className="h-4 w-4" /> Best time for the call
                  </label>
                  <select
                    id="callback"
                    name="callback"
                    value={callbackChoice}
                    onChange={(e) => setCallbackChoice(e.target.value)}
                    className="w-full rounded-lg border-2 border-industrial-700 bg-industrial-800 px-4 py-3 outline-none transition-colors focus:border-safety-orange"
                  >
                    <option value="Tomorrow 5:30am-2:00pm Pacific (fastest)">Tomorrow 5:30am-2:00pm Pacific (fastest)</option>
                    <option value="Tonight 12:00am-5:30am Pacific">Tonight 12:00am-5:30am Pacific</option>
                  </select>
                  <p className="mt-2 text-xs text-industrial-500">
                    We&apos;re off 2:00pm-12:00am Pacific. Pick the window that fits you.
                  </p>
                </div>
              )}

              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-industrial-700 bg-industrial-800/60 p-4">
                <input
                  type="checkbox"
                  name="consent"
                  value="yes"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 h-5 w-5 accent-safety-orange"
                />
                <span className="text-sm text-industrial-400">
                  By submitting, you agree to be contacted about your commercial insurance request, including calls
                  made with an artificial or prerecorded voice, at the number provided.{' '}
                  <a href="/privacy" target="_blank" rel="noopener noreferrer" className="underline transition-colors hover:text-white">
                    Privacy Policy
                  </a>
                </span>
              </label>

              {turnstileEnabled && (
                <div className="space-y-2">
                  <TurnstileWidget
                    enabled={turnstileEnabled}
                    onToken={setTurnstileToken}
                    onFailure={() => setTurnstileFailed(true)}
                    resetSignal={turnstileReset}
                  />
                  <p className="text-center text-xs text-industrial-500">
                    One quick security check keeps the bots out of your way.
                  </p>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting || saved || !consent || turnstileFailed || (turnstileEnabled && !turnstileToken)}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-safety-orange py-4 font-bold text-industrial-900 transition-colors hover:bg-safety-yellow disabled:opacity-50"
              >
                {isSubmitting ? 'SENDING' : 'GET MY EXACT QUOTE'} <ArrowRight className="h-4 w-4" />
              </button>
              {!consent && (
                <p className="text-center text-xs text-industrial-500">
                  Tick the consent box above to continue.
                </p>
              )}

              {submissionError && <p role="alert" className="text-sm text-red-300">{submissionError}</p>}
            </form>

            <div className="mx-auto mt-8 flex max-w-md items-start gap-3 rounded-lg border border-industrial-800 p-4">
              <Truck className="mt-0.5 h-4 w-4 shrink-0 text-industrial-500" />
              <p className="text-xs text-industrial-500">
                No obligation. A licensed insurance professional reviews your file and calls with carriers that will
                actually write it.{' '}
                {isNewVentureRecord ? 'Have your MC letter nearby.' : 'Have your dec page and MC letter nearby.'}
              </p>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

function Question({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1 text-sm font-bold uppercase tracking-wide text-industrial-300">{label}</p>
      {hint && <p className="mb-3 text-xs text-industrial-500">{hint}</p>}
      {children}
    </div>
  );
}

type QuizOption = string | { label: string; value: string };

function OptionGroup({
  name,
  options,
  value,
  onChange,
}: {
  name: string;
  options: QuizOption[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={name}>
      {options.map((option) => {
        const val = typeof option === 'string' ? option : option.value;
        const label = typeof option === 'string' ? option : option.label;
        return (
          <button
            key={val}
            type="button"
            role="radio"
            aria-checked={value === val}
            onClick={() => onChange(val)}
            className={`rounded-full border px-4 py-2.5 text-sm font-bold transition-colors ${
              value === val
                ? 'border-safety-orange bg-safety-orange text-industrial-900'
                : 'border-industrial-600 text-industrial-400 hover:border-safety-orange hover:text-white'
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
