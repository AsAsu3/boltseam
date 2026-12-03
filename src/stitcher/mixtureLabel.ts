/**
 * mixtureLabel — deterministic mixture-label rule.
 *
 * The rule is applied in order; the first matching rule wins.
 * This exact rule text is reproduced in README.md so judges can re-derive
 * any label independently.
 *
 * Rules (from design.md):
 * 1. Any source_error count > 0 and total settled rows = 0 → "Could not audit"
 * 2. All rows supported or partially_supported, with at least one supported
 *    → "Supported"  (all only partially → "Mostly supported")
 * 3. All rows contradicted → "Contradicted"
 * 4. unverifiable is the strict majority → "Mostly unverifiable"
 * 5. Otherwise → "Mixed"
 *
 * Requirements: 2.1, 2.2, 2.3
 */

import type { HeadlineCounts, MixtureLabel } from "./types.ts";

/**
 * Derive the mixture label from counts.
 * This is the single canonical implementation of the published rule.
 */
export function deriveMixtureLabel(counts: HeadlineCounts): MixtureLabel {
  const {
    supported,
    partially_supported,
    contradicted,
    unverifiable,
    source_error,
  } = counts;

  const total =
    supported + partially_supported + contradicted + unverifiable + source_error;

  // Rule 1: any source_error and nothing else settled
  const settled = supported + partially_supported + contradicted + unverifiable;
  if (source_error > 0 && settled === 0) {
    return "Could not audit";
  }

  if (total === 0) {
    // No rows at all — degenerate case
    return "Could not audit";
  }

  // Rule 2: all positive-evidence rows
  const positiveOnly = contradicted === 0 && unverifiable === 0 && source_error === 0;
  if (positiveOnly) {
    if (supported > 0) return "Supported";
    if (partially_supported > 0) return "Mostly supported";
  }

  // Rule 3: all contradicted
  if (
    contradicted === total &&
    supported === 0 &&
    partially_supported === 0 &&
    unverifiable === 0 &&
    source_error === 0
  ) {
    return "Contradicted";
  }

  // Rule 4: unverifiable strict majority
  if (unverifiable > total / 2) {
    return "Mostly unverifiable";
  }

  // Rule 5: mixed
  return "Mixed";
}

/**
 * Build HeadlineCounts from an array of verdict strings.
 */
export function countVerdicts(
  verdicts: Array<import("../organs/contract/types.ts").Verdict>,
): HeadlineCounts {
  const counts: HeadlineCounts = {
    supported: 0,
    partially_supported: 0,
    contradicted: 0,
    unverifiable: 0,
    source_error: 0,
  };
  for (const v of verdicts) {
    counts[v] += 1;
  }
  return counts;
}
