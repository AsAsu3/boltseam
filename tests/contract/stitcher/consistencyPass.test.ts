/**
 * Contract tests — ConsistencyPass
 *
 * Requirements: 4.1, 4.2, 4.3
 */

import { describe, it, expect } from "vitest";
import { runConsistencyPass } from "../../../src/stitcher/consistencyPass.ts";
import type { ReportRow } from "../../../src/stitcher/types.ts";
import type { EvidencePacket } from "../../../src/organs/contract/types.ts";
import type { SubClaim } from "../../../src/intake/types.ts";

// ── Helpers ────────────────────────────────────────────────────────────────

function makeSubClaim(
  id: string,
  dateExpr: string | null = null,
  span: [number, number] = [0, 10],
): SubClaim {
  return {
    id,
    span,
    text: "test sub-claim",
    domain: "price",
    statedValue: 100,
    unit: "USD",
    entities: {},
    dateExpr,
    arithmeticOperands: null,
    unroutedReason: null,
    userEdited: false,
    originalExtraction: null,
  };
}

function makePacket(
  subClaimId: string,
  rawExcerpt = "",
  notes: EvidencePacket["notes"] = [],
): EvidencePacket {
  return {
    subClaimId,
    organ: "calendar",
    verdict: "supported",
    reason: null,
    claimedValue: 100,
    observedValue: 100,
    unit: "USD",
    tolerance: { kind: "relative", value: 0.005 },
    notes,
    provenance: {
      source: "Test",
      requestUrl: "https://example.com",
      fetchedAt: "2024-10-15T00:00:00Z",
      rawExcerpt,
      rawSha256: "a".repeat(64),
    },
  };
}

function makeRow(
  id: string,
  dateExpr: string | null = null,
  rawExcerpt = "",
  notes: EvidencePacket["notes"] = [],
  span: [number, number] = [0, 10],
): ReportRow {
  return {
    subClaim: makeSubClaim(id, dateExpr, span),
    packet: makePacket(id, rawExcerpt, notes),
    displayNotes: [],
  };
}

// ── Tests ──────────────────────────────────────────────────────────────────

describe("ConsistencyPass — packet-note promotion (Req 4.2)", () => {
  it("promotes quantity_mismatch note to displayNotes in plain language", () => {
    const rows: ReportRow[] = [
      makeRow("sc-01", null, "some excerpt", ["quantity_mismatch"]),
    ];
    const { rows: out } = runConsistencyPass(rows);
    expect(out[0]!.displayNotes.length).toBeGreaterThan(0);
    // Plain language, not the raw code
    expect(out[0]!.displayNotes[0]).not.toBe("quantity_mismatch");
    expect(out[0]!.displayNotes[0]).toContain("quantity");
  });

  it("promotes source_disagreement note to displayNotes", () => {
    const rows: ReportRow[] = [
      makeRow("sc-01", null, "some excerpt", ["source_disagreement"]),
    ];
    const { rows: out } = runConsistencyPass(rows);
    expect(out[0]!.displayNotes.some((n) => n.includes("source"))).toBe(true);
  });

  it("adds quantity_mismatch to global consistency notes", () => {
    const rows: ReportRow[] = [
      makeRow("sc-01", null, "some excerpt", ["quantity_mismatch"]),
    ];
    const { consistencyNotes } = runConsistencyPass(rows);
    expect(consistencyNotes.some((n) => n.kind === "quantity_mismatch")).toBe(true);
  });

  it("does not add notes for rows with empty packet.notes", () => {
    const rows: ReportRow[] = [makeRow("sc-01", null, "some excerpt", [])];
    const { rows: out } = runConsistencyPass(rows);
    expect(out[0]!.displayNotes).toHaveLength(0);
  });

  it("does not duplicate display notes when note appears once", () => {
    const rows: ReportRow[] = [
      makeRow("sc-01", null, "some excerpt", ["quantity_mismatch"]),
    ];
    const { rows: out } = runConsistencyPass(rows);
    const count = out[0]!.displayNotes.filter((n) => n.includes("quantity")).length;
    expect(count).toBe(1);
  });
});

describe("ConsistencyPass — duplicate-span detection (Req 4.3)", () => {
  it("adds duplicate-span note when two rows share exact span", () => {
    const rows: ReportRow[] = [
      makeRow("sc-01", null, "", [], [5, 25]),
      makeRow("sc-02", null, "", [], [5, 25]),
    ];
    const { consistencyNotes, rows: out } = runConsistencyPass(rows);
    expect(consistencyNotes.some((n) => n.kind === "duplicate_span")).toBe(true);
    // Both rows get a note
    expect(out[0]!.displayNotes.some((n) => n.includes("span"))).toBe(true);
    expect(out[1]!.displayNotes.some((n) => n.includes("span"))).toBe(true);
  });

  it("does not add duplicate-span note for rows with different spans", () => {
    const rows: ReportRow[] = [
      makeRow("sc-01", null, "", [], [0, 10]),
      makeRow("sc-02", null, "", [], [11, 20]),
    ];
    const { consistencyNotes } = runConsistencyPass(rows);
    expect(consistencyNotes.some((n) => n.kind === "duplicate_span")).toBe(false);
  });
});

describe("ConsistencyPass — date-conflict detection (Req 4.1)", () => {
  it("detects date conflict when two rows resolve same dateExpr to different dates", () => {
    const rows: ReportRow[] = [
      {
        subClaim: makeSubClaim("sc-01", "last weekend", [0, 10]),
        packet: makePacket(
          "sc-01",
          "Date range: 2024-10-12 to 2024-10-13\nSome other content",
        ),
        displayNotes: [],
      },
      {
        subClaim: makeSubClaim("sc-02", "last weekend", [11, 25]),
        packet: makePacket(
          "sc-02",
          "Date range: 2024-10-05 to 2024-10-06\nOther content",
        ),
        displayNotes: [],
      },
    ];

    const { consistencyNotes } = runConsistencyPass(rows);
    expect(consistencyNotes.some((n) => n.kind === "date_conflict")).toBe(true);
    const note = consistencyNotes.find((n) => n.kind === "date_conflict");
    expect(note?.text).toContain("last weekend");
    expect(note?.rowIds).toContain("sc-01");
    expect(note?.rowIds).toContain("sc-02");
  });

  it("does not add date conflict when two rows agree on the resolved date", () => {
    const rows: ReportRow[] = [
      {
        subClaim: makeSubClaim("sc-01", "last weekend", [0, 10]),
        packet: makePacket("sc-01", "Date range: 2024-10-12 to 2024-10-13"),
        displayNotes: [],
      },
      {
        subClaim: makeSubClaim("sc-02", "last weekend", [11, 25]),
        packet: makePacket("sc-02", "Date range: 2024-10-12 to 2024-10-13"),
        displayNotes: [],
      },
    ];

    const { consistencyNotes } = runConsistencyPass(rows);
    expect(consistencyNotes.some((n) => n.kind === "date_conflict")).toBe(false);
  });

  it("ignores rows with null dateExpr", () => {
    const rows: ReportRow[] = [
      makeRow("sc-01", null, "Date range: 2024-10-12"),
      makeRow("sc-02", null, "Date range: 2024-10-15"),
    ];
    const { consistencyNotes } = runConsistencyPass(rows);
    expect(consistencyNotes.some((n) => n.kind === "date_conflict")).toBe(false);
  });

  it("ignores rows with no packet", () => {
    const rows: ReportRow[] = [
      {
        subClaim: makeSubClaim("sc-01", "last weekend"),
        packet: null,
        displayNotes: [],
      },
    ];
    const { consistencyNotes } = runConsistencyPass(rows);
    expect(consistencyNotes.some((n) => n.kind === "date_conflict")).toBe(false);
  });
});

describe("ConsistencyPass — no model calls (Req 4.3)", () => {
  it("does not introduce invented text in notes — text references data from rows", () => {
    const rows: ReportRow[] = [
      makeRow("sc-01", "2024-10-10", "Date range: 2024-10-10", ["quantity_mismatch"]),
    ];
    const { consistencyNotes } = runConsistencyPass(rows);
    // All notes must come from row data, not from any model call.
    // We verify they reference actual sub-claim IDs.
    for (const note of consistencyNotes) {
      for (const id of note.rowIds) {
        expect(id).toBe("sc-01");
      }
    }
  });
});
