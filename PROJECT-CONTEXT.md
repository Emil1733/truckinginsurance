# Truck Coverage Experts — Project Context

Last updated: 2026-12-17

This document is the durable operating context for the project. It should be updated whenever implementation, SEO architecture, lead capture, or deployment behavior changes. See `AGENTS.md` for the mandatory documentation rule.

## 1. Business objective

Truck Coverage Experts is an SEO-led commercial trucking insurance acquisition site. The main goal is to get in front of truckers when they have an urgent operational or compliance need, provide useful guidance or a free tool, and capture enough information for a qualified insurance quote conversation.

The strategic acquisition loop is:

```text
Urgent trucker problem
  → useful SEO answer or free tool
  → personalized readiness result/checklist
  → permission-based follow-up
  → qualified quote opportunity
  → policy outcome and feedback into prioritization
```

The site should not be treated as a collection of generic insurance landing pages. The strongest wedge is the intersection of new authority, BMC-91X/filings, broker readiness, equipment-specific coverage, and insurance documentation.

## 2. Current technical stack

- Framework: Next.js 16 App Router, React 19, TypeScript
- Deployment: Vercel
- Repository: `Emil1733/truckinginsurance`
- Local project: `C:\Users\tevat\truckinsurancesite\web`
- Primary production host: `https://www.truckcoverageexperts.com`
- Data/lead systems: Supabase and Airtable
- Analytics/search evidence: Google Search Console, with GSC API integration in the project
- Styling/UI: Tailwind CSS and project components

## 3. Lead flow and systems

### Main lead paths

1. Equipment, state, filing, and requirements pages link to quote or readiness actions.
2. Quote and niche forms submit through the application’s server/API lead flow.
3. Leads are stored in Supabase and synchronized to Airtable.
4. The `/price-check` funnel (noindex, paid traffic) captures the DOT number, operation details, callback preference, and contact consent into the same Supabase and Airtable lead flow, with funnel answers in Airtable Notes.
5. Airtable duplicate protection checks existing contact identity before creating another record.
6. Attribution fields such as landing page, referrer, UTM values, and GCLID should be preserved.

### Airtable destination

- Base: `Truck Coverage Experts Leads`
- Base ID: `app7QyNPZbeWQMFwQ`
- Main table ID: `tblxzpqREDu6HDfOY`
- Credentials are environment variables and must never be committed.

### Supabase destination

- Active project for local development and Vercel Production, Preview, and Development: `enhqqxjdekhyfmtucsmf` (`Trucking`), `https://enhqqxjdekhyfmtucsmf.supabase.co`.
- Vercel was repointed to this project on 2026-12-17. The older `vhxoqnsjwbvbxeshkqrv` project from the original deployment is no longer written to and still holds 13 legacy leads from on or before 2026-11-05.

### Lead quality requirement

The system should record the user’s primary problem, not only their equipment type. Future readiness-tool work should distinguish at least: new authority, BMC-91X/filing, broker approval, quote request, current-policy problem, and coverage-requirement question.

## 4. Current page families

- Commercial/equipment: box truck, hot shot, car hauler/auto transport, commercial truck, and related insurance slugs. `/commercial-truck-insurance` is the national money page for the generic commercial-truck terms; its `/commercial-truck-insurance/{state}` children inherit it as the parent route.
- Requirements and authority: trucking insurance requirements, DOT/FMCSA requirements, new authority, filings, BMC-91X, MCP-65, BOC-3, and related compliance pages.
- State pages: state-specific equipment and commercial insurance routes. These require meaningful local/state differences before expansion.
- Broker and utility: broker pages, broker-check/status/lookup utilities, COI generator, safety/violation utilities, and readiness tools.
- Conversion: quote, quote success, contact, readiness report flows, and the noindex `/price-check` paid-traffic funnel with its time-aware success page. `/price-check` (noindex) and `/price-check/success` form the paid-traffic funnel with a time-aware follow-up promise.

The full route inventory is in the source tree and should be regenerated/reviewed before large architectural changes. Do not assume every indexed route is a valuable commercial SEO page.

## 5. Current SEO evidence

Latest reviewed GSC windows:

- Complete 28 days ending 2026-09-30: 41 clicks, about 7,371 impressions, CTR about 0.56%.
- Complete 90 days ending 2026-09-30: 100 clicks, about 17,707 impressions.
- Strong near-page-one opportunities include MCP-65, DMV-65/MCP, MCP 65 filing, BMC-91X, FMCSA violation codes, Form E filing, and DOT violation codes.
- Car-hauler and hot-shot pages receive impressions but generally rank too low and need stronger content, internal links, and CTR improvements.
- Newer requirements/readiness pages need separate monitoring after indexing settles.
- Broker-check pages create substantial impression noise and must be separated from commercial acquisition reporting.

Reviewed 2026-11-22 against the GSC API rather than a CSV export, full property history:

- 294 days ending 2026-11-20: 231 clicks, 37,993 impressions, average position 22–31, 0.79 clicks/day.
- The full page set is 4,489 URLs; the 1,000-row export under-counts the broker-check family by 3.7× (3,283 pages, 95 clicks, 48.6% of impressions over 92 days, 0.03 clicks per page).
- The 8 equipment/product pages produced 7 clicks in 294 days.
- `/commercial-truck-insurance/*` and `/hot-shot-insurance/*` (100 sitemap URLs) recorded zero impressions, and both parent routes return 404.
- Neither `trucking insurance` nor `commercial truck insurance` appears in any of the 1,040 query rows.
- Query-level attribution is incomplete by design: GSC names queries for 6 of 231 clicks (2.6%). Report on pages.

Technical note: the non-www host was observed redirecting with a temporary redirect in the live environment despite the intended permanent redirect configuration. Verify and fix host consolidation at the production/domain layer before broad expansion.

Resolved 2026-11-22: `https://truckcoverageexperts.com/*` returns 308 to `https://www.truckcoverageexperts.com/*`, and GSC daily impressions show the host turnover beginning 2026-10-31/11-01. No further host work is required.

## 6. SEO architecture principles

The intended hierarchy is:

```text
Carrier Readiness Center
  ├─ Start a new authority
  ├─ BMC-91X and insurance filings
  ├─ Broker approval and COI preparation
  ├─ DOT/FMCSA requirements
  ├─ Equipment-specific insurance
  └─ Quote/readiness assessment
```

Each page must have one primary intent and a clear next step. Supporting pages should link upward to the relevant hub and sideways to closely related pages. The readiness tool is a conversion layer across this architecture, not a substitute for useful content.

## 7. Implementation roadmap

### Phase 0 — Foundation and baseline (current)

- Add and maintain `AGENTS.md`.
- Maintain this project context document.
- Maintain `SEO-CONTENT-ROADMAP.md` with URL, intent, keyword, volume, status, and evidence.
- Inventory routes and classify indexed pages by commercial value.
- Establish build, lint, sitemap, GSC, lead, and deployment checks.

### Phase 1 — Measurement and technical trust

- Verify permanent www host consolidation, canonical URLs, sitemap host, and internal-link host.
- Create a route/page-family inventory with indexability and intent status.
- Separate commercial SEO reporting from broker-check and utility impressions.
- Confirm readiness-tool starts, completions, lead submissions, Airtable records, and duplicate behavior.

### Phase 2 — Carrier Readiness Center

- Create the umbrella hub and navigation for the urgent trucker problems listed above.
- Link the hub from the homepage, quote page, requirements pages, equipment hubs, and readiness tool.
- Add problem-first entry points before asking for contact details.

### Phase 3 — Readiness tool and lead intelligence

- Add primary-intent capture.
- Show a useful personalized result before optional contact capture where practical.
- Add lead type, problem, stage, score, follow-up, assignment, and outcome fields.
- Keep privacy/consent copy clear and proportionate.

### Phase 4 — Content and internal linking

- Upgrade the highest-value existing pages first: box truck, hot shot, car hauler, truck quote, requirements, and BMC-91X.
- Build only validated supporting pages from the keyword roadmap.
- Add content briefs and acceptance checks before each new page.

### Phase 5 — Distribution and feedback loop

- Create partner-ready resources for dispatchers, factoring companies, dealerships, permit services, repair shops, CDL schools, and truck finance providers.
- Measure assisted leads, not just organic clicks.
- Use qualified lead and bound-policy outcomes to prioritize future SEO work.

## 8. Definition of done for each page/change

- Intended user problem and primary keyword are documented.
- Existing route/cannibalization check completed.
- Content is materially useful and unique.
- Metadata, canonical, headings, links, and schema are appropriate.
- CTA and lead attribution are tested.
- Indexability and sitemap behavior are verified.
- Targeted lint/build/tests pass.
- Relevant roadmap/context documentation is updated.

## 9. Change log

### 2026-12-20 (Meta event match quality: added external_id, first name, last name, state)

- Events Manager reported four customer information parameters as not shared: Click ID (fbc), External ID, First Name, Last Name and State, each with a Meta-quoted potential event match quality increase (19% for fbc, 15% for external_id, 8% each for the three name/state fields). Extended `buildMetaUserData` in `src/lib/meta-capi.ts` with `name`, `state` and `externalId` inputs, and `submitPriceCheckLead` in `src/actions/price-check.ts` now passes `driver_name`, `state` and the lead UUID.
- Normalization follows Meta's customer information parameters doc: first/last name are split from `driver_name` (first token, last token; middles dropped), lowercased with punctuation stripped, then SHA-256 hashed; `state` is the 2-character ANSI code lowercased then hashed; `external_id` is the advertiser's own lead UUID, hashed, deliberately distinct from the `em`/`ph` hashes so it adds a second match key rather than repeating one.
- `fbc` needed no change: `submitPriceCheckLead` already builds it from the `_fbc` cookie or the stored `fbclid` in the format `fb.1.<creationTime>.<fbclid>` and `buildMetaUserData` already sends it. It appeared as "not shared" only because every test lead was submitted directly with no ad click, so no `fbclid` existed. Real ad traffic on Monday will populate it without further work.
- Deliberately not added: `fb_login_id` (requires a Facebook Login integration the site does not have) and `zp`/`db`/`ct` (not collected, and the project's lead and privacy principles say to capture only what the user's stated next step needs). Adding form fields purely for match quality was rejected.
- Verified locally: `tsc --noEmit` exits 0, `npm run build` exits 0 with 443 static pages, and the hashing was checked against Meta's own published SHA-256 examples for `em`, `ph` and `fn`, which all match exactly. Not verified: any change in the live Event Match Quality score, which needs real events after a deploy.
- No deploy, no git commit, no push. The working tree carries this change uncommitted.

### 2026-12-17 (Meta Conversions API live in production)

- Added server-only `META_CAPI_ACCESS_TOKEN` and a generated `CRON_SECRET` to Vercel Production (values stored in the OpenBot Vault, never in source) and deployed the working tree to Production (`dpl_B3wU7PFMz4LZSkCFySmqYYk1PYNs`).
- Verified `/api/meta/capi`: with `CRON_SECRET` the processor reports `configured: true` and leaves an empty queue untouched; without it returns 401. The daily retry cron is unlocked.
- Real browser submissions through `https://www.truckcoverageexperts.com/price-check` saved the lead and queued one Meta `Lead` outbox row with `event_id = lead UUID`, `event_source_url = https://www.truckcoverageexperts.com/price-check`, and `custom_data = { value: 150, currency: USD }`. The `after()` send delivered it immediately on attempt 1; Meta responded `events_received: 1` with no errors. The browser Pixel read `_fbp` into the lead and its captured `fbq('track', 'Lead', { value: 150, currency: 'USD' }, { eventID: <lead UUID> })` call matched the server event ID for deduplication.
- Both test alerts (`New lead: CAPI Live Test` and `New lead: CAPI Pixel Check`) were delivered via Resend to the owner. Both test leads and their outbox rows were deleted after verification; the database is back to the two baseline leads and zero `meta_conversion_events` rows.
- Not yet visible: Events Manager overview, Event Match Quality, dedupe rate, and event coverage can lag 15–30 minutes behind accepted events. No git commit or push was done.

### 2026-12-17 (Pixel swapped to the Business portfolio dataset)

- Swapped the production Pixel from the old personal-account dataset `2256396778593850` to the new Business portfolio dataset `1862345054958064`: updated `NEXT_PUBLIC_META_PIXEL_ID` in Vercel (Production, Preview, Development) and deployed `dpl_4SJoJ6kTeS3mJ43BEReFdDa1iYTc`.
- Verified live on `https://www.truckcoverageexperts.com/price-check`: `fbevents.js` loads, `fbq` is ready, and the PageView request carries `id=1862345054958064`; the production HTML no longer contains the old ID. The old pixel receives no traffic from the site now.
- Still pending: the Conversions API access token for the new dataset (`META_CAPI_ACCESS_TOKEN`) and `CRON_SECRET`. Until both are set, CAPI rows queue as pending and the daily cron reports the processor locked.

### 2026-12-17 (Meta Pixel live in production)

- Set `NEXT_PUBLIC_META_PIXEL_ID=2256396778593850` in Vercel (Production, Preview, Development) for the trucker's Meta dataset and deployed the working tree to Production (`dpl_8RXPazicPyNoDjEH6LJ4rn6TR7gG`).
- Verified live on `https://www.truckcoverageexperts.com/price-check` with a real browser: the page loads `connect.facebook.net/en_US/fbevents.js`, `fbq` 2.9.447 initializes with the dataset ID and tracks PageView, and Meta's `_fbp` cookie is set on the domain. A real funnel submission (1 truck, dry van, CA, new authority, range $1,300-$1,800) fired exactly one Pixel `Lead` with `eventID` = the lead UUID and `{value: 150, currency: USD}`, matching the CAPI queue row. The alert email `New lead: Lead Alert Test (CA, 1 truck)` was delivered to `tevatrosyan13.17@gmail.com` (Resend `last_event: delivered`).
- The test lead and its outbox row were deleted; the database is back to the two baseline leads and zero outbox rows. A stale `tce_attribution` cookie carrying the old `deploy_check` test click IDs was cleared from the test browser so it cannot leak into future leads.
- Still pending: the Conversions API access token (`META_CAPI_ACCESS_TOKEN`) and `CRON_SECRET` are not set, so CAPI sends stay queued and the daily cron logs that the processor is locked. Real CAPI delivery and Pixel events appearing in Events Manager need the token; a redeploy is required after it is added.

### 2026-12-17 (production deploy and live verification for /price-check)

- Deployed the working tree to Vercel Production project `truckinginsurance` (final deployment `dpl_8bJaNFp7XP4Ryc7MbFddrMjCFAtC`). `https://www.truckcoverageexperts.com/price-check` and `/` return HTTP 200, the apex host 308-redirects to `www`, and the live funnel renders the real Turnstile check and loads no `fbevents`/`fbq` while Meta credentials are unset. The deployment build succeeded (443 static pages); local `tsc --noEmit` and targeted eslint are clean. Nothing was committed or pushed to git.
- Added the missing production env names to Vercel (Production, Preview, Development unless noted): `LEAD_WRITE_SECRET` (existing local value, SHA-256 confirmed against the live `leads` INSERT RLS policy), `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET` from a new Cloudflare Turnstile widget named `Truck Coverage Experts price-check` (managed mode, domains `truckcoverageexperts.com` and `www.truckcoverageexperts.com`), and `TURNSTILE_HOSTNAMES` (Production only). `RESEND_API_KEY` and `LEAD_NOTIFY_EMAIL` were already present from the alert setup. `.env.local.example` now also documents `SUPABASE_SERVICE_ROLE_KEY`, `LEAD_WRITE_SECRET`, and the Turnstile names; values remain only in env stores.
- Fixed a production-only blocker found during the first live test: Vercel's `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` still pointed at the obsolete `vhxoqnsjwbvbxeshkqrv` project, whose `leads` table only had 9 columns, so the insert failed with PGRST204 on `callback_window`. Updated all three env names to the active `enhqqxjdekhyfmtucsmf` project and redeployed. The old project keeps its 13 legacy leads (latest 2026-11-05) untouched; no data migration was run.
- Verified live end to end with a real browser submission through the production domain and real Turnstile challenge: led to `/price-check/success?lead=921d3cbd-2393-4682-aae3-656bfdead1de`, saved the row in `enhqqxjdekhyfmtucsmf` with callback window, state, trucks, haul, record, UTMs, `fbclid`, and synthesized `fbc`, queued the expected pending Meta `Lead` row while Meta is unconfigured, logged `Lead alert sent: 01a28222-1e27-7f24-bb13-728983cdd6bd`, and Resend reported `last_event: delivered` for the email to `tevatrosyan13.17@gmail.com` from `Truck Coverage Experts <leads@truckcoverageexperts.com>` with subject `New lead: Deploy Check Test (CA, 1 truck)`. The test lead and its outbox row were deleted afterward; the database is back to the two baseline leads and zero outbox rows. Local dev server still answers HTTP 200.
- Not checked or still pending: real Meta CAPI sends and browser Pixel delivery need the actual Pixel/dataset ID and access token. `CRON_SECRET` is not set, so `/api/meta/capi` returns 503 and the daily Vercel Cron logs that the Meta processor is locked until Meta is configured. The repeat-alert banner and Resend failure/retry paths were not exercised live. No push or git commit was done.

- Added the brand shield badge: an angular highway-shield mark with a semi-truck front (windshield, grille slots, orange headlights, bumper, road dash) in silver on charcoal with a safety-orange edge. New `src/components/BrandMark.tsx` exports `BrandMark` (badge) and `BrandLockup` (badge plus two-line wordmark, EXPERTS in safety-orange). The shared site header, the `/price-check` funnel header, and the price-check success header all use the lockup. The favicon is now `src/app/icon.svg` (replacing the removed `icon.png`) and `apple-icon.png` was regenerated from the badge. Master vector: `brand/tce-badge-shield.svg`, PNG generation script `brand/make-icons.mjs`, and a visual preview `brand/preview.html`.

- Added `/price-check`, a noindex DOT-first conversion funnel for paid traffic: one DOT number field, live FMCSA file pull via the existing `fetchCarrierSafety` action, verification questions (problem, trucks, trailer, record, current insurance, renewal date, CDL years), a readiness score with gaps, a clearly labeled planning price range, and lead capture through a new `submitPriceCheckLead` server action that writes the same Supabase `leads` columns and syncs funnel details to Airtable Notes. Added `/price-check/success`, a time-aware thank-you page that promises a call in minutes during the team's 6am-2pm Pacific shift and the next working morning outside it. PostHog events: `price_check_started`, `price_check_pulled`, `price_check_lookup_failed`, `price_check_completed`, `price_check_lead_saved`. Both routes are excluded from the sitemap; no phone number is rendered (site remains call-free until a real number exists).

- Quote CRM sync falls back to email upsert when Airtable denies record lookup but permits writes. The fallback uses submitted quote fields, including current contact details.

- Kept production lead inserts compatible with the deployed Supabase leads schema, which has no notes column. Detailed quote notes go to Airtable while Supabase retains core request fields and source.

- Main and state quote forms now capture an optional renewal date for replacement coverage and carry the session landing page and campaign parameters into lead notes. Each quote is saved as a new Supabase request. Airtable updates the latest request notes and follow-up status for a matching email and fills in a missing phone number.
- Quote sync rechecks Airtable once after a transient server or network failure. Rate-limit responses and prolonged outages leave the Supabase copy available for recovery. There is no background replay queue. Readiness contact deduplication remains separate from quote intake.

- Replaced the certificate editor with an issuer-request guide at the existing URL. The old PDF upload endpoint returns 410 without accepting or modifying documents. Existing stored documents and credential revocation require separate production review.
- Updated Next.js and its ESLint configuration to 16.4.5, refreshed the transitive protobuf.js dependency, and restricted the post-login redirect to same-origin dashboard paths.
- Added the PostHog `quote_lead_saved` event for successful main and state-page quote saves. Duplicate state leads and direct visits to the quote confirmation page do not trigger the event.
- Replaced financial-product and government-service claims in equipment and filing structured data with descriptive page markup, and removed the filing price offer from structured data.

- Corrected quote step persistence and server validation. Lead API responses now require storage for new leads, and readiness consent is checked whether or not a phone number is supplied. Airtable sync remains secondary to Supabase and sync failures are logged for follow-up.
- Removed the hardcoded COI email credential. Configure `RESEND_API_KEY` in the deployment environment and revoke the previously exposed key if active. Master COI uploads require a verified private `coi-uploads` bucket and store an internal object path. Review any existing public objects separately.
- Restricted Uber Black directory links to implemented states, removed database-only broker slugs from the sitemap, and added redirects for legacy broker URLs with direct replacements. Added the coverage, equipment, and broker directories to the sitemap and removed generated modification dates.

- Connected readiness lead capture to the existing `/api/leads` workflow with server-side consent enforcement, Airtable duplicate protection, and attribution preserved in the existing `Source` and `Notes` fields (landing page, UTM values, GCLID, and referrer). No new Airtable columns are required for this handoff.

- Added intent-aware readiness links: `/trucking-insurance-readiness` now accepts `problem` query values and preselects the visitor's reason for arriving, creating a cleaner handoff from future authority, filing, broker, quote, policy, and requirements pages.

- Extended readiness intent attribution to infer the problem from the referring internal route when no query value is present. Existing filing, authority, broker, requirements, and equipment links now feed the appropriate readiness context without a risky batch rewrite of every page.

- Added an optional phone field to the readiness capture step and pass it through the existing lead API, improving quote follow-up quality without making phone collection mandatory.

- Added PostHog funnel events for readiness views, completed checklists, and successful lead submissions, including problem/equipment context and whether an optional phone was supplied.

- Hardened readiness submission error handling so network/API failures return an actionable retry message instead of an unhandled client error.

- Persisted UTM and GCLID attribution in session storage so the original acquisition source survives internal navigation before a readiness lead is submitted.

- Added an early middleware-level 308 redirect from the non-www host to `www.truckcoverageexperts.com`, preserving path and query parameters before authentication/page handling; this reinforces canonical host consolidation for crawlers.

- Reworked the MCP-65/DMV-65 cluster so `/filing/mcp65-california-dmv-filing` owns informational requirements intent while `/dmv65mcp` owns suspension/rescue intent; added explicit cross-links and filing-readiness routing to reduce cannibalization.

- Upgraded the trucking readiness tool's lead handoff: it now records UTM/referrer attribution and explicit contact consent, while presenting the checklist as an email-and-next-steps action.

- Removed commented-out legacy header implementations and unused header-only icon imports after the shared-header migration; each migrated route now has one active header implementation.

- Migrated dynamic `/safety-rating/[slug]` and `/violation/[slug]` detail pages to the shared `SiteHeader`, preserving their safety and violation context labels.

- Replaced remaining internal `/route` links in the homepage and footer with the canonical `/filings` directory; retained the `/route` redirect for old external links.

- Removed the stale `/broker/*` redirect to nonexistent `/broker-approval/*` routes; the implemented `/broker` directory and `/broker/[slug]` pages are now reachable at their canonical URLs.

- Batch-migrated `/carrier-readiness`, `/check-score`, `/safety-rating`, and `/broker` to the shared `SiteHeader`, preserving each tool or directory's context and quote-review path.

- Batch-migrated the remaining active sitemap pages `/about`, `/contact`, `/violations`, `/insurance/car-hauler-insurance-cost`, and `/insurance/car-hauler-insurance-requirements` to the shared `SiteHeader`; preserved each page's context and quote-review path.

- Migrated `/free-coi-generator` to the shared `SiteHeader`, preserving the free-tool context and quote-review conversion path.

- Added the shared `SiteHeader` to `/locations`, giving the state coverage directory the standard navigation, coverage-by-state context, and quote-review conversion path.

- Migrated the `/filings` state permit and filing directory to the shared `SiteHeader`, preserving its permit-directory context and quote-review conversion path.

- Migrated the `/insurance` equipment-type hub to the shared `SiteHeader`, preserving its specialized-program context and quote-review conversion path.

### 2026-10-02

- Added `AGENTS.md` with mandatory documentation, SEO quality, lead/privacy, and verification rules.
- Added this project context document.
- Defined a phased roadmap centered on Carrier Readiness, measurable lead quality, and technical trust before page-scale expansion.
- Added `ROUTE-INVENTORY.md` with route-family classifications, sitemap scope, canonical inconsistencies, and Phase 1 decisions.
- Completed a production build; documented the conflicting sitemap outputs (5,310 App Router URLs versus 419 `next-sitemap` URLs) as a Phase 1 blocker.
- Kept broker-check lookup functionality available while removing its 5,000 generated result URLs from the App Router sitemap and setting individual results to `noindex, follow`.
- Made the App Router sitemap and robots routes authoritative by removing the redundant `next-sitemap` postbuild path and stale generated public files.
- Standardized explicit absolute canonical and structured-data URLs to the `www` production host.
- Added the first Carrier Readiness Center hub at `/carrier-readiness`, linking new authority, filings, broker approval, equipment coverage, and the readiness tool.
- Fixed local Turbopack root detection so the dev server resolves this app's Tailwind dependency instead of searching the parent workspace.
- Configured the local `dev` script to use webpack because the current environment's Turbopack/PostCSS resolver continued searching the parent workspace for Tailwind despite the correct root.
- Updated the readiness tool to capture the visitor's primary problem and carry authority, cargo, and operating-radius context into the readiness lead record and Airtable Notes.
- Upgraded `/box-truck-insurance` as the first commercial priority hub with FAQ structured data, document-preparation guidance, and a prominent readiness-tool path for the box-truck insurance, coverage, cost, and quote cluster.
- Upgraded `/hot-shot` with FAQ structured data, hot-shot cost/requirements answers, and a prominent readiness-tool path for pickup-and-trailer operators.
- Upgraded the canonical auto-hauler route `/insurance/auto-hauler-car-carrier-insurance` with FAQ structured data and readiness-tool links, while preserving separate cost and requirements support pages.
- Upgraded `/trucking-insurance-requirements` with FAQ structured data and a single reusable FAQ source, strengthening the main commercial requirements hub without adding duplicate routes.
- Upgraded the dynamic BMC-91X filing route with more accurate timing language, filing-vs-policy clarification, preparation guidance, and readiness/quote paths.
- Corrected BMC-91X fee rendering so missing fixed-fee data displays as review-confirmed pricing rather than `NaN`.
- Upgraded `/new-authority-insurance` with startup FAQ schema, clearer pre-operation guidance, and a prominent readiness-tool path.
- Upgraded `/dot-insurance-requirements` with DOT/FMCSA FAQ schema, clearer insurance-versus-filing explanations, and a stronger readiness-tool path.
- Refined `/dot-insurance-lookup` copy to avoid unsupported underwriting, encryption, and guaranteed-score claims, and added a readiness-tool conversion path.
- Added the reusable `SiteHeader` component and applied the standardized shield logo, spacing, contrast, and primary CTA to the box-truck and DOT lookup routes; remaining legacy route-specific headers are queued for the next header pass.
- Migrated `/hot-shot` to the shared header while preserving its existing quote CTA destination.
- Migrated `/trucking-insurance-readiness` to `SiteHeader` while preserving the readiness tool and `/quote` CTA.
- Migrated `/trucking-insurance-requirements` to `SiteHeader` while preserving its `#review` CTA.
- Migrated `/new-authority-insurance` to `SiteHeader` while preserving its `#review` CTA and startup lead form.
- Migrated `/dot-insurance-requirements` to `SiteHeader` while preserving its `#review` CTA and lead form.
- Migrated the dynamic filing route (`/filing/[slug]`) to `SiteHeader`, preserving the filing portal status context and quote review path.
- Migrated the dynamic insurance route (`/insurance/[slug]`) to `SiteHeader`, preserving the heavy-haul division context and quote-review path.

### 2026-10-20

- Reworked `/insurance/auto-hauler-car-carrier-insurance` around the GSC opportunity cluster for `car hauler insurance`, `car hauler insurance requirements`, `car hauling insurance`, `car hauler insurance cost`, and `auto hauler insurance`.
- Replaced generic equipment language and risk-score presentation with plain-language guidance on vehicles in transit, loading/unloading, theft controls, broker requirements, open versus enclosed carriers, cost factors, and quote preparation.
- Added clearer internal paths to the car-hauler cost page, requirements page, and problem-specific readiness tool; retained the canonical route and supporting intent split.
- Strengthened contextual readiness-tool links across the car-hauler cost and requirements pages, using quote or filing intent parameters to preserve attribution and user context.

### 2026-11-04

- Added the broad-intent `/insurance/dump-trailer-insurance` guide after GSC showed `dump trailer insurance` as a high-impression query with weak ranking, while the specific belly-dump page already showed page-one visibility.
- Wrote the guide around operator intent: end dump versus bottom/belly dump work, rollover and unloading exposure, off-road and jobsite activity, cost inputs, quote preparation, and a coverage-readiness conversion path.
- Added the route to the authoritative sitemap and linked it from the equipment insurance hub; retained the existing equipment-specific pages as supporting intent pages.
- Reworked `/insurance/hazmat-tanker-insurance` for the GSC tanker and hazmat opportunity cluster, with operator-focused guidance on commodities, tanks, pollution, loading/unloading, filings, cost inputs, and quote preparation.
- Refined `/hot-shot` for hot-shot insurance requirements and quote intent, replacing generic startup framing with equipment/combination, authority, coverage, document, non-CDL, and readiness guidance.
- Strengthened internal linking from `/trucking-insurance-requirements`, `/new-authority-insurance`, and `/dot-insurance-requirements` into problem-specific readiness flows, equipment guides, and the dump/tanker pages.
- Refined `/box-truck-insurance` around box-truck insurance cost, requirements, cargo, non-CDL, 26-foot truck, and quote-preparation intent, with problem-specific readiness links.
- Added `/ifta-trucking-requirements` as a compliance resource separate from insurance, covering jurisdiction review, records, quarterly reporting, official sources, and carrier-readiness context.
- Added `/driver-qualification-file-checklist` as a compliance and lead-generation resource for FMCSA DQ-file requirements, annual reviews, owner-operators, non-CDL drivers, electronic files, and audit preparation.
- Added a browser-saved interactive DQ checklist with progress, reset, completion, and document-focused readiness CTA. It does not require contact information and emits `dq_checklist_started`, `dq_checklist_completed`, and `dq_checklist_reset` PostHog events.
- Added contextual DQ-file links from `/carrier-readiness`, `/new-authority-insurance`, and `/dot-insurance-requirements` at the point where users are preparing driver or compliance documents.

### 2026-11-22

- Rewrote `SEO-CONTENT-ROADMAP.md` against first-party measurement: GSC API over the full property history (294 days, 4,489 pages) and Google Ads point volumes pulled the same day, replacing the 2026-09-05 version's coarse bins and requirements-first allocation.
- Recorded the strategy the roadmap now commits to: own the trucking-insurance buying terms with a small number of deep pages, and use the compliance/filing layer as acquisition rather than as the destination. Reasoning: #1 for `trucking insurance` is a DR 22.1 agency state page and two sub-DR-4 sites sit in the top 8, so authority is not the barrier; page depth, internal links and the absence of a phone number are.
- Documented the measured failure of the previous allocation: `/trucking-insurance-requirements` recorded 437 impressions and 0 clicks in 294 days, requirements modifiers total 150 searches/month across 12 equipment terms, and the 8 equipment/product pages produced 7 clicks in 294 days.
- Added the missing-demand table the roadmap now works from: `commercial truck insurance` 8,100/mo with no parent page (404), `semi truck insurance` 2,400, `trucking insurance quote` 1,600 (CPC 100.93), `bobtail insurance` 1,300, `non trucking liability insurance` 1,000, `ucr registration` 12,100, plus state carrier identifiers.
- Added five work tiers with acceptance criteria (architecture, state template depth, product pages in winnability order, compliance expansion, conversion), a not-building list, and three pre-registered kill signals.
- Recorded that GSC attributes only 6 of 231 clicks to a named query, so reporting and page planning move to the page dimension.
- Updated section 5 with the 2026-11-22 GSC read and closed the non-www host note: the 308 redirect is live and GSC host turnover began 2026-10-31/11-01.
- Not changed in this entry: no routes, templates, metadata, schema or lead flow were modified. The roadmap's Tier 0-4 work is unstarted.

### 2026-11-22 (implementation)

- Created `/commercial-truck-insurance` as the national page for the generic commercial-truck insurance terms: the six coverage lines, federal versus intrastate minimums, seven rating factors, the pre-quote document list, directories into eleven equipment programs and eight states, the common decline reasons, the filing family, eight FAQs with FAQPage schema, and a quote CTA.
- Added the route to `sitemap.ts` and to §4 above. It resolves the parent 404 that the 50 `/commercial-truck-insurance/{state}` URLs were hanging from.
- Homepage title changed from `Commercial Truck Insurance & Filings` to `Truck Coverage Experts | High-Risk Trucking Insurance & Filings` so the homepage and the new page do not compete for the same head term. Homepage description, canonical and content are unchanged.
- Verified: `npx tsc --noEmit` clean and `npm run build` succeeds with `/commercial-truck-insurance` prerendered as static content. Not verified: indexing, impressions or ranking.

### 2026-11-22 (Tier 0 completion)

- Sitemap now merges `FILINGS_DATA` with the `state_filings` table in Supabase: 109 filing URLs listed instead of 10. The 87 live filing pages were indexed but never sitemapped.
- The 50 `/hot-shot-insurance/{state}` pages are `noindex, follow` and removed from the sitemap. They stay live because `next.config.ts` rewrites that path to the agentic quote API for JSON clients, so a permanent redirect would have broken that integration. `/hot-shot` is the single indexed target for the family.
- 42 `/commercial-truck-insurance/{state}` pages are `noindex, follow`; the eight states with measured demand (FL, CA, TX, IN, NY, NJ, PA, IL) stay indexed and sitemapped. No URLs deleted or redirected. The list is duplicated in the route and in `sitemap.ts` with sync comments on both.
- Added `/uber-black-insurance` as the missing parent for the 17 state guides: state-by-state regulator and liability minimum table, policy versus platform distinction, five FAQs with FAQPage schema, links to every state guide. It was a 404.
- Verified: `tsc --noEmit` clean; `npm run build` succeeds; sitemap renders 322 URLs (109 filing, 8 commercial state, 0 hot-shot state); built HTML shows `noindex, follow` on a non-listed state and a hot-shot state, and no robots meta on Florida and the new hub.

### 2026-11-22 (Tier 1, first three states)

- Found and fixed a rendering bug in the state template: `${stateData.name}` was written as JSX text, so every one of the 50 pages rendered as "Commercial Truck Insurance in **$**Alabama." The dollar sign was literal output, not a formatting artifact.
- Built `src/lib/data/state-insurance-content.ts` as the single source of truth for a state page: regulator, filing and who files it, a limits table, who the rule applies to, three state-specific operating realities, FAQs, and cited sources. Written by hand for **Florida, Indiana and Texas**, each 1,357-1,391 rendered words.
- Rewrote `/commercial-truck-insurance/[state]` to render that content when it exists and fall back to a short generic layout when it does not. Indexing is now content-driven: `STATE_CONTENT` keys are the indexed and sitemapped set, so **CA, NY, NJ, PA and IL moved to noindex** until they are written. Nothing was deleted; each returns as it is written. The family recorded zero impressions in 294 days, so no visibility is lost in the meantime.
- State-specific substance, sourced: Florida has no intrastate property-authority certificate and its weight bands sit under the federal rule; Indiana's Certificate of Public Convenience covers only household goods and passengers, so freight carriers file Form IOA-1 plus Form E; Texas requires a TxDMV number for private carriers too and issues it only after the insurer files Form E.
- Verified: `tsc --noEmit` clean, `npm run build` succeeds, sitemap now lists 317 URLs with 3 commercial state pages, FAQPage schema carries 4 questions per state, source links resolve to leg.state.fl.us, in.gov and txdmv.gov, and the three states render indexable while unwritten states render noindex.

### 2026-11-22 (Tier 1 complete)

- Wrote the five remaining demand-bearing states: California, New York, New Jersey, Pennsylvania and Illinois. All eight now render 1,325-1,407 words with 4 FAQs, a limits table, who-the-rule-reaches, three state-specific operating realities and cited sources.
- New Jersey is documented as the highest limit in the set: $1,500,000 for vehicles of 26,001 lbs or more registered or principally garaged in the state, applying to New Jersey-plated interstate trucks too, with the statute allowing primary plus umbrella to reach it.
- New York is documented as the inverse: a $100,000/$300,000 intrastate filing minimum below the federal floor, with Form E and Form H filed by a New York-authorised insurer and ACORD certificates explicitly rejected.
- Pennsylvania is documented as PUC authority rather than PennDOT, with the 17,001 lb intrastate USDOT threshold and the cancellation-without-reinstatement consequence of a lapsed filing.
- Illinois is documented as an ICC Public Carrier Certificate that federal authority does not replace, with the cargo waiver affidavit and its written-shipper-notice obligation.
- California is documented as a three-step sequence (USDOT, then CHP CA number, then DMV Motor Carrier Permit) with the MC 65 M filing and mandatory workers compensation proof.
- Sitemap now lists all 8 states (322 URLs). The remaining 42 stay noindexed on the fallback layout.
- Verified: `tsc --noEmit` clean, `npm run build` succeeds, all eight state files render 1,325-1,407 words with 4 FAQ entries, and unwritten states still render noindex.

### 2026-11-22 (Tier 2, first two product pages)

- Added `/non-trucking-liability-insurance` (1,514 words) and `/bobtail-insurance` (1,354 words), the first two Tier 2 pages and the two product SERPs in this niche where no carrier holds the top results.
- The editorial position on both is the distinction the market blurs: non-trucking liability is triggered by whose business the trip serves, bobtail by whether a trailer is attached, and many policies sold as bobtail are written on a non-trucking form. Both pages carry a scenario table showing which policy should respond per trip, and both explain the deadhead gap where neither form may answer.
- Both cite 49 CFR 376.12(j) for the lease obligation and 49 CFR Part 387 for the federal context, and both state plainly what the coverage does not do (trailer, cargo, own tractor, own injuries, primary liability).
- Added both routes to `sitemap.ts` and linked them from the coverage section of `/commercial-truck-insurance`, so the hub now routes to the two off-duty coverages instead of only describing them.
- Verified: `tsc --noEmit` clean, `npm run build` succeeds, 5 FAQs with FAQPage schema on each page, sitemap at 324 URLs with both routes listed.

### 2026-11-22 (identity: typographic wordmark)

- Replaced the generated badge mark with a typographic lockup. The site already loads Oswald (condensed display) and JetBrains Mono, so the wordmark uses those with no new font payload: a 3px safety-orange rule, "TRUCK COVERAGE" in tracked mono above, "EXPERTS" in heavy Oswald below.
- Reason for the change: generated raster marks read as app icons and carried small geometry flaws (uneven bar spacing, an interlocked T and C that broke into fragments). Type is exact at every size, needs no raster assets, and matches the industrial-noir system the rest of the site already uses.
- Favicon is now a typographic monogram: white "TC" on safety orange, rendered to `app/icon.png` (512), `app/apple-icon.png` (180). Icon payload dropped from 260 KB to 4.8 KB.
- Removed the generated marks from `public/` so nothing unused is served. The five concepts kept for reference live in `brand/source/` at the repo root, outside the deployed bundle.
- Verified: `tsc --noEmit` clean, `npm run build` clean, homepage and interior pages render the wordmark with no image requests, and the header CTA remains safety orange.

### 2026-12-13 (identity: W1 lockup + M1 favicon)

- Logo round with the user landed on the W1 typographic route: "TRUCK COVERAGE" as a quiet tracked line above white "EXPERTS." in heavy Oswald, the period in safety orange (the lane-reflector dot). `BrandLockup` in `src/components/BrandMark.tsx` now renders it, and the hand-drawn shield badge was removed from the shared header, `/price-check`, and the success page.
- Favicon switched from the charcoal shield with the drawn truck to M1, the monochrome safety-orange route shield with the truck front in negative space: same geometry, one color. `src/app/icon.svg` rewritten and `src/app/apple-icon.png` regenerated from `brand/cand-h1.svg` (sharp script in `brand/gen-apple-icon.js`).
- Round 3 candidates and previews stay in `brand/` for reference, outside the deployed bundle.
- Verified: `tsc --noEmit` clean, `npm run build` clean, live header reads "Truck Coverage / Experts." with white Oswald 700 and an orange period, no SVG inside the lockup.

### 2026-12-13 (funnel: state picker reworked)

- The 50-item state dropdown in the price-check quiz is gone. The state step now shows three tap-once pills (California, Texas, Florida) and, behind an "or any other state" divider, a typeahead that filters every other state by name or code with up to six results. No native dropdown anywhere.
- Wired through the existing answer path: picks auto-advance after the same 320ms pause, Back keeps the chosen state highlighted, and the value flows into the hidden `state` field unchanged.
- Verified end to end in the browser: CA pill advances and survives Back with selected styling, typing "ohio" shows exactly "Ohio OH", tapping it advances, and a full submit landed a row in the Trucking `leads` table with `state = OH`. Test row removed afterward.
- The quiz area no longer reserves a fixed height, so the dead space between a short question and the "No email needed" line is closed (measured ~24px from the pills rather than ~150px). Page height now follows the question; the step-to-step shift is small and brief.

### 2026-12-13 (funnel: quiz questions reworked)

- Applied the quiz-vs-call test (a question earns a quiz slot only if it moves the range band or the routing, and can be answered in seconds): rewrote and reordered the four questions. New order: state first, then trucks, then haul, then a new insurance-story closer.
- Question copy: "Where is your business based?", "How many trucks on your authority?", "What do you haul?", and "What's the insurance story right now?" Each carries a one-line reason ("Your state sets your market rate.", "Trucks set the base rate.", "What you haul is the biggest lever on the rate.", "Last 3 years. This sets your risk tier.").
- The story question relabels the old record options while saving the same underlying values, so the range formula and the `record` column stay unchanged: Clean file insured today = `Clean record`, My coverage lapsed = `Coverage lapse`, A ticket or an at-fault = `Moving violation`, OOS DUI or suspension = `Out-of-service or DUI`. `OptionGroup` now supports separate label/value pairs.
- Verified in the browser: new order and labels render, Back keeps the state choice, every hint shows on its own step, the lapse answer produced the correct ×1.4 range ($1,800 - $2,950 for 1 reefer truck), and a full submit landed `record = Coverage lapse` with state CA in the Trucking `leads` table. Test row removed afterward; Crashy Bear untouched.
- The three trust cards under the quiz (No DOT needed, ~20 seconds, exact price on call) were redundant with the hero and the range step and are gone. The disarm sentence now carries the whole promise: "No email needed. Your range appears after the last answer. Exact price comes on a short call."
- Split the disarm by position: the top eyebrow now reads "Free price check. No email or DOT number needed." (objection killers hit the first screen). The bottom quiz line was then removed entirely: both of its halves duplicated the hero copy, so the quiz now ends at the Back button row.
- The story question became multi-select: chips toggle freely (lapse and OOS often travel together), a "Show my range" button advances once at least one is picked, and selections survive Back and "Change my answers". Labels keep the machine values, joined with " | " in the `record` column (e.g., "Coverage lapse | Out-of-service or DUI"). Range math counts flags: 0 = clean, 1 = +25%, 2+ = +50%, still placeholder bands. Hero copy says "Four quick questions" instead of "Four taps" so the promise stays honest with the extra confirm tap. Verified end to end: two flags priced ×1.5 ($1,950 - $3,150 for 1 dry van truck), and the joined record landed in the Trucking `leads` table. Test row removed; Crashy Bear untouched.
- Lightened the story question's load: the clean chip is now just "Clean record" (insured-today already lives in capture), clean contradicts the flags and the chips clear each other automatically, and the hint reads "If more than one fits, tap them all. Your answers stay between us." so honesty beats effort. Exclusivity and combos verified in the browser.
- Added a "New venture, new authority" identity chip to the story question. It combines with everything (new + clean, new + lapse are both valid), never lifts the band, and never lowers the score, because being new is not a blemish. Risk flags are now an explicit list, so the estimate and score count only lapse/ticket/OOS. Verified: new + clean keeps the base $1,300 - $2,100 band, new + lapse prices exactly +25% at $1,650 - $2,650.
- Killed the mixed message on the range step: the page promised "no DOT needed" and then showed a DOT field right away. Now the primary path is just the CONTINUE button with "No file needed. Your expert pulls it before the call.", and the file pull lives below in a collapsed "Peek at your FMCSA file" accordion labeled optional. Opening it shows the DOT/company inputs, the fail-soft pull, and the score card, all unchanged. Verified in the browser: CTA renders first, DOT input hidden until the peek opens.

### 2026-12-15 (post-submit doc step on the thank-you page)

- The thank-you page now collects the call-prep paperwork, optionally, after the phone number: DOT number, a COI photo (shown only when insured today), the main driver's CDL photo, and truck VINs. Everything is skippable with one quiet line, and the call happens either way. Framed as "Give your expert a head start" so the closer calls with numbers, not questions.
- The lead row must exist before anything uploads: `submitPriceCheckLead` now generates the lead id server-side (no SELECT/RETURNING against the insert-only RLS policy) and returns it with the last 4 digits of the phone; both travel to the success page in the URL.
- New server action `src/actions/lead-docs.ts` (`submitLeadDocs`): verifies the lead via `lead_doc_verify` (id + phone last 4), uploads each valid photo (jpg/png/webp/pdf, max 8MB) to a new private `lead-docs` bucket under `<leadId>/`, then attaches everything via `lead_attach_docs` (both SECURITY DEFINER functions; no service key needed). The storage insert policy only accepts uploads into a folder that matches an existing lead id.
- Fails soft by design: an invalid or missing photo, a dead bucket, or a stale link all end in "no problem, your expert will grab it on the call", and the text fields still save. PostHog events: `price_check_docs_sent`, `price_check_docs_skipped`.
- Server action body limit raised to 25mb (two 8MB photos plus multipart overhead) via `experimental.serverActions.bodySizeLimit` in `next.config.ts`.
- Verified end to end: a full funnel submit landed the test lead with DOT 1234567, VINs, both photo paths, `docs_sent_at`, and the notes append in the Trucking `leads` table, plus both objects in `lead-docs`. Test row and objects removed afterward; the bucket, columns, functions, and upload policy stay.

### 2026-12-15 (thank-you docs step: answer-aware and compact)

- The post-submit docs card now reacts to the quiz answers instead of asking everyone the same list. A new venture skips the "Do you carry insurance today?" question entirely (capture step hides it, `insured` saves empty, the dec-page hint on both capture and success pages is replaced with the MC letter line for them).
- COI-first paperwork: insured carriers see one photo ask, "Your current insurance paper", whose helper notes the COI carries the limits, dates, and the truck VINs, so the separate VIN textarea is gone for them. Uninsured carriers keep the VIN ask, now framed "from your titles or registration". New ventures get the VIN-from-titles version by definition.
- Fleets (2+ trucks) now ask for "Every driver's CDL" as a multi-photo input (up to 3 files, joined with " | " into `cdl_path`); a one-truck operation still sends a single "Your CDL" photo.
- Two new one-tap questions on the card: cargo limit ($100k / $250k / $500k / $1M+ / Not sure) and physical damage (Yes, cover the trucks / Liability only / Not sure). Both are whitelisted in `submitLeadDocs` and appended to the lead's notes as "Cargo limit: …" and "Physical damage: …" via `lead_attach_docs` (recreated with two new optional params; appends "DOT sent after submit" when a docs DOT fills a previously empty `dot_number`).
- Scroll fatigue cut: the card is now one compact screen. The two chip questions and the DOT sit at the top, photos are tucked behind a "Photos of your paperwork" accordion, and the big orange send button plus the skip line stay in view. Copy aimed at non-technical truckers ("Fixes your own trucks after a crash", "The camera opens when you tap").
- The funnel passes `trucks` and `nv` in the success URL; the success page reads them and the dec-page hint shows only for insured carriers. PostHog `price_check_docs_sent` now carries `cargo` and `physdam`.
- Verified end to end in the browser: new venture (no insurance question, single CDL, VIN ask, chips + DOT + CDL photo landed in the DB with the notes) and insured 2-truck fleet (insurance question shown, COI shown, VIN ask hidden, multi CDL with two photos joined in `cdl_path`). Test leads and all three bucket objects removed afterward. TypeScript and production build clean.

### 2026-12-16 (UX review pass: contrast, honesty, range credibility, radius)

- Fixed the industrial color scale in `globals.css`: only four shades existed, so utilities like `text-industrial-400` and `border-industrial-600` generated no CSS at all. The scale now runs 950-200; `industrial-500` lifted from `#71717a` to `#7d8590` so the small helper copy (question hints, "No file needed", accordion labels) clears contrast on the near-black background.
- Honest timing copy: the hero now says "your rough range in under a minute" instead of "about 20 seconds", matching the real quiz + capture time.
- Compact quiz header: after question 1 the subtitle disappears and the headline shrinks, so each question sits higher on the screen instead of passing a full hero every step.
- The story question's disabled "Show my range" button now says "Tap one or more chips above to see your range." so the grey state reads as instruction, not a dead button.
- The range card now shows why the number is what it is: a one-line "Based on 1 truck, dry van / general freight, CA, new authority." built from the answers, so the estimate stops looking like a random number.
- Fixed the CDL years placeholder ("e.g. 1 or 5" instead of the truncated "e.g. 5, or l").
- Added a third one-tap question to the post-submit card: "How far do your trucks run?" (Local under 200 / Regional 200-500 / Long haul 500+ / Not sure). Whitelisted as `radius` in `submitLeadDocs` and stored as "Radius: …" in the lead notes via a new `p_radius` param on `lead_attach_docs`. PostHog `price_check_docs_sent` now carries `radius` too.
- Verified live: compact header after Q1, disabled-state hint, the reason line on the range, and a full submit landing "Cargo limit: $500k | Radius: Long haul, 500+" in the notes. Test lead removed. TypeScript and production build clean.
- Left alone on purpose: the TCPA consent wording (legal copy, needs the user's compliance sign-off before softening), callback windows (already state Pacific explicitly), and the Next.js floating dev badges (dev overlay only, never shipped to production). Ad-creative match and trust signals are the ads side, not this page.

### 2026-12-16 (performance pass: slow-connection audit + PostHog trim)

- Ran Lighthouse (mobile emulation, simulated slow 4G) against a production build on five pages: `/price-check` (2 runs), `/`, `/new-authority-insurance`, `/commercial-truck-insurance`. All scored 90-94 with FCP/LCP around 1.1s, CLS 0, no render-blocking resources, fonts self-hosted via next/font. The one shared weakness was main-thread blocking (TBT 294-399ms).
- Root cause: `posthog.init` in `src/app/providers.tsx` loaded the session recorder and surveys scripts (~130KB combined, almost entirely unused) on every page. The site only calls `posthog.capture()`, so the init now sets `disable_session_recording`, `disable_surveys`, and `advanced_disable_decide`. Verified events still reach `us.i.posthog.com/e/` after the change.
- Result: `/price-check` 94 → 100 (TBT 294 → 61ms, page weight 451 → 292KB); `/` 92 → 99 (TBT 363 → 111ms, 465 → 287KB). The funnel now paints in about a second and finishes its work in well under the 200ms blocking budget on slow 4G.
- Found and fixed an environment hazard along the way: `next dev` and `next build`/`next start` cannot share the same `.next` directory. Running both at once corrupts the chunk manifest and a production chunk returned HTTP 500, killing all interactivity (and it was also the cause of an earlier "dead" dev tab). Now only the dev server runs; perf builds happen with it stopped.
- Reports saved in `perf-reports/` (JSON): price-check before/after, home before/after, new-authority, hub.
- If the team ever wants PostHog session replay, remove the two `disable_*` options in `src/app/providers.tsx`; tracking itself is unaffected either way.

### 2026-12-16 (range step: removed the FMCSA peek)

- The range step was saying two things again: the primary path promised "No file needed. Your expert pulls it before the call." while a collapsed "Peek at your FMCSA file" accordion still offered a DOT/company pull right under the CTA. The peek is gone. Nothing is lost: the DOT ask already lives on the post-submit docs card where it can't cost a lead, and the FMCSA key is currently dead, so the peek could not deliver a file anyway.
- Removed the accordion and all of its now-dead wiring from `PriceCheckFunnel.tsx`: the `showOptionalPull`, `dotInput`, `nameInput`, `data`, `pullStatus`, and `pullMessage` states, `pullByDot`/`pullByName`, the carrier/rating derivations, and the unused icon imports (`RefreshCw`, `ChevronDown`, `AlertTriangle`). `computeScore` now always runs without file data, so the readiness score and the capture step's "Your file" box stay dormant until the FMCSA key is live again; the `dot_number` and `company` hidden fields still submit (empty) and PostHog `file_pulled` reports `false`.
- Kept the one reassurance line under the CONTINUE button: "No file needed. Your expert pulls it before the call." It earns its place by killing the DOT objection at the exact decision point.
- Verified live in the browser: full quiz to the range step shows the band plus the reassurance line with no peek and no DOT ask, and CONTINUE lands on the unchanged capture form. `tsc --noEmit` clean.

### 2026-12-16 (capture step: license-aware, fleet-wide experience)

- The "Years with a CDL?" question was wrong twice: hot shot and box truck runs need no CDL (a regular license counts), and a multi-truck operation is asking about one driver when it has several. The capture step now asks what fits the quiz answers.
- Single truck: hot shot (and box truck, the day it becomes a haul option) gets "Years with your license? (optional)" with the hint "A regular license counts for this haul."; everyone else keeps "Years with a CDL? (optional)". The number still saves to `cdl_years`; the notes now say "Driving experience: X years" for license-only hauls instead of "CDL experience".
- Fleet (2+ trucks): the years input is replaced by one-tap chips "Do all drivers have 2+ years of experience? (optional)" with Yes, all 2+ years / Some are newer / Not sure, and the hint that the expert prices for the newest driver. The answer rides in a new `driver_exp` form field, whitelisted in `submitPriceCheckLead`, and lands in the notes as "All drivers 2+ years: …"; `cdl_years` stays empty for fleets.
- The thank-you docs card matches: hot shot runs ask for "Your license" / "Every driver's license" photos instead of CDL, with a helper saying a regular license counts. The funnel now passes the haul in the success URL (`haul` query param) so the card knows which wording to use.
- Verified end to end in the browser with two real submissions: a 1-truck hot shot lead saved `cdl_years = 3` with "Driving experience: 3 years" in the notes and "Your license (optional)" on the docs card; a 2-truck dry van lead saved the chips as "All drivers 2+ years: No, some are newer" with `cdl_years` empty and "Every driver's CDL (optional)" on the docs card. Both test rows removed afterward. TypeScript and lint clean.
- Pre-existing lint notes handled in place: the success page's read-after-mount pattern (params come from `window.location`) is now annotated with an `eslint-disable` explanation instead of being restructured into a riskier render-time read, and two unescaped apostrophes in PostSubmitDocs copy were reworded.

### 2026-12-16 (box truck added to the haul chips)

- "Box truck / straight truck" is now the third chip in the haul question, sitting right after hot shot, since both run on a regular license. It was already wired into every license-aware branch (capture wording, notes, docs card photos), so those fire automatically for box truck.
- Range math: box truck carries a placeholder multiplier of +10% over the base band (dry van and hot shot sit at 0). Placeholder bands as ever, swap in the real agency number when available.
- Stress tested end to end in the browser with two real submissions. A 1-truck clean box truck: range $1,450 - $2,300 (base +10%), reason line "Based on 1 truck, box truck / straight truck, CA", license wording in capture, "Driving experience: 4 years" in the notes, and "Your license (optional)" on the docs card. A 2-truck box truck with a lapse: range $2,950 - $4,850 (base +35%: box +10%, lapse +25%), reason line includes both, the fleet experience chips replace the years input, notes carried "All drivers 2+ years: No, some are newer", and the docs card asked "Every driver's license". Both test rows removed afterward. TypeScript and lint clean.

### 2026-12-16 (estimate bands re-anchored to real market numbers)

- Checked the placeholder planning bands against current published new-authority premiums: Trucking Insurance Services' 2026 first-year ranges (tractor-trailer $1,415-$2,500/mo, hot shot $1,250-$1,835/mo, box truck $1,000-$2,085/mo), First Load's trucker-post medians (semi ~$1,700/mo, hot shot ~$1,640/mo), FreightWaves Checkpoint ($12k-$25k+/yr for a semi), and the agency's own $16k-$19k average for new ventures.
- Verdict: the low end was honest, the top end ran about 30% above the agency's own average ceiling, and box truck's +10% pointed the wrong way (market prices box trucks at or below tractor-trailers, not above). Too high a top number scares a clean trucker; too low a range sets up a shock on the call, so the fix keeps the floor anchored and trims the ceiling.
- Base bands: 1 truck $1,300-$2,100 -> $1,300-$1,800/mo; 2 trucks $2,200-$3,600 -> $2,200-$3,200; 3+ $3,300-$5,400 -> $3,300-$4,800. The 1-truck floor stays at about $15.6k/yr, just under the real new-venture average, and the ceiling now lands at $21.6k/yr instead of $25.2k.
- Haul multipliers: box truck +10% -> 0 (same band as dry van and hot shot, matching how the market prices it). Risk trailer tiers and the +25% / +50% record multipliers stay as they are; they remain deliberately modest so hard risks are not scared off before the call.
- Verified live in the browser: 1x dry van clean $1,300 - $1,800/mo; 1x box truck clean $1,300 - $1,800/mo; 1x box truck lapse $1,650 - $2,250/mo; 2x dry van clean $2,200 - $3,200/mo. TypeScript and lint clean.
- These are still planning bands, not filed rates. The next upgrade is swapping in the agency's own recent close numbers (they already have the $16k-$19k average) so the bands come from real written policies.

### 2026-12-16 (Meta conversion tracking for /price-check)

- Added Meta-only conversion tracking to the paid `/price-check` funnel. No Google Ads or `gtag` work was added; existing `gclid`/`gbraid`/`wbraid` capture still travels with leads.
- Attribution now lives in a 90-day first-party `tce_attribution` cookie (with the old sessionStorage copy as a fallback). It records first-touch `landingPage`, full `landingUrl` (including query string), `referrer`, and `landedAt`. UTM values and click IDs update on later ad clicks; click IDs stamp `clickAt`. `_fbp`/`_fbc` cookies are folded into the same record by `PostHogPageView` and after `MetaPixel` loads. `submitPriceCheckLead` reads the cookie/form, request `_fbp`/`_fbc`, IP, and user agent; saves `fbclid`, `gbraid`, `wbraid`, `fbp`, `fbc`, `utm_term`, `utm_content`, `referrer`, and `landing_url` on `leads`; and synthesizes `fbc` from `fbclid` + `clickAt` when Meta's cookie is missing.
- Live Supabase migration `supabase/migrations/20261216000000_meta_conversions.sql` applied to project `enhqqxjdekhyfmtucsmf`: additive `leads` columns (`fbclid`, `gbraid`, `wbraid`, `fbp`, `fbc`, `utm_term`, `utm_content`, `referrer`, `landing_url`, `is_test`, `outcome`, `outcome_updated_at`) plus `leads_outcome_check` (`contacted|qualified|quoted|bound|lost|junk|rejected`); and the `meta_conversion_events` outbox with `Lead|QualifiedLead|PolicyBound`, unique `(lead_id,event_name)`, statuses `pending|sending|sent|failed`, attempts, lock, response, and key-gated RLS policies using the existing lead write key.
- Outcome trigger `queue_meta_outcome_event`: when a real, non-test, non-duplicate lead changes `outcome` to `qualified`, queues `QualifiedLead`; `bound` ensures `QualifiedLead` and queues `PolicyBound`. Rows are idempotent and copy the Lead event's hashed `user_data`. `is_test` and duplicate-status leads never enter the outbox.
- Server library `src/lib/meta-capi.ts` queues a website `Lead` after Supabase confirms the save, using `event_id = leadId` and only SHA-256 hashes of normalized phone (10 digits get a leading `1`) and lowercase email, plus `fbp`, `fbc`, IP, UA, `event_source_url`, `action_source: website`, `event_time`, and `custom_data`. Duplicate-status leads are skipped. If `NEXT_PUBLIC_META_PIXEL_ID` (or `META_DATASET_ID`) and `META_CAPI_ACCESS_TOKEN` exist, the action schedules an immediate `after()` send; otherwise rows wait as `pending`. Offline stages use `action_source: phone_call`, omit `event_source_url`, use `event_id` values `<leadId>:QualifiedLead` / `<leadId>:PolicyBound`, and rely on the processor.
- Values start with a flat, clearly labeled placeholder of $150 USD for every stage (anchored to the top qualified-submission payout tier; the earlier working lead-value range was $160-$220 and is not measured revenue). Optional flat overrides are `META_LEAD_VALUE_USD`, `META_QUALIFIED_VALUE_USD`, and `META_BOUND_VALUE_USD`. Replace with real close data when it exists.
- Browser `MetaPixel` (`src/components/price-check/MetaPixel.tsx`) mounts only when `NEXT_PUBLIC_META_PIXEL_ID` is set, so unset deployments load no fbevents script and add no weight. It loads `fbevents.js`, calls `init` and `PageView`, listens for the funnel's `tce:meta-lead` event after a saved submission, and calls `fbq('track','Lead',{value,currency},{eventID:leadId})` once per lead. Duplicate-status submissions skip both the outbox and the Pixel.
- Processor route `GET|POST /api/meta/capi` is protected by `CRON_SECRET` (`Authorization: Bearer <secret>` from Vercel Cron, or `x-cron-secret`). It returns 503 when `CRON_SECRET` is missing, 401 on bad auth, supports `dryRun=1` preview without claiming or sending, clamps `limit` to 100, and sets `Cache-Control: no-store`. `vercel.json` runs it daily at 14:00 UTC. The processor builds payloads with Graph API `v27.0` by default, unlocks stale `sending` rows after 10 minutes, retries pending failures up to 5 attempts, and marks events older than 7 days `failed` instead of sending.
- Env names added to `.env.local.example`: `NEXT_PUBLIC_META_PIXEL_ID`, `META_DATASET_ID` (optional alias), `META_CAPI_ACCESS_TOKEN`, `META_TEST_EVENT_CODE`, `META_LEAD_VALUE_USD`, `META_QUALIFIED_VALUE_USD`, `META_BOUND_VALUE_USD`, `META_GRAPH_API_VERSION`, and `CRON_SECRET`. `META_GRAPH_API_BASE_URL` is a local mock-only override documented in the library comment. `NEXT_PUBLIC_META_PIXEL_ID` is inlined at build time, so set it then redeploy to turn on the Pixel; keep test event code out of production. `.gitignore` now whitelists `.env.local.example`, `vercel.json`, and `supabase/migrations/*.sql` so those files are not hidden by the broad `*.env`, `*.json`, and `*.sql` rules.
- Stress tested against the live dev server and database with no Meta credentials, then with temporary dummy env values and a local mock Graph endpoint (not real Meta): cookie capture and `fbp`/`fbc` sync, stored attribution and synthesized `fbc`, independent SHA-256 hash matches, zero raw phone/email in outbox `user_data`, duplicate skip, consent failure without a row, `is_test` skip, trigger `qualified` to `bound` staging and idempotency, unconfigured 503 and auth 401, dry-run preview for all three stages, mock payloads (`Lead` website with URL and $150, `QualifiedLead` phone_call with $200, `PolicyBound` phone_call with $500 and `test_event_code`), immediate `after()` send, 500 failure stayed pending and succeeded on retry, stale lock recovered, fifth attempt failed terminally, and an 8-day-old event failed as expired without a send. With a dummy Pixel ID the browser loaded `fbevents.js`, `fbq` fired `Lead` once with the matching lead UUID eventID and $150, and a duplicate fired zero Pixel events; after restoring env and restarting, `/price-check` has no `fbq` or fbevents script. All test leads and outbox rows were deleted, the two pre-existing leads remain, `.env.local` is restored, `tsc --noEmit` and targeted eslint are clean, and the dev server answers HTTP 200.
- Not checked yet: real Meta CAPI acceptance and real browser Pixel delivery/match quality need the actual Pixel/dataset ID, access token, and optional Test Events code. No deploy or push was done, and no production build was run while the dev server was live.

### 2026-12-17 (new-lead email alerts for /price-check)

- Added instant email alerts for every saved `/price-check` lead. After Supabase confirms the save, `submitPriceCheckLead` schedules `sendLeadAlert` from `src/lib/lead-notify.ts` via `after()`, so the success page never waits on email and a mail failure never fails or blocks the saved lead. Alerts go to `tevatrosyan13.17@gmail.com` from `Truck Coverage Experts <leads@truckcoverageexperts.com>` through Resend's HTTP API (no new package added). The subject carries the driver name, state, and truck count; the body lists phone (tap-to-call), email, company, DOT, state, trucks, haul, shopping-for, callback window, current insurance, renewal, experience, score, gaps, landing page, referrer, UTMs, fbclid/gclid, lead id, PT timestamp, and a repeat banner for duplicate-status submissions. `reply_to` is the lead's email when one was given.
- The alert retries transient Resend errors up to three times and logs the Resend message id on success (`Lead alert sent: ...`) or the error on failure. Without `RESEND_API_KEY` it returns quietly as `not_configured`. This is best effort after the save, not a durable outbox: a hard Resend failure is logged, not retried later by the daily cron.
- Env names added to `.env.local.example`: `RESEND_API_KEY`, `LEAD_NOTIFY_EMAIL` (comma-separated, defaults to `tevatrosyan13.17@gmail.com`), and `LEAD_NOTIFY_FROM` (defaults to the `leads@truckcoverageexperts.com` sender). The real values live only in `.env.local` and the Vercel project env (Production, Preview, Development); the key came from OpenBot's secure key form and is not in source control.
- Verified end to end: submitted a real test lead through the live `/price-check` form in the browser; the row saved with its UTM/click attribution, the server logged a Resend message id, and Resend reported `last_event: delivered` for the email to `tevatrosyan13.17@gmail.com` (subject `New lead: Lead Alert Test (CA, 1 truck)`). The test lead and its queued Meta event were deleted afterward, leaving the two pre-existing leads and zero outbox rows. `tsc --noEmit` and targeted eslint are clean; the dev server answers HTTP 200.
- Not checked yet: the alert code and env are not in production until the next deploy, and no push or deploy was done. The duplicate-status branch and the retry/failure branches were not exercised live; only the happy path was.

### 2026-11-22 (quote page targets its term)

- `/quote` was indexable and canonical but had no content at all, so it could not rank for anything. It now carries an H1, an intro band above the form, and roughly 850 words below it: what a quote is and is not, why the form asks about violations first, six premium drivers, realistic timings including filing clocks, the document checklist, and four FAQs with FAQPage schema.
- Metadata retargeted from `Commercial Truck Insurance Quote Review` to `Trucking Insurance Quote: Costs and Requirements`, matching the 1,600/mo term at $100.93 CPC. Open Graph copy updated to match.
- Chose to upgrade `/quote` rather than create `/trucking-insurance-quote`: the SERP is held by quote pages (`arizonatruckinginsurance.com/get-quote`, `dallastruckinginsurance.com/get-quote`), and a second URL would have competed with the site's own conversion page.
- Added `/quote` to the sitemap (325 URLs). The multi-step form, its server action, attribution handling and PostHog events are unchanged.
- Verified: `tsc --noEmit` clean, `npm run build` clean, one `<form>` still renders, one H1, 4 FAQ schema questions, canonical intact.

### 2026-11-22 (box truck page rebuilt)

- Rebuilt `/box-truck-insurance`, the national target for `box truck insurance` (1,300/mo, $77.74 CPC). The previous version was 928 words of hedged copy and rendered a mojibake em dash in the hero (`contractsâ€”not`).
- New page is 1,843 rendered words: the three coverages a box truck actually needs, the three weight classes and what each changes (USDOT at 10,001 lbs, CDL at 26,001), six premium drivers, the four uses that get mispriced (final mile, household goods, contractor private carriage, linehaul in a straight truck), five claim-time mistakes, the document checklist, and six FAQs with FAQPage schema.
- Unpriced claims replaced with sourced facts: `49 CFR 387.9` for the $750,000 floor, FMCSA for the USDOT threshold, `49 CFR 383` for the CDL line.
- Noindexed the 50 `/box-truck-insurance/{state}` pages and removed them from the sitemap. They are template swaps: across 294 days the family recorded one state with impressions (Wyoming, 295 impressions, 0 clicks) and nothing else. They stay live for existing links.
- Sitemap now 275 URLs (was 325); the national page remains listed.
- Verified: `tsc --noEmit` clean, `npm run build` clean, 6 FAQ schema questions, zero mojibake, state pages render `noindex, follow`.

### 2026-11-22 (semi truck page — Tier 2 complete)

- Added `/semi-truck-insurance` (1,807 words), the last Tier 2 page and the only one in a SERP held by carriers (Progressive, Geico, Sentry occupy 1-3). Two content pages rank at 4 and 6 and city EMDs at 13-14, so the realistic target is 5-10 rather than 1.
- Content: six coverages a tractor carries (including trailer interchange and occupational accident), the federal floor with the four other parties that set a number (broker contract, lender, lessee carrier, state), six underwriting inputs, six hard-to-place profiles, and five claim-time failures — all sourced to 49 CFR 387.9, 376.12 and 383.
- Linked from the equipment directory on `/commercial-truck-insurance` alongside box truck, and added to the sitemap (276 URLs).
- Tier 2 is now complete: non-trucking liability, bobtail, commercial hub, quote page, box truck, semi.
- Verified: `tsc --noEmit` clean, `npm run build` clean, 6 FAQ schema questions, hub renders the new link.

### 2026-11-22 (baseline + crawl path)

- Captured the before-state for all 15 pages published this session in `analytics/gsc-baseline-2026-11-22.json`, using `scripts/gsc-baseline.cjs` (GSC API, per-page 90-day totals plus URL Inspection verdicts).
- Finding: **every new URL is unknown to Google.** Twelve return `URL is unknown to Google` and three `Discovered - currently not indexed`. The submitted sitemap reports `submitted 312 / indexed 0` and was last fetched 2026-11-18, from the non-www host that 308-redirects. Indexation, not ranking, is the current constraint.
- Fixed the crawl path, which was the controllable part: the footer carried none of the new pages and only 8 of 32 routes rendered a footer at all. The footer insurance column now links the commercial hub, semi, box truck, hot shot, bobtail and non-trucking liability, and the footer is delivered on the homepage and the four new pages.
- Added `scripts/gsc-inspect.cjs` and `scripts/gsc-sitemaps.cjs` for repeatable checks. Both accept `GSC_KEY_FILE` to run against a service-account JSON; the `GSC_PRIVATE_KEY` value in `.env.local` currently fails to decode, which is why the key-file path exists.
- Verified: `tsc --noEmit` clean, `npm run build` clean, all five pages render five money-page footer links.

### 2026-11-22 (fictional phone number removed)

- Removed the only `tel:` link in the codebase. `/status/{mc}` rendered `href="tel:18005550199"` — 1-800-555-0199 is inside the reserved fictional range, and the link text read "Submit an online request for assistance", so a visitor on a phone would have dialled a number that does not exist.
- Replaced with a `/contact` link under "Prefer to write?". Removed the now-unused `PhoneCall` import.
- Confirmed no `tel:` remains anywhere in the built output, and no other fictional contact details are rendered (the remaining `example.com` strings are form input placeholders, which is standard).
- Site is now intentionally call-free until a real number exists. Every conversion path runs through `/quote` or `/contact`.
- Verified: `tsc --noEmit` clean, `npm run build` clean, zero `tel:` in the prerendered HTML.

### 2026-11-23 (sitemap host fixed in Search Console)

- Submitted `https://www.truckcoverageexperts.com/sitemap.xml` to the domain property through the Search Console API (`scripts/gsc-submit-sitemap.cjs`). Google fetched it within seconds: **276 URLs, 0 errors, 0 warnings**, last downloaded 2026-11-23T04:00:39Z.
- Deleted the stale `https://truckcoverageexperts.com/sitemap.xml` entry, which pointed at the non-www host that 308-redirects, had not been fetched since 2026-11-18, and still reported 312 submitted / 1 warning / 0 indexed. One canonical sitemap remains.
- Submission needs the read-write `webmasters` scope, which the read-only key used for reporting does not have; the script accepts `GSC_KEY_FILE` for that reason. The property gives the service account `siteFullUser`, which is sufficient.
- Also noted: `GSC_CLIENT_EMAIL` and `GSC_PRIVATE_KEY` in `.env.local` are not referenced anywhere in `src/` and the private key does not decode. They are dead configuration, so the broken key breaks nothing — but they should be removed rather than trusted.
- Not yet verified: indexation. `indexed: 0` is expected on a sitemap fetched minutes ago; the check is a URL Inspection re-run in 7-14 days.
