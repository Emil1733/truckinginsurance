# Truck Coverage Experts: Project Documentation for AI Agents

Last updated: 2026-12-18

This is a standalone map of the project for other AI agents and for a future visual dashboard app. It explains the goals, endpoints, lead stores, tracking flow, and which external systems are live or blocked.

Do not put secret values in this file or in source control. Environment variable names are documented; values belong in Vercel, Supabase, Airtable, Resend, Meta, and the OpenBot Vault.

## 1. What the project is

**Project:** Truck Coverage Experts, a Next.js website for commercial trucking insurance.

**Business goal:** attract truckers with urgent insurance, authority, filing, broker, equipment, and compliance problems; give them useful tools or a readiness result; capture permission-based contact details; turn that into a quote conversation and eventually a bound policy.

**Primary production site:** `https://www.truckcoverageexperts.com`

**Local project folder:** `C:\Users\tevat\truckinsurancesite\web`

**Repository:** `Emil1733/truckinginsurance`

**Deployment:** Vercel project `truckinginsurance`, project ID `prj_OH4mXxjvgS0chPU1M44Sbb3HjTPr`

**Main stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind CSS, Supabase, Airtable, Vercel Cron, Resend, Meta Pixel + Conversions API, PostHog, Google Search Console API.

## 2. High-level flow

```text
SEO page / paid landing page / free tool
        |
        v
Useful result or urgent-problem answer
        |
        v
Quote / readiness / price-check form
        |
        +--> Supabase `leads` table (primary durable store)
        +--> Airtable sync (follow-up and notes)
        +--> Resend alert email to owner
        +--> Meta Pixel Lead in browser
        +--> Meta Conversions API Lead from server
                 |
                 +--> Meta deduplicates using same event_id
```

## 3. Page families and important routes

These are the main website routes visible in `src/app`.

| Route family | Purpose |
|---|---|
| `/` | Home page |
| `/price-check` | Noindex paid-traffic DOT-first conversion funnel |
| `/price-check/success` | Time-aware thank-you page after funnel submission |
| `/quote`, `/quote/success` | Main quote request flow |
| `/trucking-insurance-readiness` | Readiness checklist and lead capture |
| `/carrier-readiness` | Readiness hub |
| `/commercial-truck-insurance`, `/commercial-truck-insurance/[state]` | National and state commercial truck insurance pages |
| `/box-truck-insurance`, `/box-truck-insurance/[state]` | Box truck insurance pages |
| `/hot-shot-insurance`, `/hot-shot-insurance/[state]` | Hot shot insurance pages |
| `/uber-black-insurance`, `/uber-black-insurance/[state]` | Uber Black insurance pages |
| `/amazon-relay-insurance`, `/amazon-relay-insurance/[state]`, `/amazon-relay` | Amazon relay insurance pages |
| `/broker`, `/broker/[slug]`, `/broker-check`, `/broker-check/[mc]` | Broker pages and status utilities |
| `/filing/[slug]`, `/filings`, `/dmv65mcp` | Filing and MCP/BMC-91X content |
| `/violation/[slug]`, `/violations`, `/safety-rating`, `/safety-rating/[slug]` | Safety and violation utilities |
| `/dot-insurance-lookup`, `/dot-insurance-requirements` | DOT lookup and requirements tools |
| `/free-coi-generator` | COI guide and lead path |
| `/dashboard`, `/dashboard/fleet`, `/dashboard/quotes` | User-facing dashboard areas |
| `/login`, `/auth/callback` | Authentication routes |
| `/privacy`, `/terms`, `/about`, `/contact`, `/resources` | Support and legal pages |

## 4. API endpoints

Source: `src/app/api`.

| Endpoint | Methods | What it does | Writes data? |
|---|---|---|---|
| `/api/leads` | `POST` | Main lead capture for quote, readiness, and DOT lookup forms. Validates required fields and consent for readiness. Inserts into Supabase `leads`. | Yes |
| `/api/meta/capi` | `GET`, `POST` | Protected Meta Conversions API outbox processor. Requires `CRON_SECRET` as Bearer token or `x-cron-secret`. Supports `dryRun=1` and `limit`. Vercel Cron calls it daily. | Yes, when there are queued events |
| `/api/coi-leads` | `POST` | COI lead capture. Requires `dotNumber` and `email`; inserts into Supabase `leads` with `source = free_coi_generator`. DB errors are currently bypassed and reported as success. | Yes |
| `/api/dot-lookup` | `GET` | Demo/mock DOT lookup and readiness score using fixed sample carrier data. Needs `?dot=...`. | No |
| `/api/agentic/quote` | `GET`, `POST` | GET returns a machine-readable insurance product/schema for AI agents. POST logs quote data but currently does not save it to the database. | No |
| `/api/generate-coi` | `POST` | Old PDF upload endpoint. Returns HTTP 410 and points to `/free-coi-generator`. | No |
| `/auth/callback` | `GET` | Auth callback route. | Depends on auth flow |

### `/api/meta/capi` details

- Auth: `Authorization: Bearer <CRON_SECRET>` or `x-cron-secret: <CRON_SECRET>`.
- Missing `CRON_SECRET`: returns `503`.
- Wrong or missing secret: returns `401`.
- `dryRun=1`: builds event payloads but does not claim or send rows.
- `limit`: number of outbox rows to process; default `25`; internal max `100`.
- Cron schedule in `vercel.json`: `0 14 * * *` (daily).
- Safe current behavior: authorized dry run and real run both reported `configured: true`, `pending: 0`, `sent: 0`, `failed: 0`, `expired: 0`.

## 5. Server actions

Source: `src/actions` and `src/app/actions`.

| Action | File | Purpose |
|---|---|---|
| `submitPriceCheckLead` | `src/actions/price-check.ts` | Main `/price-check` lead submission. Saves lead, queues Meta Lead event, triggers immediate CAPI send via `after()`, and sends Resend alert. |
| `submitLead` | `src/app/actions.ts` | General lead form action. |
| `saveBrokerLead` | `src/app/actions/leads.ts` | Broker lead save. |
| `submitReinstatementEmail` | `src/actions/site-leads.ts` | Reinstatement guide email lead. |
| `submitUberBlackLead` | `src/actions/site-leads.ts` | Uber Black lead path. |
| `submitLeadDocs` | `src/actions/lead-docs.ts` | Attaches submitted lead documents. |
| `fetchCarrierSafety` | `src/actions/fmcsa.ts` | Pulls carrier safety data for the price-check funnel. |
| `fetchCarrierByName` | `src/actions/fmcsa.ts` | Finds carrier by name. |
| `claimDotNumber` | `src/actions/claim-authority.ts` | DOT claim action. |
| `addVehicle`, `deleteVehicle` | `src/actions/fleet.ts` | Fleet dashboard actions. |
| `saveQuoteToWallet` | `src/actions/quote-wallet.ts` | Saves a quote to the user wallet. |

## 6. Where leads are stored

### Primary durable store: Supabase

- Active Supabase project ID: `enhqqxjdekhyfmtucsmf`
- Supabase URL: `https://enhqqxjdekhyfmtucsmf.supabase.co`
- Main table: `public.leads`
- Old Supabase project `vhxoqnsjwbvbxeshkqrv` is obsolete and no longer written to. It still has legacy leads from on or before 2026-11-05.

`public.leads` columns from the live database:

| Column | Type | Notes |
|---|---|---|
| `id` | uuid | Primary lead ID. Meta `event_id` uses this ID. |
| `driver_name` | text | Name or descriptive label. |
| `phone` | text | Phone number. |
| `email` | text | Email address. |
| `company` | text | Company name. |
| `dot_number` | text | DOT number. |
| `problem` | text | Primary user problem. |
| `trucks` | text | Truck count. |
| `haul_type` | text | Freight/haul type. |
| `record` | text | Safety or authority record context. |
| `insured` | text | Current insurance status. |
| `renewal_date` | date | Renewal date. |
| `cdl_years` | integer | Years with CDL. |
| `state` | text | State. |
| `score` | integer | Readiness score. |
| `gaps` | jsonb | Readiness gaps. |
| `callback_window` | text | Requested callback window. |
| `source` | text | Source label such as `website:/price-check`. |
| `landing_page` | text | Landing page path. |
| `utm_source` | text | UTM source. |
| `utm_medium` | text | UTM medium. |
| `utm_campaign` | text | UTM campaign. |
| `gclid` | text | Google click ID. |
| `notes` | text | Extra notes, including attribution detail. |
| `violation_code` | text | Problem/violation label. |
| `status` | text | Lead status such as `new` or `duplicate`. |
| `created_at` | timestamptz | Creation time. |
| `updated_at` | timestamptz | Last update time. |
| `coi_path` | text | Internal COI document path. |
| `cdl_path` | text | Internal CDL document path. |
| `vins` | text | VIN data. |
| `docs_sent_at` | timestamptz | Document send time. |
| `fbclid` | text | Meta click ID. |
| `gbraid` | text | Google gbraid attribution. |
| `wbraid` | text | Google wbraid attribution. |
| `fbp` | text | Meta browser ID. |
| `fbc` | text | Meta click ID string. |
| `utm_term` | text | UTM term. |
| `utm_content` | text | UTM content. |
| `referrer` | text | Referrer. |
| `landing_url` | text | Full landing URL. |
| `is_test` | boolean | Test flag; non-null. |
| `outcome` | text | Quote/policy outcome. |
| `outcome_updated_at` | timestamptz | Outcome update time. |

### Secondary lead store: Airtable

- Base: `Truck Coverage Experts Leads`
- Base ID: `app7QyNPZbeWQMFwQ`
- Main table ID: `tblxzpqREDu6HDfOY`
- Used for follow-up notes and CRM-style lead handling.
- Quote and readiness flows also sync attribution into Airtable notes.
- Credentials are environment variables and must never be committed.

## 7. Meta ad tracking store and flow

### Main browser Pixel

- Dataset/pixel ID live on the site: `1862345054958064`
- Old personal-account dataset `2256396778593850` is abandoned and no longer present in live HTML.
- Browser component: `src/components/price-check/MetaPixel.tsx`
- The component loads `https://connect.facebook.net/en_US/fbevents.js`, calls `fbq('init', pixelId)`, `fbq('track', 'PageView')`, and on `tce:meta-lead` fires:

```js
fbq('track', 'Lead', { value: 150, currency: 'USD' }, { eventID: leadId })
```

- `leadId` is the Supabase lead UUID, so browser and server events deduplicate in Meta.

### Server-side Meta Conversions API

- Core library: `src/lib/meta-capi.ts`
- Queue table: `public.meta_conversion_events`
- Queue write happens in `src/actions/price-check.ts` after a successful non-duplicate lead save.
- Immediate send happens with Next.js `after()` via `processMetaOutbox({ limit: 5 })`.
- Daily retry happens through Vercel Cron calling `/api/meta/capi`.
- Event name used for the price-check funnel: `Lead`
- Value: placeholder `$150 USD`, not measured revenue.
- `user_data` stores only hashed email/phone plus browser/IP signals: `em`, `ph`, `fbp`, `fbc`, `client_ip_address`, `client_user_agent`.
- Raw phone/email are not written to the outbox.
- `custom_data` uses `{ value: 150, currency: "USD" }`.

`public.meta_conversion_events` columns:

| Column | Type | Notes |
|---|---|---|
| `id` | uuid | Outbox row ID. |
| `lead_id` | uuid | Linked Supabase lead ID. |
| `event_name` | text | `Lead`, `QualifiedLead`, or `PolicyBound`. |
| `event_id` | text | Same as lead UUID for funnel Leads. |
| `event_time` | bigint | Unix timestamp. |
| `event_source_url` | text | Source page URL. |
| `user_data` | jsonb | Hashed contact and browser signals. |
| `custom_data` | jsonb | Value/currency. |
| `status` | text | `pending`, `sending`, `sent`, or `failed`. |
| `attempts` | integer | Send attempts; max 5. |
| `locked_at` | timestamptz | Claim lock for send processing. |
| `sent_at` | timestamptz | Successful send time. |
| `last_error` | text | Last error message. |
| `response` | jsonb | Meta response. |
| `created_at` | timestamptz | Row creation time. |
| `updated_at` | timestamptz | Last update time. |

Retry/protection rules in `src/lib/meta-capi.ts`:

- Max attempts: `5`
- Send timeout: `8000 ms`
- Stale lock recovery: `10 minutes`
- Event expiry: `7 days`
- A row is marked `sent` only if Meta response has `events_received > 0`.
- Duplicate lead status skips Meta queueing.
- Queue failure never fails the saved lead.

### Verified live Meta results

- Two real browser submissions through production were tested on 2026-12-17.
- Meta accepted both server events with `events_received: 1`.
- Browser Pixel fired matching `Lead` events with the same event IDs.
- Resend alert emails for both tests were delivered.
- Test leads and their outbox rows were deleted afterward.
- Current outbox state: empty (`total 0`, `sent 0`, `pending 0`, `failed 0`).
- Events Manager showed browser `PageView` and `Lead` activity; server details can lag and should be checked on the Lead event detail page.

## 8. Email alerts

- Library: `src/lib/lead-notify.ts`
- Provider: Resend
- Alert recipient default: `tevatrosyan13.17@gmail.com`
- Sender: `Truck Coverage Experts <leads@truckcoverageexperts.com>`
- `/price-check` alert subject example: `New lead: CAPI Pixel Check (CA, 1 truck)`
- Alert sending runs in `after()` so email problems do not block the saved lead.

## 9. Environment variables

Names only; no values.

### Supabase

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `DATABASE_URL`
- `LEAD_WRITE_SECRET`

### Turnstile

- `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
- `TURNSTILE_SECRET`
- `TURNSTILE_HOSTNAMES`

### Meta

- `NEXT_PUBLIC_META_PIXEL_ID`
- `META_DATASET_ID`
- `META_CAPI_ACCESS_TOKEN`
- `META_TEST_EVENT_CODE`
- `META_LEAD_VALUE_USD`
- `META_QUALIFIED_VALUE_USD`
- `META_BOUND_VALUE_USD`
- `META_GRAPH_API_VERSION`
- `META_GRAPH_API_BASE_URL`
- `CRON_SECRET`

### Email

- `RESEND_API_KEY`
- `LEAD_NOTIFY_EMAIL`
- `LEAD_NOTIFY_FROM`

### Other integrations

- Airtable credentials
- Google Service Account / GSC credentials
- OpenAI / Google Generative AI keys if used by content or agent tooling

## 10. Analytics and attribution

- PostHog is used for funnel events such as `price_check_started`, `price_check_pulled`, `price_check_lookup_failed`, `price_check_completed`, and `price_check_lead_saved`.
- Attribution fields preserved on leads: landing page, landing URL, referrer, UTM source/medium/campaign/term/content, GCLID, gbraid, wbraid, fbclid, fbp, fbc.
- Browser Meta cookies `_fbp` and `_fbc` are copied into the `tce_attribution` cookie shortly after page load.
- The Meta Pixel and server CAPI use the same `event_id` to avoid double counting.

## 11. External connection status

| System | Status | Notes |
|---|---|---|
| Website Meta Pixel | Live | Pixel `1862345054958064` on production `/price-check`. |
| Meta Conversions API | Live/configured | Token and `CRON_SECRET` stored securely; events accepted in live test. |
| Daily CAPI retry cron | Configured | `/api/meta/capi`, schedule `0 14 * * *`. |
| Resend alerts | Live | Test alerts delivered. |
| Supabase | Live | Active project `enhqqxjdekhyfmtucsmf`. |
| Airtable | Configured | Secondary lead/follow-up store. |
| Meta Ads MCP/app connection | Blocked | Facebook showed: “Feature Unavailable. Facebook Login is currently unavailable for this app…” This does not affect site tracking. |
| Dashboard report | Created in OpenBot | `Ad tracking dashboard`, page ID `ac6b467d-bee2-4d72-aaa1-54d9aa7cc567`. |

## 12. Useful checks for another AI agent

### Check website tracking health

1. `GET https://www.truckcoverageexperts.com/price-check` should return `200`.
2. HTML should contain `1862345054958064`.
3. HTML should not contain `2256396778593850`.
4. `GET /api/meta/capi` without secret should return `401`.
5. Authorized `GET /api/meta/capi?dryRun=1` should return `configured: true`.
6. Supabase `meta_conversion_events` should not have stuck `pending` rows.

### Check lead counts

Use Supabase project `enhqqxjdekhyfmtucsmf`:

```sql
select count(*) from public.leads;
select status, count(*) from public.leads group by status;
select status, count(*) from public.meta_conversion_events group by status;
```

At the time this file was written: `2` total leads (`1 new`, `1 duplicate`) and `0` CAPI outbox rows.

### Safe visual dashboard data model

For a dashboard app, use:

- `leads.created_at` for lead trend.
- `leads.status` for new vs duplicate.
- `leads.utm_source`, `landing_page`, `referrer` for source breakdown.
- `leads.state`, `trucks`, `haul_type`, `problem` for lead context.
- `meta_conversion_events.status` for send health.
- `meta_conversion_events.response` for Meta acceptance proof.
- Do not display raw phone/email by default.

## 13. Known gaps

- The `/api/agentic/quote` POST endpoint currently logs quote data but does not persist it.
- `/api/coi-leads` currently reports success even when the Supabase insert fails.
- `/api/dot-lookup` is mock data, not a live FMCSA integration.
- The Meta Ads MCP/app connection is blocked by Facebook login availability.
- High-volume load, forced Meta failures, and a real failed-row cron retry have not been exercised live.
- Meta Events Manager metrics can lag 15–30 minutes and may need checking on the Lead event detail page.

## 14. Documentation rules reminder

Project rule from `AGENTS.md`: when code, pages, SEO, lead flow, analytics, integrations, environment config, or deployment behavior changes, update `PROJECT-CONTEXT.md` and the relevant roadmap/document in the same change. No git push unless the user explicitly asks.
