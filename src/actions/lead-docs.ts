'use server';

import { supabase } from '@/lib/supabase';

export type LeadDocsState =
  | { error: string }
  | { saved: true; message: string }
  | null;

const ALLOWED_TYPES = new Map<string, string>([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
  ['application/pdf', 'pdf'],
]);

const MAX_FILE_BYTES = 8 * 1024 * 1024;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const SOFT_MISMATCH =
  "We couldn't match your request. No problem, your expert will collect these on the call.";

/** Chip answers are whitelisted: only what the page offers can land in the notes. */
const CARGO_ALLOWED = ['$100k', '$250k', '$500k', '$1M+', 'Not sure'] as const;
const DAMAGE_ALLOWED = ['Yes, cover the trucks', 'Liability only', 'Not sure'] as const;
const RADIUS_ALLOWED = ['Local (under 200 mi)', 'Regional (200–500 mi)', 'Long haul (500+ mi)', 'Not sure'] as const;
const INSURED_ALLOWED = ['Yes', 'No'] as const;
const DRIVER_EXP_ALLOWED = ['Yes, all 2+ years', 'Some are newer', 'Not sure'] as const;

const MAX_CDL_PHOTOS = 3;

function asFile(value: FormDataEntryValue | null): File | null {
  if (!value || typeof value === 'string') return null;
  if (typeof (value as File).size !== 'number' || (value as File).size === 0) return null;
  return value as File;
}

/**
 * Optional post-submit doc step. The caller must hold the lead's own success
 * link (id + last 4 of the phone), and every failure lands as a gentle
 * message instead of an error: the lead is already saved and the call still
 * happens. Files land in a private bucket, one folder per lead, and the RLS
 * policy only accepts uploads into a folder that matches an existing lead.
 */
export async function submitLeadDocs(
  _previous: LeadDocsState,
  formData: FormData
): Promise<LeadDocsState> {
  const leadId = String(formData.get('lead') ?? '').trim();
  const last4 = String(formData.get('p') ?? '').trim().replace(/\D/g, '');
  const dot = String(formData.get('dot') ?? '').trim().replace(/\D/g, '').slice(0, 8);
  const vins = String(formData.get('vins') ?? '')
    .split(/[\r\n,]+/)
    .map((v) => v.trim())
    .filter(Boolean)
    .slice(0, 12)
    .join('\n')
    .slice(0, 600);
  const cargoRaw = String(formData.get('cargo') ?? '').trim();
  const physdamRaw = String(formData.get('physdam') ?? '').trim();
  const radiusRaw = String(formData.get('radius') ?? '').trim();
  const cargo = (CARGO_ALLOWED as readonly string[]).includes(cargoRaw) ? cargoRaw : '';
  const physdam = (DAMAGE_ALLOWED as readonly string[]).includes(physdamRaw) ? physdamRaw : '';
  const radius = (RADIUS_ALLOWED as readonly string[]).includes(radiusRaw) ? radiusRaw : '';
  const insuredRaw = String(formData.get('insured') ?? '').trim();
  const insured = (INSURED_ALLOWED as readonly string[]).includes(insuredRaw) ? insuredRaw : '';
  const renewalRaw = String(formData.get('renewal_date') ?? '').trim();
  const renewalDate = /^\d{4}-\d{2}-\d{2}$/.test(renewalRaw) ? renewalRaw : '';
  const driverExpRaw = String(formData.get('driver_exp') ?? '').trim();
  const driverExp = (DRIVER_EXP_ALLOWED as readonly string[]).includes(driverExpRaw) ? driverExpRaw : '';
  const cdlRaw = String(formData.get('cdl_years') ?? '').trim();
  const cdlYears = cdlRaw !== '' && Number.isSafeInteger(Number(cdlRaw)) && Number(cdlRaw) >= 0 ? Number(cdlRaw) : null;

  if (!UUID_RE.test(leadId) || last4.length !== 4) {
    return { error: SOFT_MISMATCH };
  }

  // Verify before anything is uploaded: only the holder of this lead's link
  // gets to attach documents to it.
  try {
    const { data: verified, error: verifyError } = await supabase.rpc('lead_doc_verify', {
      p_id: leadId,
      p_last4: last4,
    });
    if (verifyError || verified !== true) {
      return { error: SOFT_MISMATCH };
    }
  } catch {
    return { error: SOFT_MISMATCH };
  }

  const coi = asFile(formData.get('coi'));
  // Fleets send one CDL per driver; every photo rides the same field.
  const cdlFiles = formData
    .getAll('cdl')
    .map(asFile)
    .filter((f): f is File => f !== null)
    .slice(0, MAX_CDL_PHOTOS);

  if (!dot && !vins && !cargo && !physdam && !radius && !insured && !renewalDate && !driverExp && cdlYears === null && !coi && cdlFiles.length === 0) {
    return { error: 'Nothing to send yet. Add something above, or skip straight to the call.' };
  }

  let coiPath: string | null = null;
  let cdlPath: string | null = null;
  const skipped: string[] = [];

  const uploadOne = async (file: File, kind: 'coi' | 'cdl'): Promise<string | null> => {
    const label =
      kind === 'coi' ? 'the insurance photo' : cdlFiles.length > 1 ? 'some CDL photos' : "the driver's license photo";
    const ext = ALLOWED_TYPES.get(file.type);
    if (!ext || file.size > MAX_FILE_BYTES) {
      skipped.push(label);
      return null;
    }
    try {
      const path = `${leadId}/${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from('lead-docs')
        .upload(path, file, { contentType: file.type, upsert: false });
      if (upErr) {
        console.error('Lead doc upload error:', upErr);
        skipped.push(label);
        return null;
      }
      return path;
    } catch (err) {
      console.error('Lead doc upload failed:', err);
      skipped.push(label);
      return null;
    }
  };

  if (coi) coiPath = await uploadOne(coi, 'coi');
  const cdlPaths: string[] = [];
  for (const file of cdlFiles) {
    const path = await uploadOne(file, 'cdl');
    if (path) cdlPaths.push(path);
  }
  if (cdlPaths.length > 0) cdlPath = cdlPaths.join(' | ');

  try {
    const { data: attached, error: attachError } = await supabase.rpc('lead_attach_docs', {
      p_id: leadId,
      p_last4: last4,
      p_dot: dot || null,
      p_vins: vins || null,
      p_coi_path: coiPath,
      p_cdl_path: cdlPath,
      p_cargo: cargo || null,
      p_physdam: physdam || null,
      p_radius: radius || null,
    });
    if (attachError || attached !== true) {
      return { error: "We couldn't save those details. No problem, your expert will collect them on the call." };
    }
  } catch {
    return { error: "We couldn't save those details. No problem, your expert will collect them on the call." };
  }

  // Save the moved "insured / driver experience" answers (post-submit) without blocking the main docs save.
  if (insured || renewalDate || driverExp || cdlYears !== null) {
    try {
      const { error: extraError } = await supabase.rpc('lead_attach_extra', {
        p_id: leadId,
        p_last4: last4,
        p_insured: insured || null,
        p_renewal_date: renewalDate || null,
        p_driver_exp: driverExp || null,
        p_cdl_years: cdlYears,
      });
      if (extraError) console.error('Lead extra attach error:', extraError);
    } catch (err) {
      console.error('Lead extra attach failed:', err);
    }
  }

  const skippedNote =
    skipped.length > 0
      ? `${skipped.join(' and ')} didn't upload, no problem, your expert will grab it on the call.`
      : '';

  return {
    saved: true,
    message: skippedNote ? `Got your info. ${skippedNote}` : 'Got it. Your expert has everything now.',
  };
}
