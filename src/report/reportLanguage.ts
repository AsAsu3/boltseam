/**
 * Plain-language dictionary — the ONLY module that maps internal codes to
 * reader-facing words.
 *
 * Rules (Req 3.3, 3.4, 6.1):
 * - Every verdict, reason code, and note code has exactly one entry here.
 * - Components and the stitcher import from this module; they never hard-code
 *   verdict or reason strings.
 * - Internal codes may appear only in machine-readable export metadata.
 *
 * The evidence-format lint hook (.kiro/hooks/evidence-format-lint.json) checks
 * new codes against this file, so all additions land here first.
 */

import type { Verdict, ReasonCode, NoteCode } from "../organs/contract/types.ts";

// ── Verdict words ──────────────────────────────────────────────────────────

const VERDICT_WORDS: Record<Verdict, string> = {
  supported: "Supported",
  contradicted: "Contradicted",
  partially_supported: "Partially supported",
  unverifiable: "Unverifiable",
  source_error: "Source error",
};

export function verdictToText(verdict: Verdict): string {
  return VERDICT_WORDS[verdict];
}

/** Short description suitable for a row summary line. */
const VERDICT_DESCRIPTIONS: Record<Verdict, string> = {
  supported: "The source data matches the claim within the stated tolerance.",
  contradicted:
    "The source data differs from the claim beyond the stated tolerance.",
  partially_supported:
    "Part of the claim checks out, but the full assertion cannot be confirmed.",
  unverifiable:
    "No public data could settle this sub-claim.",
  source_error:
    "The data source failed or timed out during this audit.",
};

export function verdictDescription(verdict: Verdict): string {
  return VERDICT_DESCRIPTIONS[verdict];
}

// ── Reason code words ──────────────────────────────────────────────────────

const REASON_WORDS: Partial<Record<NonNullable<ReasonCode>, string>> = {
  no_organ: "No verifier is available for this type of claim.",
  unknown_symbol: "The asset symbol in the claim is not recognised.",
  unknown_date: "The date in the claim could not be resolved to a calendar date.",
  ambiguous_date:
    "The date expression in the claim matches more than one calendar date.",
  missing_operands: "The arithmetic in the claim is incomplete — operands are missing.",
  rate_limited:
    "The data source temporarily refused the request (rate limit reached).",
  timeout: "The data source did not respond in time.",
  http_error: "The data source returned an unexpected error response.",
  parse_error: "The data source returned a response that could not be read.",
  future_date: "The claimed date is in the future; historical data is not yet available.",
  pre_listing_date:
    "The claimed date is before the asset was first listed on the exchange.",
  no_country: "No country could be identified from the claim.",
  // Repo
  repo_not_found: "The GitHub repository named in the claim was not found.",
  no_star_history:
    "GitHub does not expose historical star counts — the star-growth claim cannot be verified.",
  missing_repo_ref:
    "The claim does not contain enough information to identify a specific repository.",
  ambiguous_repo_ref:
    "The claim could refer to more than one repository.",
  no_language_data:
    "The repository has no primary language listed on GitHub.",
  // Sky
  place_not_found:
    "The place name in the claim could not be located by the geocoding service.",
  ambiguous_place:
    "The place name matches multiple locations; the claim cannot be settled without more specificity.",
  hourly_not_available:
    "Only daily weather aggregates are available; hour-level precision cannot be confirmed.",
  data_not_yet_available:
    "Weather data for the requested date is not yet in the archive.",
  date_out_of_range:
    "The requested date is outside the range covered by the weather archive.",
  // Statistics
  missing_year: "No year was found in the claim; a specific year is required.",
  missing_country:
    "No country could be identified from the claim, or the named country is not in the reference table.",
  ambiguous_country:
    "The country name in the claim could refer to more than one country.",
  unknown_indicator:
    "The statistical indicator in the claim is not in the supported indicator list.",
  no_value_for_year:
    "The World Bank database has no value for the requested country and year.",
};

export function reasonCodeToText(code: ReasonCode): string {
  if (code === null) return "";
  return REASON_WORDS[code] ?? `Reason: ${code}`;
}

// ── Note code words ────────────────────────────────────────────────────────

const NOTE_WORDS: Record<NoteCode, string> = {
  source_disagreement:
    "Two data sources gave different values for this claim; the organ used the primary source.",
  quantity_mismatch:
    "The claimed quantity does not match the quantity that the data source actually measures. " +
    "The post may be conflating two different values.",
  weekend_only_arithmetic:
    "The duration calculation covers only weekend days. Business-day counts may differ.",
  ambiguous_anchor:
    "The reference date for this calculation is ambiguous; the organ used the most likely interpretation.",
};

export function noteCodeToText(code: NoteCode): string {
  return NOTE_WORDS[code] ?? `Note: ${code}`;
}

// ── Organ display names ────────────────────────────────────────────────────

const ORGAN_NAMES: Record<string, string> = {
  market: "Market Organ (Kraken)",
  fx: "FX Organ (Frankfurter)",
  calendar: "Calendar Organ (Nager.Date)",
  repo: "Repo Organ (GitHub)",
  sky: "Sky Organ (Open-Meteo)",
  statistics: "Statistics Organ (World Bank)",
  abacus: "Abacus (local recomputation)",
  router: "Router (no organ)",
};

export function organDisplayName(organ: string): string {
  return ORGAN_NAMES[organ] ?? organ;
}

// ── Mixture-label descriptions ─────────────────────────────────────────────

import type { MixtureLabel } from "../stitcher/types.ts";

const MIXTURE_DESCRIPTIONS: Record<MixtureLabel, string> = {
  "Could not audit":
    "No data sources were reachable during this audit.",
  Supported:
    "Every sub-claim checked out against the source data.",
  "Mostly supported":
    "Every sub-claim was at least partially supported; none were contradicted.",
  Contradicted:
    "Every sub-claim was contradicted by the source data.",
  "Mostly unverifiable":
    "More than half of the sub-claims could not be settled with public data.",
  Mixed:
    "The sub-claims returned a mix of verdicts. See the rows below for detail.",
};

export function mixtureLabelDescription(label: MixtureLabel): string {
  return MIXTURE_DESCRIPTIONS[label];
}

// ── Verdict CSS class names ────────────────────────────────────────────────

const VERDICT_CLASSES: Record<Verdict, string> = {
  supported: "verdict-supported",
  contradicted: "verdict-contradicted",
  partially_supported: "verdict-partial",
  unverifiable: "verdict-unverifiable",
  source_error: "verdict-source-error",
};

export function verdictClass(verdict: Verdict): string {
  return VERDICT_CLASSES[verdict];
}
