/**
 * Property-based and unit tests for the Stitcher.
 *
 * Properties (Requirements 1.4, 2.1):
 * (a) Row count equals worklist sub-claim count.
 * (b) Every numeric value in the ReportModel came from the inputs.
 * (c) Headline counts sum to the row count.
 * (d) The mixture label matches the published rule.
 *
 * Requirements: 1.4, 2.1, 3.2, 4.2
 */

import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import { stitch } from "../../src/stitcher/stitcher.ts";
import { deriveMixtureLabel, countVerdicts } from "../../src/stitcher/mixtureLabel.ts";
import type { Worklist, SubClaim } from "../../src/intake/types.ts";
import type { EvidencePacket, Verdict } from "../../src/organs/contract/types.ts";

// ── Arbitraries ────────────────────────────────────────────────────────────

const verdictArb = fc.constantFrom<Verdict>(
  "supported",
  "contradicted",
  "partially_supported",
  "unverifiable",
  "source_error",
);

function makeSubClaim(id: string, span: [number, number] = [0, 10]): SubClaim {
  return {
    id,
    span,
    text: "test sub-claim",
    domain: "price",
    statedValue: 100,
    unit: "USD",
    entities: {},
    dateExpr: null,
    arithmeticOperands: null,
    unroutedReason: null,
    userEdited: false,
    originalExtraction: null,
  };
}

function makeWorklist(n: number): Worklist {
  return {
    auditId: "test-audit",
    createdAt: "2024-10-15T00:00:00Z",
    originalText: "some claim text here with enough characters",
    subClaims: Array.from({ length: n }, (_, i) => makeSubClaim(`sc-${i + 1}`)),
  };
}

function makePacket(
  subClaimId: string,
  verdict: Verdict,
  claimedValue = 100,
  observedValue = 100,
): EvidencePacket {
  const needsValues =
    verdict === "supported" ||
    verdict === "contradicted" ||
    verdict === "partially_supported";
  return {
    subClaimId,
    organ: "market",
    verdict,
    reason: verdict === "unverifiable" || verdict === "source_error" ? "timeout" : null,
    claimedValue: needsValues ? claimedValue : null,
    observedValue: needsValues ? observedValue : null,
    unit: "USD",
    tolerance: needsValues ? { kind: "relative", value: 0.005 } : null,
    notes: [],
    provenance: {
      source: "Test source",
      requestUrl: "https://example.com/api",
      fetchedAt: "2024-10-15T12:00:00Z",
      rawExcerpt: "test raw excerpt",
      rawSha256: "abc123def456" + "0".repeat(52),
    },
  };
}

// ── Unit tests ─────────────────────────────────────────────────────────────

describe("stitch — row order and completeness", () => {
  it("produces one row per sub-claim, in original text order", () => {
    const worklist = makeWorklist(3);
    const packets = worklist.subClaims.map((sc) =>
      makePacket(sc.id, "supported"),
    );
    const model = stitch(worklist, packets);

    expect(model.rows).toHaveLength(3);
    expect(model.rows.map((r) => r.subClaim.id)).toEqual(["sc-1", "sc-2", "sc-3"]);
  });

  it("missing packet renders as unverifiable row (Req 1.3)", () => {
    const worklist = makeWorklist(2);
    // Only provide packet for sc-1; sc-2 is missing
    const packets = [makePacket("sc-1", "supported")];
    const model = stitch(worklist, packets);

    expect(model.rows).toHaveLength(2);
    const row2 = model.rows.find((r) => r.subClaim.id === "sc-2");
    expect(row2).toBeDefined();
    // null packet means the stitcher treats it as unverifiable in the headline
    expect(row2!.packet).toBeNull();
  });

  it("headline counts null-packet rows as unverifiable", () => {
    const worklist = makeWorklist(1);
    const model = stitch(worklist, []); // no packets at all
    expect(model.headline.counts.unverifiable).toBe(1);
    expect(model.headline.label).toBe("Mostly unverifiable");
  });

  it("carries auditId and createdAt from worklist unchanged", () => {
    const worklist = makeWorklist(1);
    const model = stitch(worklist, [makePacket("sc-1", "supported")]);
    expect(model.auditId).toBe("test-audit");
    expect(model.createdAt).toBe("2024-10-15T00:00:00Z");
  });

  it("carries originalText unchanged", () => {
    const worklist = makeWorklist(1);
    const model = stitch(worklist, [makePacket("sc-1", "supported")]);
    expect(model.originalText).toBe(worklist.originalText);
  });
});

describe("headline counts", () => {
  it("counts each verdict correctly across 5 rows", () => {
    const worklist = makeWorklist(5);
    const verdicts: Verdict[] = [
      "supported",
      "partially_supported",
      "contradicted",
      "unverifiable",
      "source_error",
    ];
    const packets = worklist.subClaims.map((sc, i) =>
      makePacket(sc.id, verdicts[i]!),
    );
    const model = stitch(worklist, packets);
    expect(model.headline.counts).toEqual({
      supported: 1,
      partially_supported: 1,
      contradicted: 1,
      unverifiable: 1,
      source_error: 1,
    });
  });

  it("headline counts sum to total row count", () => {
    const worklist = makeWorklist(4);
    const packets = worklist.subClaims.map((sc) =>
      makePacket(sc.id, "supported"),
    );
    const model = stitch(worklist, packets);
    const { supported, partially_supported, contradicted, unverifiable, source_error } =
      model.headline.counts;
    expect(
      supported + partially_supported + contradicted + unverifiable + source_error,
    ).toBe(4);
  });
});

// ── Mixture-label unit tests ────────────────────────────────────────────────

describe("deriveMixtureLabel", () => {
  it("Could not audit when only source_error and nothing settled", () => {
    expect(
      deriveMixtureLabel({
        supported: 0, partially_supported: 0, contradicted: 0, unverifiable: 0, source_error: 2,
      }),
    ).toBe("Could not audit");
  });

  it("Could not audit when total = 0", () => {
    expect(
      deriveMixtureLabel({
        supported: 0, partially_supported: 0, contradicted: 0, unverifiable: 0, source_error: 0,
      }),
    ).toBe("Could not audit");
  });

  it("Supported when all supported", () => {
    expect(
      deriveMixtureLabel({
        supported: 3, partially_supported: 0, contradicted: 0, unverifiable: 0, source_error: 0,
      }),
    ).toBe("Supported");
  });

  it("Mostly supported when all partially_supported", () => {
    expect(
      deriveMixtureLabel({
        supported: 0, partially_supported: 3, contradicted: 0, unverifiable: 0, source_error: 0,
      }),
    ).toBe("Mostly supported");
  });

  it("Supported when mix of supported and partially_supported", () => {
    expect(
      deriveMixtureLabel({
        supported: 2, partially_supported: 1, contradicted: 0, unverifiable: 0, source_error: 0,
      }),
    ).toBe("Supported");
  });

  it("Contradicted when all contradicted", () => {
    expect(
      deriveMixtureLabel({
        supported: 0, partially_supported: 0, contradicted: 4, unverifiable: 0, source_error: 0,
      }),
    ).toBe("Contradicted");
  });

  it("Mostly unverifiable when unverifiable is strict majority", () => {
    expect(
      deriveMixtureLabel({
        supported: 1, partially_supported: 0, contradicted: 1, unverifiable: 5, source_error: 0,
      }),
    ).toBe("Mostly unverifiable");
  });

  it("Mixed for 1-supported + 1-partially + 3-contradicted + 1-unverifiable (CONCEPT.md)", () => {
    expect(
      deriveMixtureLabel({
        supported: 1, partially_supported: 1, contradicted: 3, unverifiable: 1, source_error: 0,
      }),
    ).toBe("Mixed");
  });

  it("Mixed when unverifiable is exactly half (not a strict majority)", () => {
    expect(
      deriveMixtureLabel({
        supported: 2, partially_supported: 0, contradicted: 0, unverifiable: 2, source_error: 0,
      }),
    ).toBe("Mixed");
  });
});

// ── Property-based tests ───────────────────────────────────────────────────

describe("stitcher properties", () => {
  it("prop: row count equals worklist sub-claim count", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 10 }),
        (n) => {
          const worklist = makeWorklist(n);
          const packets = worklist.subClaims.map((sc) =>
            makePacket(sc.id, "supported"),
          );
          const model = stitch(worklist, packets);
          return model.rows.length === n;
        },
      ),
    );
  });

  it("prop: headline counts sum to row count", () => {
    fc.assert(
      fc.property(
        fc.array(verdictArb, { minLength: 1, maxLength: 10 }),
        (verdicts) => {
          const worklist = makeWorklist(verdicts.length);
          const packets = worklist.subClaims.map((sc, i) =>
            makePacket(sc.id, verdicts[i]!),
          );
          const model = stitch(worklist, packets);
          const { supported, partially_supported, contradicted, unverifiable, source_error } =
            model.headline.counts;
          return (
            supported + partially_supported + contradicted + unverifiable + source_error ===
            verdicts.length
          );
        },
      ),
    );
  });

  it("prop: label matches the published rule independently computed", () => {
    fc.assert(
      fc.property(
        fc.array(verdictArb, { minLength: 1, maxLength: 10 }),
        (verdicts) => {
          const worklist = makeWorklist(verdicts.length);
          const packets = worklist.subClaims.map((sc, i) =>
            makePacket(sc.id, verdicts[i]!),
          );
          const model = stitch(worklist, packets);
          // Re-derive label independently from the counts
          const counts = countVerdicts(verdicts);
          const expected = deriveMixtureLabel(counts);
          return model.headline.label === expected;
        },
      ),
    );
  });

  it("prop: every row's packet subClaimId matches the sub-claim id", () => {
    fc.assert(
      fc.property(
        fc.array(verdictArb, { minLength: 1, maxLength: 8 }),
        (verdicts) => {
          const worklist = makeWorklist(verdicts.length);
          const packets = worklist.subClaims.map((sc, i) =>
            makePacket(sc.id, verdicts[i]!),
          );
          const model = stitch(worklist, packets);
          return model.rows.every(
            (r) => r.packet === null || r.packet.subClaimId === r.subClaim.id,
          );
        },
      ),
    );
  });

  it("prop: no-untraced-values — numeric values in model rows are from inputs", () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            verdict: verdictArb,
            claimed: fc.double({ min: 0, max: 1e6, noNaN: true }),
            observed: fc.double({ min: 0, max: 1e6, noNaN: true }),
          }),
          { minLength: 1, maxLength: 6 },
        ),
        (inputs) => {
          const worklist = makeWorklist(inputs.length);
          const packets = worklist.subClaims.map((sc, i) =>
            makePacket(sc.id, inputs[i]!.verdict, inputs[i]!.claimed, inputs[i]!.observed),
          );
          const model = stitch(worklist, packets);

          // Build a set of all numeric values present in inputs
          const allowedValues = new Set<number>();
          for (const inp of inputs) {
            allowedValues.add(inp.claimed);
            allowedValues.add(inp.observed);
          }
          // Also allow the sub-claim statedValue (which is 100 in makeSubClaim)
          allowedValues.add(100);
          // Allow 0 and 1 (sentinel / boundary values the stitcher may use)
          allowedValues.add(0);
          allowedValues.add(1);

          for (const row of model.rows) {
            const p = row.packet;
            if (!p) continue;
            if (p.claimedValue !== null && !allowedValues.has(p.claimedValue)) {
              return false;
            }
            if (p.observedValue !== null && !allowedValues.has(p.observedValue)) {
              return false;
            }
          }
          return true;
        },
      ),
    );
  });
});
