/**
 * Contract tests — plain-language dictionary (reportLanguage.ts)
 *
 * Verifies that every Verdict, ReasonCode (non-null), and NoteCode has a
 * non-empty plain-language mapping, and that the organ display name map
 * covers all 6 organs + abacus + router.
 *
 * Requirements: 3.3, 3.4, 6.1
 */

import { describe, it, expect } from "vitest";
import {
  verdictToText,
  verdictDescription,
  verdictClass,
  reasonCodeToText,
  noteCodeToText,
  organDisplayName,
  mixtureLabelDescription,
} from "../../../src/report/reportLanguage.ts";
import type { Verdict, NoteCode } from "../../../src/organs/contract/types.ts";
import type { MixtureLabel } from "../../../src/stitcher/types.ts";

const ALL_VERDICTS: Verdict[] = [
  "supported",
  "contradicted",
  "partially_supported",
  "unverifiable",
  "source_error",
];

const ALL_NOTE_CODES: NoteCode[] = [
  "source_disagreement",
  "quantity_mismatch",
  "weekend_only_arithmetic",
  "ambiguous_anchor",
];

const ALL_MIXTURE_LABELS: MixtureLabel[] = [
  "Could not audit",
  "Supported",
  "Mostly supported",
  "Contradicted",
  "Mostly unverifiable",
  "Mixed",
];

describe("verdictToText", () => {
  for (const v of ALL_VERDICTS) {
    it(`maps ${v} to a non-empty string`, () => {
      expect(verdictToText(v)).toBeTruthy();
      expect(typeof verdictToText(v)).toBe("string");
    });
  }
});

describe("verdictDescription", () => {
  for (const v of ALL_VERDICTS) {
    it(`maps ${v} to a non-empty description`, () => {
      expect(verdictDescription(v)).toBeTruthy();
    });
  }
});

describe("verdictClass", () => {
  for (const v of ALL_VERDICTS) {
    it(`maps ${v} to a CSS class string`, () => {
      const cls = verdictClass(v);
      expect(cls).toBeTruthy();
      expect(cls).toMatch(/^verdict-/);
    });
  }
});

describe("reasonCodeToText", () => {
  it("returns empty string for null", () => {
    expect(reasonCodeToText(null)).toBe("");
  });

  const ALL_REASON_CODES = [
    "no_organ", "unknown_symbol", "unknown_date", "ambiguous_date",
    "missing_operands", "rate_limited", "timeout", "http_error", "parse_error",
    "future_date", "pre_listing_date", "no_country",
    "repo_not_found", "no_star_history", "missing_repo_ref", "ambiguous_repo_ref",
    "no_language_data",
    "place_not_found", "ambiguous_place", "hourly_not_available",
    "data_not_yet_available", "date_out_of_range",
    "missing_year", "missing_country", "ambiguous_country", "unknown_indicator",
    "no_value_for_year",
  ] as const;

  for (const code of ALL_REASON_CODES) {
    it(`maps ${code} to a non-empty string`, () => {
      const text = reasonCodeToText(code);
      expect(text).toBeTruthy();
      expect(text).not.toMatch(/^Reason: /); // should not fall back to raw code
    });
  }
});

describe("noteCodeToText", () => {
  for (const code of ALL_NOTE_CODES) {
    it(`maps ${code} to a non-empty string`, () => {
      const text = noteCodeToText(code);
      expect(text).toBeTruthy();
      expect(text).not.toMatch(/^Note: /); // should not fall back to raw code
    });
  }
});

describe("organDisplayName", () => {
  const KNOWN_ORGANS = [
    "market", "fx", "calendar", "repo", "sky", "statistics", "abacus", "router",
  ];
  for (const organ of KNOWN_ORGANS) {
    it(`maps ${organ} to a human-readable name`, () => {
      expect(organDisplayName(organ)).toBeTruthy();
    });
  }

  it("returns the raw string for unknown organs", () => {
    expect(organDisplayName("unknown-organ")).toBe("unknown-organ");
  });
});

describe("mixtureLabelDescription", () => {
  for (const label of ALL_MIXTURE_LABELS) {
    it(`maps "${label}" to a non-empty description`, () => {
      expect(mixtureLabelDescription(label)).toBeTruthy();
    });
  }
});
