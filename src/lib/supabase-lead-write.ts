import 'server-only';

import { createClient } from '@supabase/supabase-js';

/**
 * Lead-table write client. The `leads` table RLS policy only allows inserts
 * that carry the `x-lead-write-key` header whose SHA-256 matches the value
 * baked into the policy. The raw secret lives only in server env
 * (LEAD_WRITE_SECRET), it never reaches the browser, so bots that call the
 * Supabase REST endpoint with the public anon key cannot write rows.
 */
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const leadWriteSecret = (process.env.LEAD_WRITE_SECRET ?? '').trim();

export const leadWriteClient = createClient(supabaseUrl, supabaseAnonKey, {
  global: {
    headers: leadWriteSecret ? { 'x-lead-write-key': leadWriteSecret } : {},
  },
});
