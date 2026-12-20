'use server';

import { leadWriteClient } from '@/lib/supabase-lead-write';

const slice = (v: string, n: number) => v.trim().slice(0, n);

/**
 * Small site lead forms that used to insert into `leads` straight from the
 * browser (exposing the anon key) now go through these server actions, so
 * the writes carry the guarded header and never touch RLS anon insert.
 */

export async function submitReinstatementEmail(formData: FormData): Promise<{ ok: boolean; error?: string }> {
  const email = slice(String(formData.get('email') ?? ''), 200);
  if (!email) return { ok: false, error: 'Email is required.' };
  const { error } = await leadWriteClient.from('leads').insert({ email, source: 'reinstatement_guide' });
  if (error) {
    console.error('Reinstatement email save error:', error);
    return { ok: false, error: 'Could not save.' };
  }
  return { ok: true };
}

export async function submitUberBlackLead(input: {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  vehicleYear: string;
  vehicleMake: string;
  state: string;
  source: string;
}): Promise<{ ok: boolean; error?: string }> {
  const driver_name = slice(`${input.firstName} ${input.lastName}`, 200);
  const phone = slice(input.phone, 40);
  const email = slice(input.email, 200);
  const state = slice(input.state, 2).toUpperCase();
  const source = slice(input.source, 120);
  if (!driver_name || !phone || !email) return { ok: false, error: 'Missing contact details.' };

  const vehicle = slice(`${input.vehicleYear} ${input.vehicleMake}`, 150);
  const { error } = await leadWriteClient.from('leads').insert({
    driver_name,
    phone,
    email,
    state: state || null,
    violation_code: 'Uber Black',
    source,
    status: 'new',
    notes: vehicle ? `Vehicle: ${vehicle}` : null,
  });
  if (error) {
    console.error('Uber Black lead save error:', error);
    return { ok: false, error: 'Could not save.' };
  }
  return { ok: true };
}
