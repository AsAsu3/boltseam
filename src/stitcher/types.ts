/**
 * ReportModel — the single structure consumed by both ReportView and StaticExport.
 *
 * The stitcher produces this; it is consumed read-only by all renderers.
 * No I/O, no model calls permitted in this module.
 */

import type { Verdict } from "../organs/contract/types.ts";
import type { EvidencePacket } from "../organs/contract/types.ts";
import type { SubClaim } from "../intake/types.ts";

// ── Headline ───────────────────────────────────────────────────────────────

export interface HeadlineCounts {
  supported: number;
  partially_supported: number;
  contradicted: number;
  unverifiable: number;
  source_error: number;
}

/**
 * Mixture label derived deterministically from HeadlineCounts.
 * The rule is published in design.md and in README.md.
 */
export type MixtureLabel =
  | "Could not audit"
  | "Supported"
  | "Mostly supported"
  | "Contradicted"
  | "Mostly unverifiable"
  | "Mixed";

export interface Headline {
  label: MixtureLabel;
  counts: HeadlineCounts;
}

// ── Report row ─────────────────────────────────────────────────────────────

/**
 * displayNotes contains plain-language strings rendered adjacent to the row.
 * They originate from packet.notes (NoteCode → plain language) and from
 * the ConsistencyPass.
 */
export interface ReportRow {
  subClaim: SubClaim;
  /** null when no packet was produced (renders as unverifiable/no_packet) */
  packet: EvidencePacket | null;
  displayNotes: string[];
}

// ── Consistency note ───────────────────────────────────────────────────────

export type ConsistencyNoteKind =
  | "date_conflict"
  | "quantity_mismatch"
  | "source_disagreement"
  | "duplicate_span";

export interface ConsistencyNote {
  kind: ConsistencyNoteKind;
  /** sub-claim ids involved */
  rowIds: string[];
  text: string;
}

// ── ReportModel ────────────────────────────────────────────────────────────

export interface ReportModel {
  auditId: string;
  createdAt: string;
  originalText: string;
  headline: Headline;
  rows: ReportRow[];
  consistencyNotes: ConsistencyNote[];
}

// ── Re-export Verdict so report layer does not need to reach into contract ─

export type { Verdict };
