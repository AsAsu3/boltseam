/**
 * Integration tests for the full audit orchestration:
 * Frozen worklist → Router → Stitcher → ReportModel.
 *
 * Tests:
 * (a) The full flow from a frozen worklist (using the CONCEPT.md worked example)
 *     through Router with stub organs to a mounted ReportModel completes and renders rows.
 * (b) A sub-claim whose domain has no registered organ still yields an
 *     unverifiable row and the audit completes rather than hanging.
 *
 * Requirements: 1.1, 1.2, 1.3, 2.1
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { runAudit } from "../../src/auditOrchestrator.ts";
import type { Worklist } from "../../src/intake/types.ts";
import { DecompositionClient, FixtureProvider } from "../../src/intake/decompositionClient.ts";
import { extractArithmetic } from "../../src/intake/arithmeticExtractor.ts";
import type { StatusEvent } from "../../src/router/index.ts";

// ── Fixtures ──────────────────────────────────────────────────────────────

import krakenFixture from "../../src/fixtures/market/kraken-xbtusd-20241010.json";
import frankfurterFixture from "../../src/fixtures/fx/frankfurter-usd-jpy-20241010.json";
import nagerFixture from "../../src/fixtures/calendar/nager-us-2024.json";
import tokyoGeoFixture from "../../src/fixtures/sky/openmeteo-geocoding-tokyo.json";
import tokyoArchiveFixture from "../../src/fixtures/sky/openmeteo-archive-tokyo-20241012-20241013.json";

const KRAKEN_BODY = JSON.stringify(krakenFixture);
const FRANKFURTER_BODY = JSON.stringify(frankfurterFixture);
const NAGER_BODY = JSON.stringify(nagerFixture);
const TOKYO_GEO_BODY = JSON.stringify(tokyoGeoFixture);
const TOKYO_ARCHIVE_BODY = JSON.stringify(tokyoArchiveFixture);

// GitHub: 404 (repo not found — sub-claim has no owner/repo entity anyway)
const GITHUB_404 = JSON.stringify({ message: "Not Found" });

const CONCEPT_POST =
  "I turned $50 into $4,890 in 48 hours trading BTC last weekend. " +
  "That's a 9,680% gain. BTC was only $61,200 on Saturday Oct 10, " +
  "so in yen I was up about ¥9.4 million. The bot's repo hit 2,000 stars " +
  "in its first 3 days, BTW. And it never even rained in Tokyo that weekend, " +
  "so I traded from the park.";

const ANCHOR_DATE = "2024-10-15T00:00:00Z";

// ── Helpers ────────────────────────────────────────────────────────────────

async function buildConceptWorklist(): Promise<Worklist> {
  const client = new DecompositionClient(new FixtureProvider());
  const result = await client.decompose(CONCEPT_POST);
  if (!result.ok) throw new Error(`Decomposition failed: ${result.message}`);
  const subClaims = extractArithmetic(result.subClaims, CONCEPT_POST);
  return {
    auditId: "integ-audit-001",
    createdAt: ANCHOR_DATE,
    originalText: CONCEPT_POST,
    subClaims,
  };
}

function makeFetchStub(): ReturnType<typeof vi.fn> {
  return vi.fn().mockImplementation(async (url: string) => {
    const u = String(url);
    if (u.includes("kraken.com")) {
      return { ok: true, status: 200, text: async () => KRAKEN_BODY };
    }
    if (u.includes("binance.com")) {
      return { ok: false, status: 451, text: async () => "" };
    }
    if (u.includes("frankfurter")) {
      return { ok: true, status: 200, text: async () => FRANKFURTER_BODY };
    }
    if (u.includes("open.er-api.com")) {
      return { ok: false, status: 503, text: async () => "" };
    }
    if (u.includes("date.nager.at")) {
      return { ok: true, status: 200, text: async () => NAGER_BODY };
    }
    if (u.includes("geocoding-api.open-meteo.com")) {
      return { ok: true, status: 200, text: async () => TOKYO_GEO_BODY };
    }
    if (u.includes("archive-api.open-meteo.com")) {
      return { ok: true, status: 200, text: async () => TOKYO_ARCHIVE_BODY };
    }
    if (u.includes("api.github.com")) {
      return { ok: false, status: 404, text: async () => GITHUB_404 };
    }
    return { ok: false, status: 404, text: async () => "" };
  });
}

// ── Tests ──────────────────────────────────────────────────────────────────

describe("Audit orchestration — full pipeline", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("(a) completes the full flow from frozen worklist to ReportModel with 6 rows", async () => {
    vi.stubGlobal("fetch", makeFetchStub());
    const worklist = await buildConceptWorklist();

    const statusEvents: StatusEvent[] = [];
    const model = await runAudit(worklist, (event) => {
      statusEvents.push(event);
    });

    // The report model must contain exactly 6 rows
    expect(model.rows).toHaveLength(6);

    // Every row must have a sub-claim and a packet
    for (const row of model.rows) {
      expect(row.subClaim).toBeDefined();
      expect(row.packet).not.toBeNull();
    }

    // Status events: every sub-claim should have been queued, running, and done or error
    const subClaimIds = new Set(worklist.subClaims.map((sc) => sc.id));
    const receivedIds = new Set(statusEvents.map((e) => e.subClaimId));
    expect(receivedIds).toEqual(subClaimIds);

    // Every sub-claim should have at least one "done" or "source_error" event
    for (const id of subClaimIds) {
      const finalEvents = statusEvents.filter(
        (e) => e.subClaimId === id && (e.status === "done" || e.status === "source_error"),
      );
      expect(finalEvents.length).toBeGreaterThan(0);
    }

    // The model's original text must match the worklist
    expect(model.originalText).toBe(worklist.originalText);

    // The model must have a headline with counts
    expect(model.headline).toBeDefined();
    expect(model.headline.counts).toBeDefined();

    // The sum of headline counts must equal 6
    const { supported, partially_supported, contradicted, unverifiable, source_error } =
      model.headline.counts;
    expect(
      supported + partially_supported + contradicted + unverifiable + source_error,
    ).toBe(6);

    // The report model must have an audit ID matching the worklist
    expect(model.auditId).toBe(worklist.auditId);
  });

  it("(b) handles a sub-claim with an unregistered domain and completes the audit", async () => {
    vi.stubGlobal("fetch", makeFetchStub());
    const worklist = await buildConceptWorklist();

    // Modify one sub-claim to have an unregistered domain
    const modifiedWorklist: Worklist = {
      ...worklist,
      subClaims: worklist.subClaims.map((sc, index) =>
        index === 0
          ? { ...sc, domain: "unrouted" as const }
          : sc,
      ),
    };

    const statusEvents: StatusEvent[] = [];
    const model = await runAudit(modifiedWorklist, (event) => {
      statusEvents.push(event);
    });

    // The report model must still contain exactly 6 rows
    expect(model.rows).toHaveLength(6);

    // Find the row for the unregistered domain
    const unroutedRow = model.rows[0];
    expect(unroutedRow).toBeDefined();

    // The packet must exist and have verdict unverifiable with reason no_organ
    expect(unroutedRow!.packet).not.toBeNull();
    expect(unroutedRow!.packet!.verdict).toBe("unverifiable");
    expect(unroutedRow!.packet!.reason).toBe("no_organ");

    // The audit must have completed (all sub-claims have final status)
    const subClaimIds = new Set(modifiedWorklist.subClaims.map((sc) => sc.id));
    for (const id of subClaimIds) {
      const finalEvents = statusEvents.filter(
        (e) => e.subClaimId === id && (e.status === "done" || e.status === "source_error"),
      );
      expect(finalEvents.length).toBeGreaterThan(0);
    }

    // The sum of headline counts must still equal 6
    const { supported, partially_supported, contradicted, unverifiable, source_error } =
      model.headline.counts;
    expect(
      supported + partially_supported + contradicted + unverifiable + source_error,
    ).toBe(6);
  });

  it("completes the audit even when multiple sub-claims have unregistered domains", async () => {
    vi.stubGlobal("fetch", makeFetchStub());
    const worklist = await buildConceptWorklist();

    // Modify all sub-claims to have an unregistered domain
    const modifiedWorklist: Worklist = {
      ...worklist,
      subClaims: worklist.subClaims.map((sc) => ({
        ...sc,
        domain: "unrouted" as const,
      })),
    };

    const model = await runAudit(modifiedWorklist, () => {
      // No-op status callback
    });

    // The report model must still contain exactly 6 rows
    expect(model.rows).toHaveLength(6);

    // All rows must have unverifiable/no_organ packets
    for (const row of model.rows) {
      expect(row.packet).not.toBeNull();
      expect(row.packet!.verdict).toBe("unverifiable");
      expect(row.packet!.reason).toBe("no_organ");
    }

    // The headline label should be "Mostly unverifiable"
    expect(model.headline.label).toBe("Mostly unverifiable");

    // The sum of headline counts must equal 6
    const { supported, partially_supported, contradicted, unverifiable, source_error } =
      model.headline.counts;
    expect(
      supported + partially_supported + contradicted + unverifiable + source_error,
    ).toBe(6);
    expect(unverifiable).toBe(6);
  });

  it("arithmetic sub-claim (sc-01) is verified as supported", async () => {
    vi.stubGlobal("fetch", makeFetchStub());
    const worklist = await buildConceptWorklist();

    const model = await runAudit(worklist, () => {
      // No-op status callback
    });

    // Find sc-01 (arithmetic)
    const arithRow = model.rows.find((r) => r.subClaim.id === "sc-01");
    expect(arithRow).toBeDefined();
    expect(arithRow!.packet).not.toBeNull();
    expect(arithRow!.packet!.verdict).toBe("supported");
    expect(arithRow!.packet!.organ).toBe("abacus");
  });

  it("weather sub-claim (sc-06) is verified as contradicted", async () => {
    vi.stubGlobal("fetch", makeFetchStub());
    const worklist = await buildConceptWorklist();

    const model = await runAudit(worklist, () => {
      // No-op status callback
    });

    // Find sc-06 (weather)
    const weatherRow = model.rows.find((r) => r.subClaim.id === "sc-06");
    expect(weatherRow).toBeDefined();
    expect(weatherRow!.packet).not.toBeNull();
    expect(weatherRow!.packet!.verdict).toBe("contradicted");
    expect(weatherRow!.packet!.organ).toBe("sky");
  });

  it("date sub-claim (sc-02) resolves 'last weekend' and is supported", async () => {
    vi.stubGlobal("fetch", makeFetchStub());
    const worklist = await buildConceptWorklist();

    const model = await runAudit(worklist, () => {
      // No-op status callback
    });

    // Find sc-02 (date, dateExpr "last weekend" -> 2024-10-12 at the anchor)
    const dateRow = model.rows.find((r) => r.subClaim.id === "sc-02");
    expect(dateRow).toBeDefined();
    expect(dateRow!.packet).not.toBeNull();
    expect(dateRow!.packet!.reason).not.toBe("unknown_date");
    expect(dateRow!.packet!.verdict).toBe("supported");
    expect(dateRow!.packet!.organ).toBe("calendar");
  });

  it("price sub-claim (sc-03) resolves 'Saturday Oct 10' against the Kraken fixture", async () => {
    vi.stubGlobal("fetch", makeFetchStub());
    const worklist = await buildConceptWorklist();

    const model = await runAudit(worklist, () => {
      // No-op status callback
    });

    // Find sc-03 (price, dateExpr "Saturday Oct 10" -> 2024-10-10;
    // fixture close 61350 vs claimed 61200 is within tolerance)
    const priceRow = model.rows.find((r) => r.subClaim.id === "sc-03");
    expect(priceRow).toBeDefined();
    expect(priceRow!.packet).not.toBeNull();
    expect(priceRow!.packet!.reason).not.toBe("unknown_date");
    expect(priceRow!.packet!.verdict).toBe("supported");
    expect(priceRow!.packet!.organ).toBe("market");
  });

  it("fx sub-claim (sc-04) resolves 'Saturday Oct 10' and is contradicted by the fixture rate", async () => {
    vi.stubGlobal("fetch", makeFetchStub());
    const worklist = await buildConceptWorklist();

    const model = await runAudit(worklist, () => {
      // No-op status callback
    });

    // Find sc-04 (fx, dateExpr "Saturday Oct 10" -> 2024-10-10;
    // 61200 USD x 148.97 JPY = ~9.12M JPY vs claimed 9.4M JPY)
    const fxRow = model.rows.find((r) => r.subClaim.id === "sc-04");
    expect(fxRow).toBeDefined();
    expect(fxRow!.packet).not.toBeNull();
    expect(fxRow!.packet!.reason).not.toBe("unknown_date");
    expect(fxRow!.packet!.verdict).toBe("contradicted");
    expect(fxRow!.packet!.organ).toBe("fx");
  });

  it("repo sub-claim (sc-05) is unverifiable due to missing repo entity", async () => {
    vi.stubGlobal("fetch", makeFetchStub());
    const worklist = await buildConceptWorklist();

    const model = await runAudit(worklist, () => {
      // No-op status callback
    });

    // Find sc-05 (repo)
    const repoRow = model.rows.find((r) => r.subClaim.id === "sc-05");
    expect(repoRow).toBeDefined();
    expect(repoRow!.packet).not.toBeNull();
    expect(repoRow!.packet!.verdict).toBe("unverifiable");
    expect(repoRow!.packet!.organ).toBe("repo");
  });
});
