/**
 * Shared Meta conversion constants for the server Conversions API bridge and
 * the browser Pixel. Keep this module free of server-only imports: the Pixel
 * bundles it when NEXT_PUBLIC_META_PIXEL_ID is configured.
 */
export const META_EVENT_NAMES = ['Lead', 'QualifiedLead', 'PolicyBound'] as const;
export type MetaEventName = (typeof META_EVENT_NAMES)[number];

export const META_CURRENCY = 'USD';

/**
 * PLACEHOLDER EVENT VALUE, not measured revenue.
 * Anchored to the top qualified-submission payout tier ($150 per qualified
 * lead); earlier lead-value math ran $160-$220. Replace this with real close
 * data when available. Server-only env overrides per stage:
 * META_LEAD_VALUE_USD, META_QUALIFIED_VALUE_USD, META_BOUND_VALUE_USD.
 */
export const META_PLACEHOLDER_VALUE_USD = 150;

/** Funnel -> Pixel event carrying `{ leadId }` after the server saves a lead. */
export const META_LEAD_EVENT = 'tce:meta-lead';
