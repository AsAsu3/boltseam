/**
 * ConsistencyPass — deterministic rules over the joined ReportModel.
 *
 * Rules applied (from design.md, Requirements 4.1–4.3):
 *
 * 1. Date-conflict detection: two rows that resolve the same dateExpr to
 *    different concrete dates via different organs produce a consistency note.
 *
 * 2. Packet-note promotion: quantity_mismatch and source_disagreement notes
 *    on a packet are surfaced as row-adjacent display notes in plain language.
 *
 * 3. Duplicate-span merge note: if two sub-claims share an identical span
 *    [start, end] they are noted as duplicates; both rows are kept, one note
 *    added to each.
 *
 * All rules derive notes from worklist + packet data only.
 * No language-model calls are made here (Req 4.3).
 *
 * Requirements: 4.1, 4.2, 4.3
 */

import type { ReportRow, ConsistencyNote } from "./types.ts";
import { noteCodeToText } from "../report/reportLanguage.ts";

export interface ConsistencyPassResult {
  rows: ReportRow[];
  consistencyNotes: ConsistencyNote[];
}

/**
 * Run the consistency pass over a list of assembled rows.
 * Returns updated rows (with display notes added) and global consistency notes.
 */
export function runConsistencyPass(rows: ReportRow[]): ConsistencyPassResult {
  // Clone rows shallowly so we can mutate displayNotes without touching originals
  const updatedRows: ReportRow[] = rows.map((r) => ({
    ...r,
    displayNotes: [...r.displayNotes],
  }));

  const globalNotes: ConsistencyNote[] = [];

  // ── Rule 1: date-conflict detection ────────────────────────────────────
  detectDateConflicts(updatedRows, globalNotes);

  // ── Rule 2: packet-note promotion ─────────────────────────────────────
  promotePacketNotes(updatedRows, globalNotes);

  // ── Rule 3: duplicate-span detection ──────────────────────────────────
  detectDuplicateSpans(updatedRows, globalNotes);

  return { rows: updatedRows, consistencyNotes: globalNotes };
}

// ── Rule 1 helpers ─────────────────────────────────────────────────────────

/**
 * Extract the resolved date from a packet's rawExcerpt if it contains one.
 * We look for a "Date range: YYYY-MM-DD" or "Requested: YYYY-MM-DD" pattern
 * that organs write into their rawExcerpts. This is a best-effort heuristic;
 * it only fires when two rows with the same non-null dateExpr produce different
 * date strings.
 */
function extractResolvedDate(rawExcerpt: string): string | null {
  // Calendar organ: "Resolved: YYYY-MM-DD"
  const calMatch = rawExcerpt.match(/Resolved:\s*(\d{4}-\d{2}-\d{2})/);
  if (calMatch) return calMatch[1]!;

  // Sky organ: "Date range: YYYY-MM-DD"
  const skyMatch = rawExcerpt.match(/Date range:\s*(\d{4}-\d{2}-\d{2})/);
  if (skyMatch) return skyMatch[1]!;

  // Generic: first ISO date in excerpt
  const isoMatch = rawExcerpt.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  if (isoMatch) return isoMatch[1]!;

  return null;
}

function detectDateConflicts(rows: ReportRow[], globalNotes: ConsistencyNote[]): void {
  // Group rows by their dateExpr
  const byDateExpr = new Map<string, Array<{ row: ReportRow; resolved: string }>>();

  for (const row of rows) {
    const dateExpr = row.subClaim.dateExpr;
    if (!dateExpr || !row.packet) continue;

    const resolved = extractResolvedDate(row.packet.provenance.rawExcerpt);
    if (!resolved) continue;

    if (!byDateExpr.has(dateExpr)) byDateExpr.set(dateExpr, []);
    byDateExpr.get(dateExpr)!.push({ row, resolved });
  }

  for (const [dateExpr, entries] of byDateExpr) {
    if (entries.length < 2) continue;

    // Check if any two entries disagree on the resolved date
    const resolvedDates = [...new Set(entries.map((e) => e.resolved))];
    if (resolvedDates.length <= 1) continue;

    // Conflict found
    const rowIds = entries.map((e) => e.row.subClaim.id);
    const resolutionList = entries
      .map((e) => `${e.row.subClaim.id} (${e.row.packet!.organ}): ${e.resolved}`)
      .join("; ");

    const noteText =
      `Date expression "${dateExpr}" resolved differently by different organs: ` +
      resolutionList +
      ". The two rows may be using different calendar assumptions.";

    globalNotes.push({
      kind: "date_conflict",
      rowIds,
      text: noteText,
    });

    // Also add to each affected row's displayNotes
    for (const entry of entries) {
      entry.row.displayNotes.push(
        `Date conflict: "${dateExpr}" resolved to ${entry.resolved} by this organ, ` +
        `but to ${resolvedDates.filter((d) => d !== entry.resolved).join(", ")} by another.`,
      );
    }
  }
}

// ── Rule 2 helpers ─────────────────────────────────────────────────────────

function promotePacketNotes(rows: ReportRow[], globalNotes: ConsistencyNote[]): void {
  for (const row of rows) {
    if (!row.packet || row.packet.notes.length === 0) continue;

    for (const noteCode of row.packet.notes) {
      const plainText = noteCodeToText(noteCode);
      // Add to row display notes (avoid duplicates)
      if (!row.displayNotes.includes(plainText)) {
        row.displayNotes.push(plainText);
      }

      // Surface quantity_mismatch and source_disagreement as global notes too
      if (noteCode === "quantity_mismatch" || noteCode === "source_disagreement") {
        globalNotes.push({
          kind: noteCode,
          rowIds: [row.subClaim.id],
          text: `${row.subClaim.id}: ${plainText}`,
        });
      }
    }
  }
}

// ── Rule 3 helpers ─────────────────────────────────────────────────────────

function detectDuplicateSpans(rows: ReportRow[], globalNotes: ConsistencyNote[]): void {
  const bySpan = new Map<string, ReportRow[]>();

  for (const row of rows) {
    const key = `${row.subClaim.span[0]}:${row.subClaim.span[1]}`;
    if (!bySpan.has(key)) bySpan.set(key, []);
    bySpan.get(key)!.push(row);
  }

  for (const [, group] of bySpan) {
    if (group.length < 2) continue;

    const rowIds = group.map((r) => r.subClaim.id);
    const noteText =
      `Sub-claims ${rowIds.join(", ")} cover the same span in the original text ` +
      `and may be auditing the same assertion twice. Both rows are shown; ` +
      `consider merging them in the correction UI.`;

    globalNotes.push({
      kind: "duplicate_span",
      rowIds,
      text: noteText,
    });

    for (const row of group) {
      const others = rowIds.filter((id) => id !== row.subClaim.id);
      row.displayNotes.push(
        `This sub-claim covers the same text span as ${others.join(", ")}.`,
      );
    }
  }
}
