/**
 * Contract tests — ReportView
 *
 * Tests the DOM output of mountReportView for one row of each verdict class,
 * including accessibility text and seam visibility.
 *
 * Requirements: 3.1, 3.2, 6.2
 *
 * @vitest-environment happy-dom
 */

import { describe, it, expect } from "vitest";import { mountReportView } from "../../../src/report/reportView.ts";
import type { ReportModel } from "../../../src/stitcher/types.ts";
import type { EvidencePacket } from "../../../src/organs/contract/types.ts";
import type { SubClaim } from "../../../src/intake/types.ts";

// ── Helpers ────────────────────────────────────────────────────────────────

function makeSubClaim(id: string): SubClaim {
  return {
    id,
    span: [0, 15],
    text: "BTC was $61,200",
    domain: "price",
    statedValue: 61200,
    unit: "USD",
    entities: {},
    dateExpr: null,
    arithmeticOperands: null,
    unroutedReason: null,
    userEdited: false,
    originalExtraction: null,
  };
}

function makePacket(
  subClaimId: string,
  verdict: EvidencePacket["verdict"],
  extraOpts?: Partial<EvidencePacket>,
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
      requestUrl: "https://api.kraken.com/test",
      fetchedAt: "2024-10-15T10:00:00Z",
      rawExcerpt: "test raw response",
      rawSha256: "a".repeat(64),
    },
    ...extraOpts,
  };
}

function makeModel(
  verdict: EvidencePacket["verdict"] = "supported",
  displayNotes: string[] = [],
): ReportModel {
  const sc = makeSubClaim("sc-01");
  return {
    auditId: "view-test-001",
    createdAt: "2024-10-15T00:00:00Z",
    originalText: "BTC was $61,200 on Oct 10",
    headline: {
      label: "Supported",
      counts: {
        supported: 1, partially_supported: 0, contradicted: 0,
        unverifiable: 0, source_error: 0,
      },
    },
    rows: [
      {
        subClaim: sc,
        packet: makePacket("sc-01", verdict),
        displayNotes,
      },
    ],
    consistencyNotes: [],
  };
}

// ── Tests ──────────────────────────────────────────────────────────────────

describe("mountReportView — headline", () => {
  it("renders the mixture label", () => {
    const container = document.createElement("div");
    mountReportView(container, makeModel("supported"));
    expect(container.textContent).toContain("Supported");
  });

  it("renders counts next to the label (Req 2.3)", () => {
    const container = document.createElement("div");
    mountReportView(container, makeModel("supported"));
    expect(container.textContent).toContain("1 supported");
  });

  it("includes aria-label on headline section", () => {
    const container = document.createElement("div");
    mountReportView(container, makeModel("supported"));
    const hl = container.querySelector(".report-headline");
    expect(hl?.getAttribute("aria-label")).toBeTruthy();
  });
});

describe("mountReportView — original text", () => {
  it("displays original text in a pre element", () => {
    const container = document.createElement("div");
    mountReportView(container, makeModel());
    const pre = container.querySelector(".report-original-text__body");
    expect(pre?.textContent).toBe("BTC was $61,200 on Oct 10");
  });
});

describe("mountReportView — verdict rows", () => {
  for (const verdict of [
    "supported",
    "contradicted",
    "partially_supported",
    "unverifiable",
    "source_error",
  ] as const) {
    it(`renders a ${verdict} row with the verdict chip`, () => {
      const container = document.createElement("div");
      mountReportView(container, makeModel(verdict));
      const chip = container.querySelector(".verdict-chip");
      expect(chip).not.toBeNull();
      // aria-label carries the verdict word
      expect(chip?.getAttribute("aria-label")).toContain("Verdict:");
    });

    it(`${verdict} row has accessible article label (Req 6.2)`, () => {
      const container = document.createElement("div");
      mountReportView(container, makeModel(verdict));
      const article = container.querySelector("article.report-row");
      expect(article?.getAttribute("aria-label")).toContain("sc-01");
    });
  }

  it("unverifiable row shows reason in plain language on the row (Req 3.4)", () => {
    const container = document.createElement("div");
    mountReportView(container, makeModel("unverifiable"));
    const reasonEl = container.querySelector(".report-row__reason");
    expect(reasonEl).not.toBeNull();
    // Should not show raw code "timeout"
    expect(reasonEl?.textContent).not.toBe("timeout");
    expect(reasonEl?.textContent?.length).toBeGreaterThan(5);
  });

  it("source_error row shows reason in plain language on the row (Req 3.4)", () => {
    const container = document.createElement("div");
    mountReportView(container, makeModel("source_error"));
    const reasonEl = container.querySelector(".report-row__reason");
    expect(reasonEl).not.toBeNull();
    expect(reasonEl?.textContent).not.toBe("timeout");
  });
});

describe("mountReportView — seam layer (Req 3.1, 3.2)", () => {
  it("seam layer details element is present and keyboard-reachable via summary", () => {
    const container = document.createElement("div");
    mountReportView(container, makeModel("supported"));
    const details = container.querySelector("details.seam-layer");
    expect(details).not.toBeNull();
    const summary = details?.querySelector("summary");
    expect(summary).not.toBeNull();
  });

  it("seam layer contains source name, URL, fetched-at", () => {
    const container = document.createElement("div");
    mountReportView(container, makeModel("supported"));
    const seam = container.querySelector(".seam-layer");
    const text = seam?.textContent ?? "";
    expect(text).toContain("Kraken public API");
    expect(text).toContain("https://api.kraken.com/test");
    expect(text).toContain("2024-10-15T10:00:00Z");
  });

  it("seam layer contains the tolerance (Req 3.1)", () => {
    const container = document.createElement("div");
    mountReportView(container, makeModel("supported"));
    const seam = container.querySelector(".seam-layer");
    expect(seam?.textContent).toContain("±");
  });

  it("seam layer shows truncated hash with full hash in abbr title", () => {
    const container = document.createElement("div");
    mountReportView(container, makeModel("supported"));
    const abbr = container.querySelector(".seam-layer abbr");
    expect(abbr).not.toBeNull();
    // Full hash in title
    expect(abbr?.getAttribute("title")).toBe("a".repeat(64));
  });

  it("Abacus row shows no-hash note instead of a hash (Req 3.2)", () => {
    const container = document.createElement("div");
    const model: ReportModel = {
      auditId: "abacus-view-test",
      createdAt: "2024-10-15T00:00:00Z",
      originalText: "$50 → $4,890 = 9,680%",
      headline: {
        label: "Supported",
        counts: { supported: 1, partially_supported: 0, contradicted: 0, unverifiable: 0, source_error: 0 },
      },
      rows: [
        {
          subClaim: makeSubClaim("sc-01"),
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
    mountReportView(container, model);
    const seam = container.querySelector(".seam-layer__hash");
    // Should not contain an abbreviation (no hash)
    expect(seam?.querySelector("abbr")).toBeNull();
    // Should contain the null-reason text
    expect(seam?.textContent).toContain("local recomputation");
  });
});

describe("mountReportView — display notes (Req 3.3)", () => {
  it("renders display notes adjacent to the row", () => {
    const container = document.createElement("div");
    mountReportView(container, makeModel("supported", ["This is a test note."]));
    const notesList = container.querySelector(".report-row__notes");
    expect(notesList).not.toBeNull();
    expect(notesList?.textContent).toContain("This is a test note.");
  });

  it("renders no notes list when displayNotes is empty", () => {
    const container = document.createElement("div");
    mountReportView(container, makeModel("supported", []));
    const notesList = container.querySelector(".report-row__notes");
    expect(notesList).toBeNull();
  });
});

describe("mountReportView — destroy", () => {
  it("destroy function removes the rendered content", () => {
    const container = document.createElement("div");
    const destroy = mountReportView(container, makeModel());
    expect(container.querySelector(".boltseam-report")).not.toBeNull();
    destroy();
    expect(container.querySelector(".boltseam-report")).toBeNull();
  });
});

describe("mountReportView — sky ambiguous_place handling (Req 3.1)", () => {
  it("does not display proxy numeric values for ambiguous_place rows", () => {
    const container = document.createElement("div");
    const model: ReportModel = {
      auditId: "sky-ambiguous-test",
      createdAt: "2024-10-15T00:00:00Z",
      originalText: "It rained in Springfield that weekend",
      headline: {
        label: "Mostly unverifiable",
        counts: { supported: 0, partially_supported: 1, contradicted: 0, unverifiable: 0, source_error: 0 },
      },
      rows: [
        {
          subClaim: makeSubClaim("sc-01"),
          packet: {
            subClaimId: "sc-01",
            organ: "sky",
            verdict: "partially_supported",
            reason: "ambiguous_place",
            claimedValue: 0,  // proxy value from skyOrgan
            observedValue: 0, // proxy value from skyOrgan
            unit: "mm",
            tolerance: { kind: "absolute", value: 0, unit: "mm" },
            notes: [],
            provenance: {
              source: "Open-Meteo Geocoding API",
              requestUrl: "https://geocoding-api.open-meteo.com/v1/search?name=Springfield",
              fetchedAt: "2024-10-15T00:00:00Z",
              rawExcerpt: "Ambiguous place Springfield. Multiple candidates:\n  1. Springfield, IL\n  2. Springfield, MO",
              rawSha256: "b".repeat(64),
            },
          },
          displayNotes: [],
        },
      ],
      consistencyNotes: [],
    };
    mountReportView(container, model);

    // The "values" section should NOT show "0 mm" as claimed/observed
    // (those are proxy values, not real measurements)
    const valuesEl = container.querySelector(".report-row__values");
    expect(valuesEl).not.toBeNull();
    // The special no-numbers message should appear
    expect(valuesEl?.classList.contains("report-row__values--no-numbers")).toBe(true);
    // Should mention ambiguity
    expect(valuesEl?.textContent).toContain("ambiguous");
  });
});
