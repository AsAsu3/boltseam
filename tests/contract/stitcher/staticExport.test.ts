/**
 * Contract tests — StaticExport
 *
 * Verifies that generateStaticExport produces valid self-contained HTML
 * that includes all required elements (Req 5.1–5.3, 6.1).
 *
 * Requirements: 5.1, 5.2, 5.3, 6.1
 */

import { describe, it, expect } from "vitest";
import { generateStaticExport } from "../../../src/report/staticExport.ts";
import type { ReportModel } from "../../../src/stitcher/types.ts";
import type { EvidencePacket } from "../../../src/organs/contract/types.ts";
import type { SubClaim } from "../../../src/intake/types.ts";

// ── Helpers ────────────────────────────────────────────────────────────────

function makeSubClaim(id: string): SubClaim {
  return {
    id,
    span: [0, 20],
    text: "BTC was $61,200",
    domain: "price",
    statedValue: 61200,
    unit: "USD",
    entities: { symbol: "BTC" },
    dateExpr: "2024-10-10",
    arithmeticOperands: null,
    unroutedReason: null,
    userEdited: false,
    originalExtraction: null,
  };
}

function makePacket(
  subClaimId: string,
  verdict: EvidencePacket["verdict"],
): EvidencePacket {
  const needsValues =
    verdict === "supported" || verdict === "contradicted" || verdict === "partially_supported";
  return {
    subClaimId,
    organ: "market",
    verdict,
    reason: verdict === "unverifiable" || verdict === "source_error" ? "timeout" : null,
    claimedValue: needsValues ? 61200 : null,
    observedValue: needsValues ? 61350 : null,
    unit: "USD",
    tolerance: needsValues ? { kind: "relative", value: 0.005 } : null,
    notes: [],
    provenance: {
      source: "Kraken public API",
      requestUrl: "https://api.kraken.com/0/public/OHLC?pair=XBTUSD&since=1728518400",
      fetchedAt: "2024-10-15T10:00:00Z",
      rawExcerpt: '{"result":{"XXBTZUSD":[[1728518400,61200,61500,60900,61350]]}}',
      rawSha256: "a".repeat(64),
    },
  };
}

function makeMinimalModel(verdict: EvidencePacket["verdict"] = "supported"): ReportModel {
  const sc = makeSubClaim("sc-01");
  return {
    auditId: "export-test-001",
    createdAt: "2024-10-15T00:00:00Z",
    originalText: "BTC was $61,200 on Saturday Oct 10",
    headline: {
      label: "Supported",
      counts: {
        supported: 1,
        partially_supported: 0,
        contradicted: 0,
        unverifiable: 0,
        source_error: 0,
      },
    },
    rows: [
      {
        subClaim: sc,
        packet: makePacket("sc-01", verdict),
        displayNotes: [],
      },
    ],
    consistencyNotes: [],
  };
}

// ── Tests ──────────────────────────────────────────────────────────────────

describe("generateStaticExport", () => {
  it("returns a string starting with <!doctype html>", () => {
    const html = generateStaticExport(makeMinimalModel());
    expect(html.trim()).toMatch(/^<!doctype html>/i);
  });

  it("contains inline CSS (no external stylesheet links)", () => {
    const html = generateStaticExport(makeMinimalModel());
    expect(html).toContain("<style>");
    expect(html).not.toMatch(/<link[^>]+rel="stylesheet"/i);
    expect(html).not.toMatch(/<link[^>]+href=".+\.css"/i);
  });

  it("contains the original text clearly delimited (Req 5.2)", () => {
    const html = generateStaticExport(makeMinimalModel());
    expect(html).toContain("BEGIN AUDITED TEXT");
    expect(html).toContain("END AUDITED TEXT");
    expect(html).toContain("BTC was $61,200 on Saturday Oct 10");
  });

  it("embeds the ReportModel as JSON in a script tag (Req 5.1)", () => {
    const html = generateStaticExport(makeMinimalModel());
    expect(html).toContain('<script type="application/json"');
    expect(html).toContain('"auditId"');
    expect(html).toContain("export-test-001");
  });

  it("contains fetch timestamp exactly as in the model (Req 5.3)", () => {
    const html = generateStaticExport(makeMinimalModel());
    expect(html).toContain("2024-10-15T10:00:00Z");
  });

  it("headline label appears in the HTML", () => {
    const html = generateStaticExport(makeMinimalModel());
    expect(html).toContain("Supported");
  });

  it("verdict word appears (plain language, not raw code — Req 6.1)", () => {
    const html = generateStaticExport(makeMinimalModel("contradicted"));
    // Should contain the word "Contradicted" (plain language)
    expect(html).toContain("Contradicted");
  });

  it("SHA-256 hash appears for packets that have one", () => {
    const html = generateStaticExport(makeMinimalModel());
    // The hash is 64 "a"s; first 16 chars should appear as the abbreviation
    expect(html).toContain("aaaaaaaaaaaaaaaa");
  });

  it("Abacus row shows no-hash note instead of a hash", () => {
    const sc = makeSubClaim("sc-01");
    const model: ReportModel = {
      auditId: "abacus-test",
      createdAt: "2024-10-15T00:00:00Z",
      originalText: "$50 → $4,890 = 9,680%",
      headline: {
        label: "Supported",
        counts: { supported: 1, partially_supported: 0, contradicted: 0, unverifiable: 0, source_error: 0 },
      },
      rows: [
        {
          subClaim: sc,
          packet: {
            subClaimId: "sc-01",
            organ: "abacus",
            verdict: "supported",
            reason: null,
            claimedValue: 9680,
            observedValue: 9680,
            unit: "%",
            tolerance: { kind: "relative", value: 0.001 },
            notes: [],
            provenance: {
              source: "local recomputation",
              requestUrl: "boltseam://abacus/local",
              fetchedAt: "2024-10-15T00:00:00Z",
              rawExcerpt: "Start: 50\nEnd: 4890\nResult: 9680%",
              rawSha256: null,
              rawSha256NullReason: "local recomputation — no network response to hash",
            },
          },
          displayNotes: [],
        },
      ],
      consistencyNotes: [],
    };

    const html = generateStaticExport(model);
    expect(html).toContain("local recomputation");
    expect(html).not.toContain("SHA-256: <abbr"); // no hash abbreviation
  });

  it("source_error row shows reason in plain language (Req 3.4)", () => {
    const model: ReportModel = {
      auditId: "source-error-test",
      createdAt: "2024-10-15T00:00:00Z",
      originalText: "some claim",
      headline: {
        label: "Could not audit",
        counts: { supported: 0, partially_supported: 0, contradicted: 0, unverifiable: 0, source_error: 1 },
      },
      rows: [
        {
          subClaim: makeSubClaim("sc-01"),
          packet: {
            subClaimId: "sc-01",
            organ: "market",
            verdict: "source_error",
            reason: "timeout",
            claimedValue: null,
            observedValue: null,
            unit: null,
            tolerance: null,
            notes: [],
            provenance: {
              source: "Kraken",
              requestUrl: "https://api.kraken.com/test",
              fetchedAt: "2024-10-15T00:00:00Z",
              rawExcerpt: "",
              rawSha256: null,
              rawSha256NullReason: "timeout — no response body",
            },
          },
          displayNotes: [],
        },
      ],
      consistencyNotes: [],
    };

    const html = generateStaticExport(model);
    // Should contain the plain-language "timeout" description
    expect(html).toContain("did not respond in time");
  });

  it("unverifiable row with no_organ shows plain-language reason on the row (Req 3.4)", () => {
    const model: ReportModel = {
      auditId: "no-organ-test",
      createdAt: "2024-10-15T00:00:00Z",
      originalText: "some claim",
      headline: {
        label: "Mostly unverifiable",
        counts: { supported: 0, partially_supported: 0, contradicted: 0, unverifiable: 1, source_error: 0 },
      },
      rows: [
        {
          subClaim: makeSubClaim("sc-01"),
          packet: {
            subClaimId: "sc-01",
            organ: "router",
            verdict: "unverifiable",
            reason: "no_organ",
            claimedValue: null,
            observedValue: null,
            unit: null,
            tolerance: null,
            notes: [],
            provenance: {
              source: "router",
              requestUrl: "boltseam://router/sc-01",
              fetchedAt: "2024-10-15T00:00:00Z",
              rawExcerpt: "",
              rawSha256: null,
              rawSha256NullReason: "router generated",
            },
          },
          displayNotes: [],
        },
      ],
      consistencyNotes: [],
    };

    const html = generateStaticExport(model);
    expect(html).toContain("No verifier is available for this type of claim.");
  });

  it("includes consistency notes when present", () => {
    const model = makeMinimalModel();
    model.consistencyNotes = [
      {
        kind: "quantity_mismatch",
        rowIds: ["sc-01"],
        text: "The claimed quantity does not match the measured quantity.",
      },
    ];
    const html = generateStaticExport(model);
    expect(html).toContain("Consistency notes");
    expect(html).toContain("The claimed quantity does not match");
  });

  it("contains no external resource URLs in head or body", () => {
    const html = generateStaticExport(makeMinimalModel());
    // No <link> or <script src=...> loading external resources
    expect(html).not.toMatch(/<link\s[^>]*href="https?:/i);
    expect(html).not.toMatch(/<script\s[^>]*src="https?:/i);
  });
});
