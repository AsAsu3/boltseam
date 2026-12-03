/**
 * Contract tests for the Sky Organ.
 *
 * All tests run against recorded API fixtures — no live network calls.
 * Fixtures: src/fixtures/sky/
 *
 * Tests cover:
 *   - Packet completeness (all required fields, valid structure)
 *   - Place resolution: single result, no result, ambiguous results
 *   - Rain claims: dry range → supported; wet day in "no rain" range → contradicted
 *   - Boundary: exactly 0 mm → dry day; >0 mm → rain day
 *   - Rain claim with assertion of rain: wet day → supported; dry → contradicted
 *   - Temperature claims: max, min, mean aggregates; 1°C tolerance
 *   - Hour-precision: partially_supported/hourly_not_available, daily values printed
 *   - Coverage refusals: future date, pre-archive date
 *   - Both provenance entries in packet
 *   - Cache reuse (geocoding and archive)
 *   - Golden worked-example: Tokyo that weekend → contradicted (3.2mm on Oct 13)
 *
 * Requirements: 1.1–1.4, 2.1–2.5, 3.1–3.4, 4.1–4.3, 5.1–5.3, 6.1–6.3
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { SkyOrgan } from "../../../src/organs/sky/skyOrgan.ts";
import { SessionCache } from "../../../src/organs/contract/sessionCache.ts";
import { validatePacket } from "../../../src/organs/contract/packetValidator.ts";
import type { SubClaim } from "../../../src/intake/types.ts";

// ── Fixtures ───────────────────────────────────────────────────────────────

import tokyoGeoFixture from "../../../src/fixtures/sky/openmeteo-geocoding-tokyo.json";
import noResultGeoFixture from "../../../src/fixtures/sky/openmeteo-geocoding-noresult.json";
import ambiguousGeoFixture from "../../../src/fixtures/sky/openmeteo-geocoding-ambiguous.json";
import tokyoArchiveFixture from "../../../src/fixtures/sky/openmeteo-archive-tokyo-20241012-20241013.json";
import dryArchiveFixture from "../../../src/fixtures/sky/openmeteo-archive-dry-20241001-20241003.json";
import hotArchiveFixture from "../../../src/fixtures/sky/openmeteo-archive-hot-20240801.json";

const TOKYO_GEO_BODY = JSON.stringify(tokyoGeoFixture);
const NO_RESULT_GEO_BODY = JSON.stringify(noResultGeoFixture);
const AMBIGUOUS_GEO_BODY = JSON.stringify(ambiguousGeoFixture);
const TOKYO_ARCHIVE_BODY = JSON.stringify(tokyoArchiveFixture);
const DRY_ARCHIVE_BODY = JSON.stringify(dryArchiveFixture);
const HOT_ARCHIVE_BODY = JSON.stringify(hotArchiveFixture);

// Anchor date: Monday 2024-10-15 → "last weekend" = Oct 12 (Sat) – Oct 13 (Sun)
const ANCHOR = "2024-10-15T00:00:00Z";

// ── Helper builders ────────────────────────────────────────────────────────

function weatherSubClaim(overrides: Partial<SubClaim> = {}): SubClaim {
  return {
    id: "sc-06",
    span: [242, 296],
    text: "it never even rained in Tokyo that weekend",
    domain: "weather",
    statedValue: 0,
    unit: "mm",
    entities: { city: "Tokyo" },
    dateExpr: "that weekend",
    arithmeticOperands: null,
    unroutedReason: null,
    userEdited: false,
    originalExtraction: null,
    ...overrides,
  };
}

function makeCtx(anchorDate: string = ANCHOR) {
  const cache = new SessionCache();
  const controller = new AbortController();
  return { cache, signal: controller.signal, anchorDate };
}

/** Returns a fetch mock that routes by URL prefix to the given bodies. */
function routingFetch(geoBody: string, archiveBody: string) {
  return vi.fn().mockImplementation(async (url: string) => {
    const urlStr = String(url);
    if (urlStr.includes("geocoding-api.open-meteo.com")) {
      return { ok: true, status: 200, text: async () => geoBody };
    }
    if (urlStr.includes("archive-api.open-meteo.com")) {
      return { ok: true, status: 200, text: async () => archiveBody };
    }
    return { ok: false, status: 404, text: async () => "" };
  });
}

function failFetch(status: number) {
  return vi.fn().mockImplementation(async () => ({
    ok: false,
    status,
    text: async () => "",
  }));
}

// ── Packet completeness ────────────────────────────────────────────────────

describe("SkyOrgan — packet completeness", () => {
  let organ: SkyOrgan;

  beforeEach(() => {
    organ = new SkyOrgan();
    vi.restoreAllMocks();
  });

  it("produces a structurally valid packet for the golden Tokyo claim", async () => {
    const ctx = makeCtx();
    vi.stubGlobal("fetch", routingFetch(TOKYO_GEO_BODY, TOKYO_ARCHIVE_BODY));

    const packet = await organ.verify(weatherSubClaim(), ctx);
    const errors = validatePacket(packet);
    expect(errors, "validation errors: " + JSON.stringify(errors)).toHaveLength(0);
  });

  it("sets organ = 'sky'", async () => {
    const ctx = makeCtx();
    vi.stubGlobal("fetch", routingFetch(TOKYO_GEO_BODY, TOKYO_ARCHIVE_BODY));

    const packet = await organ.verify(weatherSubClaim(), ctx);
    expect(packet.organ).toBe("sky");
  });

  it("includes provenance.source referencing Open-Meteo", async () => {
    const ctx = makeCtx();
    vi.stubGlobal("fetch", routingFetch(TOKYO_GEO_BODY, TOKYO_ARCHIVE_BODY));

    const packet = await organ.verify(weatherSubClaim(), ctx);
    expect(packet.provenance.source.toLowerCase()).toContain("open-meteo");
  });

  it("includes a rawSha256 hex string for a successful fetch", async () => {
    const ctx = makeCtx();
    vi.stubGlobal("fetch", routingFetch(TOKYO_GEO_BODY, TOKYO_ARCHIVE_BODY));

    const packet = await organ.verify(weatherSubClaim(), ctx);
    expect(packet.provenance.rawSha256).toMatch(/^[0-9a-f]{64}$/);
  });

  it("includes provenance.requestUrl containing archive-api.open-meteo.com", async () => {
    const ctx = makeCtx();
    vi.stubGlobal("fetch", routingFetch(TOKYO_GEO_BODY, TOKYO_ARCHIVE_BODY));

    const packet = await organ.verify(weatherSubClaim(), ctx);
    expect(packet.provenance.requestUrl).toContain("archive-api.open-meteo.com");
  });

  it("rawExcerpt contains both geocoding and archive sections (Req 6.1)", async () => {
    const ctx = makeCtx();
    vi.stubGlobal("fetch", routingFetch(TOKYO_GEO_BODY, TOKYO_ARCHIVE_BODY));

    const packet = await organ.verify(weatherSubClaim(), ctx);
    const excerpt = packet.provenance.rawExcerpt.toLowerCase();
    expect(excerpt).toContain("geocoding");
    expect(excerpt).toContain("archive");
  });

  it("rawExcerpt mentions the resolved place coordinates (Req 1.1)", async () => {
    const ctx = makeCtx();
    vi.stubGlobal("fetch", routingFetch(TOKYO_GEO_BODY, TOKYO_ARCHIVE_BODY));

    const packet = await organ.verify(weatherSubClaim(), ctx);
    // Tokyo lat=35.6895, lon=139.6917
    expect(packet.provenance.rawExcerpt).toContain("35.6895");
    expect(packet.provenance.rawExcerpt).toContain("139.6917");
  });

  it("rawExcerpt mentions GMT timezone note (Req 6.3 — no silent timezone shift)", async () => {
    const ctx = makeCtx();
    vi.stubGlobal("fetch", routingFetch(TOKYO_GEO_BODY, TOKYO_ARCHIVE_BODY));

    const packet = await organ.verify(weatherSubClaim(), ctx);
    expect(packet.provenance.rawExcerpt.toLowerCase()).toContain("gmt");
  });
});

// ── Golden worked example (CONCEPT.md sc-06) ─────────────────────────────

describe("SkyOrgan — CONCEPT.md golden fixture (sc-06 Tokyo that weekend)", () => {
  it("returns 'contradicted' — Oct 13 had 3.2mm precipitation", async () => {
    const organ = new SkyOrgan();
    vi.restoreAllMocks();
    const ctx = makeCtx();
    vi.stubGlobal("fetch", routingFetch(TOKYO_GEO_BODY, TOKYO_ARCHIVE_BODY));

    // The CONCEPT.md sc-06: "it never even rained in Tokyo that weekend"
    // anchor=2024-10-15 → weekend = Oct 12–13; Oct 13 has 3.2mm
    const packet = await organ.verify(weatherSubClaim(), ctx);
    expect(packet.verdict).toBe("contradicted");
    expect(packet.organ).toBe("sky");

    const errors = validatePacket(packet);
    expect(errors).toHaveLength(0);
  });

  it("names the wet day in the rawExcerpt", async () => {
    const organ = new SkyOrgan();
    vi.restoreAllMocks();
    const ctx = makeCtx();
    vi.stubGlobal("fetch", routingFetch(TOKYO_GEO_BODY, TOKYO_ARCHIVE_BODY));

    const packet = await organ.verify(weatherSubClaim(), ctx);
    // Oct 13 is the wet day (3.2mm)
    expect(packet.provenance.rawExcerpt).toContain("2024-10-13");
    expect(packet.provenance.rawExcerpt).toContain("3.2");
  });

  it("prints all days' precipitation values in the rawExcerpt (Req 2.1)", async () => {
    const organ = new SkyOrgan();
    vi.restoreAllMocks();
    const ctx = makeCtx();
    vi.stubGlobal("fetch", routingFetch(TOKYO_GEO_BODY, TOKYO_ARCHIVE_BODY));

    const packet = await organ.verify(weatherSubClaim(), ctx);
    // Both days should appear
    expect(packet.provenance.rawExcerpt).toContain("2024-10-12");
    expect(packet.provenance.rawExcerpt).toContain("2024-10-13");
  });
});

// ── Rain claims: dry range → supported ────────────────────────────────────

describe("SkyOrgan — rain claims: dry range", () => {
  let organ: SkyOrgan;

  beforeEach(() => {
    organ = new SkyOrgan();
    vi.restoreAllMocks();
  });

  it("returns 'supported' when all days are dry and claim asserts no rain (Req 2.4)", async () => {
    const ctx = makeCtx("2024-10-15T00:00:00Z");
    vi.stubGlobal("fetch", routingFetch(TOKYO_GEO_BODY, DRY_ARCHIVE_BODY));

    const sc = weatherSubClaim({
      text: "it never rained in Tokyo Oct 1–3",
      entities: { city: "Tokyo" },
      dateExpr: "2024-10-01/2024-10-03",
      statedValue: 0,
      unit: "mm",
    });

    const packet = await organ.verify(sc, ctx);
    expect(packet.verdict).toBe("supported");

    const errors = validatePacket(packet);
    expect(errors).toHaveLength(0);
  });

  it("prints each day's precipitation value (Req 2.1)", async () => {
    const ctx = makeCtx("2024-10-15T00:00:00Z");
    vi.stubGlobal("fetch", routingFetch(TOKYO_GEO_BODY, DRY_ARCHIVE_BODY));

    const sc = weatherSubClaim({
      text: "it never rained in Tokyo Oct 1–3",
      entities: { city: "Tokyo" },
      dateExpr: "2024-10-01/2024-10-03",
    });

    const packet = await organ.verify(sc, ctx);
    expect(packet.provenance.rawExcerpt).toContain("2024-10-01");
    expect(packet.provenance.rawExcerpt).toContain("2024-10-02");
    expect(packet.provenance.rawExcerpt).toContain("2024-10-03");
  });
});

// ── Rain boundary test: exactly 0 mm ──────────────────────────────────────

describe("SkyOrgan — rain boundary: 0 mm is dry (Req 2.2)", () => {
  it("treats exactly 0 mm as a dry day (not a rain day)", async () => {
    const organ = new SkyOrgan();
    vi.restoreAllMocks();

    // Dry archive: all three days have 0.0mm
    const ctx = makeCtx("2024-10-15T00:00:00Z");
    vi.stubGlobal("fetch", routingFetch(TOKYO_GEO_BODY, DRY_ARCHIVE_BODY));

    const sc = weatherSubClaim({
      text: "it never rained that week",
      entities: { city: "Tokyo" },
      dateExpr: "2024-10-01/2024-10-03",
      statedValue: 0,
      unit: "mm",
    });

    const packet = await organ.verify(sc, ctx);
    // All 0.0mm → supported (no rain day)
    expect(packet.verdict).toBe("supported");
  });

  it("treats any value > 0 mm as a rain day (not dry)", async () => {
    const organ = new SkyOrgan();
    vi.restoreAllMocks();

    // Tokyo archive: Oct 13 has 3.2mm > 0
    const ctx = makeCtx();
    vi.stubGlobal("fetch", routingFetch(TOKYO_GEO_BODY, TOKYO_ARCHIVE_BODY));

    const sc = weatherSubClaim({
      text: "it never even rained in Tokyo that weekend",
      statedValue: 0,
      unit: "mm",
    });

    const packet = await organ.verify(sc, ctx);
    // Oct 13 has 3.2mm → contradicted
    expect(packet.verdict).toBe("contradicted");
  });
});

// ── Rain claim asserting rain ──────────────────────────────────────────────

describe("SkyOrgan — rain claim: asserting rain happened (Req 2.5)", () => {
  let organ: SkyOrgan;

  beforeEach(() => {
    organ = new SkyOrgan();
    vi.restoreAllMocks();
  });

  it("returns 'supported' when rain is asserted and a wet day is found", async () => {
    const ctx = makeCtx();
    vi.stubGlobal("fetch", routingFetch(TOKYO_GEO_BODY, TOKYO_ARCHIVE_BODY));

    // Positive claim: "it rained in Tokyo that weekend" → statedValue > 0 or noRain="false"
    const sc = weatherSubClaim({
      text: "it rained in Tokyo that weekend",
      entities: { city: "Tokyo", noRain: "false" },
      statedValue: null,
      unit: "mm",
    });

    const packet = await organ.verify(sc, ctx);
    expect(packet.verdict).toBe("supported");
  });

  it("returns 'contradicted' when rain is asserted but all days are dry", async () => {
    const ctx = makeCtx("2024-10-15T00:00:00Z");
    vi.stubGlobal("fetch", routingFetch(TOKYO_GEO_BODY, DRY_ARCHIVE_BODY));

    const sc = weatherSubClaim({
      text: "it rained in Tokyo on Oct 1",
      entities: { city: "Tokyo", noRain: "false" },
      dateExpr: "2024-10-01/2024-10-03",
      statedValue: null,
      unit: "mm",
    });

    const packet = await organ.verify(sc, ctx);
    expect(packet.verdict).toBe("contradicted");
  });
});

// ── Temperature claims ────────────────────────────────────────────────────

describe("SkyOrgan — temperature claims (Req 3)", () => {
  let organ: SkyOrgan;

  beforeEach(() => {
    organ = new SkyOrgan();
    vi.restoreAllMocks();
  });

  it("returns 'supported' for a heat claim within 1°C of observed maximum (Req 3.1, 3.3)", async () => {
    // HOT fixture: max=36.8°C. Claim: 37°C (within 1°C)
    const ctx = makeCtx("2024-10-15T00:00:00Z");
    vi.stubGlobal("fetch", routingFetch(TOKYO_GEO_BODY, HOT_ARCHIVE_BODY));

    const sc = weatherSubClaim({
      text: "it reached 37 degrees in Tokyo on Aug 1",
      entities: { city: "Tokyo", claimType: "temperature" },
      dateExpr: "2024-08-01",
      statedValue: 37,
      unit: "°C",
    });

    const packet = await organ.verify(sc, ctx);
    expect(packet.verdict).toBe("supported");
    expect(packet.tolerance).toEqual({ kind: "absolute", value: 1, unit: "°C" });

    const errors = validatePacket(packet);
    expect(errors).toHaveLength(0);
  });

  it("returns 'contradicted' when temperature differs by more than 1°C (Req 3.3)", async () => {
    // HOT fixture: max=36.8°C. Claim: 30°C (6.8°C off — contradicted)
    const ctx = makeCtx("2024-10-15T00:00:00Z");
    vi.stubGlobal("fetch", routingFetch(TOKYO_GEO_BODY, HOT_ARCHIVE_BODY));

    const sc = weatherSubClaim({
      text: "it was 30 degrees in Tokyo on Aug 1",
      entities: { city: "Tokyo", claimType: "temperature" },
      dateExpr: "2024-08-01",
      statedValue: 30,
      unit: "°C",
    });

    const packet = await organ.verify(sc, ctx);
    expect(packet.verdict).toBe("contradicted");
  });

  it("selects daily minimum for cold/low-wording claim (Req 3.1–3.2)", async () => {
    // HOT fixture: min=27.2°C. Cold claim: "dropped to 27°C"
    const ctx = makeCtx("2024-10-15T00:00:00Z");
    vi.stubGlobal("fetch", routingFetch(TOKYO_GEO_BODY, HOT_ARCHIVE_BODY));

    const sc = weatherSubClaim({
      text: "it dropped to 27 degrees in Tokyo on Aug 1",
      entities: { city: "Tokyo", claimType: "temperature" },
      dateExpr: "2024-08-01",
      statedValue: 27,
      unit: "°C",
    });

    const packet = await organ.verify(sc, ctx);
    // min=27.2, claim=27 → diff=0.2°C, within 1°C → supported
    expect(packet.verdict).toBe("supported");
    // rawExcerpt should mention "minimum"
    expect(packet.provenance.rawExcerpt.toLowerCase()).toContain("min");
    // observed should be the minimum
    expect(packet.observedValue).toBe(27.2);
  });

  it("selects daily mean for 'averaged' wording (Req 3.1)", async () => {
    // HOT fixture: mean=32.0°C. Claim: averaged 32°C
    const ctx = makeCtx("2024-10-15T00:00:00Z");
    vi.stubGlobal("fetch", routingFetch(TOKYO_GEO_BODY, HOT_ARCHIVE_BODY));

    const sc = weatherSubClaim({
      text: "Tokyo averaged 32 degrees on Aug 1",
      entities: { city: "Tokyo", claimType: "temperature" },
      dateExpr: "2024-08-01",
      statedValue: 32,
      unit: "°C",
    });

    const packet = await organ.verify(sc, ctx);
    expect(packet.verdict).toBe("supported");
    expect(packet.observedValue).toBe(32.0);
    // rawExcerpt should mention "mean"
    expect(packet.provenance.rawExcerpt.toLowerCase()).toContain("mean");
  });

  it("prints the temperature unit (°C) and date in the rawExcerpt (Req 3.4)", async () => {
    const ctx = makeCtx("2024-10-15T00:00:00Z");
    vi.stubGlobal("fetch", routingFetch(TOKYO_GEO_BODY, HOT_ARCHIVE_BODY));

    const sc = weatherSubClaim({
      text: "it reached 37 degrees in Tokyo on Aug 1",
      entities: { city: "Tokyo", claimType: "temperature" },
      dateExpr: "2024-08-01",
      statedValue: 37,
      unit: "°C",
    });

    const packet = await organ.verify(sc, ctx);
    expect(packet.provenance.rawExcerpt).toContain("°C");
    expect(packet.provenance.rawExcerpt).toContain("2024-08-01");
  });
});

// ── Hour-precision refusal (Req 4) ────────────────────────────────────────

describe("SkyOrgan — hour-precision claims (Req 4)", () => {
  let organ: SkyOrgan;

  beforeEach(() => {
    organ = new SkyOrgan();
    vi.restoreAllMocks();
  });

  it("returns at most partially_supported/hourly_not_available for a specific-hour rain claim (Req 4.1)", async () => {
    const ctx = makeCtx();
    vi.stubGlobal("fetch", routingFetch(TOKYO_GEO_BODY, TOKYO_ARCHIVE_BODY));

    const sc = weatherSubClaim({
      text: "it rained in Tokyo at 3pm that Saturday",
      entities: { city: "Tokyo", hour: "15" },
      dateExpr: "that weekend",
    });

    const packet = await organ.verify(sc, ctx);
    expect(packet.verdict).toBe("partially_supported");
    expect(packet.reason).toBe("hourly_not_available");

    const errors = validatePacket(packet);
    expect(errors).toHaveLength(0);
  });

  it("still prints daily values in the rawExcerpt (Req 4.2 — no interpolation)", async () => {
    const ctx = makeCtx();
    vi.stubGlobal("fetch", routingFetch(TOKYO_GEO_BODY, TOKYO_ARCHIVE_BODY));

    const sc = weatherSubClaim({
      text: "it rained at 3pm in Tokyo that weekend",
      entities: { city: "Tokyo", hour: "15" },
      dateExpr: "that weekend",
    });

    const packet = await organ.verify(sc, ctx);
    // Daily values should be printed
    expect(packet.provenance.rawExcerpt).toContain("2024-10-12");
    expect(packet.provenance.rawExcerpt).toContain("2024-10-13");
    // No sub-daily interpolation
    expect(packet.provenance.rawExcerpt.toLowerCase()).not.toContain("interpolat");
  });

  it("detects hour from dateExpr 'at 15:00' pattern", async () => {
    const ctx = makeCtx();
    vi.stubGlobal("fetch", routingFetch(TOKYO_GEO_BODY, TOKYO_ARCHIVE_BODY));

    const sc = weatherSubClaim({
      text: "it rained in Tokyo at 15:00 that Saturday",
      dateExpr: "that weekend at 15:00",
      entities: { city: "Tokyo" },
    });

    const packet = await organ.verify(sc, ctx);
    expect(packet.verdict).toBe("partially_supported");
    expect(packet.reason).toBe("hourly_not_available");
  });
});

// ── Coverage refusals (Req 5) ─────────────────────────────────────────────

describe("SkyOrgan — archive coverage refusals (Req 5)", () => {
  let organ: SkyOrgan;

  beforeEach(() => {
    organ = new SkyOrgan();
    vi.restoreAllMocks();
  });

  it("returns unverifiable/data_not_yet_available for a future date (Req 5.1)", async () => {
    // Anchor = 2024-10-15; date = 2025-01-01 → future
    const ctx = makeCtx("2024-10-15T00:00:00Z");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const sc = weatherSubClaim({
      text: "it rained in Tokyo on Jan 1 2025",
      entities: { city: "Tokyo" },
      dateExpr: "2025-01-01",
    });

    const packet = await organ.verify(sc, ctx);
    expect(packet.verdict).toBe("unverifiable");
    expect(packet.reason).toBe("data_not_yet_available");
    // No fetch should have been made
    expect(fetchMock).not.toHaveBeenCalled();

    const errors = validatePacket(packet);
    expect(errors).toHaveLength(0);
  });

  it("prints the requested date in the rawExcerpt (Req 5.1)", async () => {
    const ctx = makeCtx("2024-10-15T00:00:00Z");
    vi.stubGlobal("fetch", vi.fn());

    const sc = weatherSubClaim({
      entities: { city: "Tokyo" },
      dateExpr: "2025-01-01",
    });

    const packet = await organ.verify(sc, ctx);
    expect(packet.provenance.rawExcerpt).toContain("2025-01-01");
  });

  it("returns unverifiable/date_out_of_range for a pre-archive date (Req 5.2)", async () => {
    // Before 1940-01-01
    const ctx = makeCtx();
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const sc = weatherSubClaim({
      text: "it rained in Tokyo on Jan 1 1900",
      entities: { city: "Tokyo" },
      dateExpr: "1900-01-01",
    });

    const packet = await organ.verify(sc, ctx);
    expect(packet.verdict).toBe("unverifiable");
    expect(packet.reason).toBe("date_out_of_range");
    expect(fetchMock).not.toHaveBeenCalled();

    const errors = validatePacket(packet);
    expect(errors).toHaveLength(0);
  });

  it("does not substitute a forecast or neighbouring day (Req 5.3)", async () => {
    // The organ should return unverifiable, not fetch a neighbouring day
    const ctx = makeCtx("2024-10-15T00:00:00Z");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const sc = weatherSubClaim({
      entities: { city: "Tokyo" },
      dateExpr: "2099-12-31",
    });

    const packet = await organ.verify(sc, ctx);
    expect(packet.verdict).toBe("unverifiable");
    expect(packet.reason).toBe("data_not_yet_available");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

// ── Place resolution (Req 1) ───────────────────────────────────────────────

describe("SkyOrgan — place resolution (Req 1)", () => {
  let organ: SkyOrgan;

  beforeEach(() => {
    organ = new SkyOrgan();
    vi.restoreAllMocks();
  });

  it("returns unverifiable/place_not_found when geocoding returns no results (Req 1.2)", async () => {
    const ctx = makeCtx();
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async (url: string) => {
      if (String(url).includes("geocoding-api")) {
        return { ok: true, status: 200, text: async () => NO_RESULT_GEO_BODY };
      }
      return { ok: false, status: 404, text: async () => "" };
    }));

    const sc = weatherSubClaim({
      text: "it rained in Xyznotaplaceqq last weekend",
      entities: { city: "Xyznotaplaceqq" },
    });

    const packet = await organ.verify(sc, ctx);
    expect(packet.verdict).toBe("unverifiable");
    expect(packet.reason).toBe("place_not_found");

    const errors = validatePacket(packet);
    expect(errors).toHaveLength(0);
  });

  it("returns unverifiable/place_not_found when no city entity is present", async () => {
    const ctx = makeCtx();
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const sc = weatherSubClaim({
      entities: {},
      dateExpr: "2024-10-12",
    });

    const packet = await organ.verify(sc, ctx);
    expect(packet.verdict).toBe("unverifiable");
    expect(packet.reason).toBe("place_not_found");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns partially_supported/ambiguous_place when multiple distinct results (Req 1.3)", async () => {
    const ctx = makeCtx();
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async (url: string) => {
      if (String(url).includes("geocoding-api")) {
        return { ok: true, status: 200, text: async () => AMBIGUOUS_GEO_BODY };
      }
      return { ok: false, status: 404, text: async () => "" };
    }));

    const sc = weatherSubClaim({
      text: "it rained in Los Angeles last weekend",
      entities: { city: "Los Angeles" },
    });

    const packet = await organ.verify(sc, ctx);
    expect(packet.verdict).toBe("partially_supported");
    expect(packet.reason).toBe("ambiguous_place");
    // Both candidates should appear in the rawExcerpt
    expect(packet.provenance.rawExcerpt).toContain("California");
    expect(packet.provenance.rawExcerpt).toContain("Texas");

    const errors = validatePacket(packet);
    expect(errors).toHaveLength(0);
  });

  it("prints the resolved display name in the rawExcerpt (Req 1.1)", async () => {
    const ctx = makeCtx();
    vi.stubGlobal("fetch", routingFetch(TOKYO_GEO_BODY, TOKYO_ARCHIVE_BODY));

    const packet = await organ.verify(weatherSubClaim(), ctx);
    // Should mention "Tokyo" and "Japan"
    expect(packet.provenance.rawExcerpt).toContain("Tokyo");
  });
});

// ── Cache behaviour (Req 1.4) ─────────────────────────────────────────────

describe("SkyOrgan — cache behaviour (Req 1.4)", () => {
  it("serves geocoding from cache on second call, not calling the network again", async () => {
    const organ = new SkyOrgan();
    vi.restoreAllMocks();

    const cache = new SessionCache();
    const signal = new AbortController().signal;
    const ctx = { cache, signal, anchorDate: ANCHOR };

    let callCount = 0;
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async (url: string) => {
      callCount++;
      if (String(url).includes("geocoding-api")) {
        return { ok: true, status: 200, text: async () => TOKYO_GEO_BODY };
      }
      return { ok: true, status: 200, text: async () => TOKYO_ARCHIVE_BODY };
    }));

    const sc = weatherSubClaim();
    await organ.verify(sc, ctx);
    await organ.verify(sc, ctx);

    // First call: 2 fetches (geo + archive). Second call: 0 fetches (both cached).
    expect(callCount).toBe(2);
  });
});

// ── Source error handling ──────────────────────────────────────────────────

describe("SkyOrgan — source error handling", () => {
  let organ: SkyOrgan;

  beforeEach(() => {
    organ = new SkyOrgan();
    vi.restoreAllMocks();
  });

  it("returns source_error/rate_limited when geocoding returns 429", async () => {
    const ctx = makeCtx();
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async (url: string) => {
      if (String(url).includes("geocoding-api")) {
        return { ok: false, status: 429, text: async () => "" };
      }
      return { ok: true, status: 200, text: async () => TOKYO_ARCHIVE_BODY };
    }));

    const packet = await organ.verify(weatherSubClaim(), ctx);
    expect(packet.verdict).toBe("source_error");
    expect(packet.reason).toBe("rate_limited");

    const errors = validatePacket(packet);
    expect(errors).toHaveLength(0);
  });

  it("returns source_error/http_error when archive returns 500", async () => {
    const ctx = makeCtx();
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async (url: string) => {
      if (String(url).includes("geocoding-api")) {
        return { ok: true, status: 200, text: async () => TOKYO_GEO_BODY };
      }
      return { ok: false, status: 500, text: async () => "" };
    }));

    const packet = await organ.verify(weatherSubClaim(), ctx);
    expect(packet.verdict).toBe("source_error");
    expect(packet.reason).toBe("http_error");
  });

  it("returns source_error/http_error when archive returns 500 (packet is valid)", async () => {
    const ctx = makeCtx();
    vi.stubGlobal("fetch", failFetch(500));

    const packet = await organ.verify(weatherSubClaim(), ctx);
    const errors = validatePacket(packet);
    expect(errors).toHaveLength(0);
  });
});

// ── Date expression resolution ─────────────────────────────────────────────

describe("SkyOrgan — date expression resolution", () => {
  let organ: SkyOrgan;

  beforeEach(() => {
    organ = new SkyOrgan();
    vi.restoreAllMocks();
  });

  it("resolves 'last weekend' correctly from anchor 2024-10-15 → Oct 12–13", async () => {
    const ctx = makeCtx("2024-10-15T00:00:00Z");
    let capturedArchiveUrl = "";
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async (url: string) => {
      const urlStr = String(url);
      if (urlStr.includes("geocoding-api")) {
        return { ok: true, status: 200, text: async () => TOKYO_GEO_BODY };
      }
      capturedArchiveUrl = urlStr;
      return { ok: true, status: 200, text: async () => TOKYO_ARCHIVE_BODY };
    }));

    const sc = weatherSubClaim({ dateExpr: "last weekend" });
    await organ.verify(sc, ctx);
    expect(capturedArchiveUrl).toContain("start_date=2024-10-12");
    expect(capturedArchiveUrl).toContain("end_date=2024-10-13");
  });

  it("resolves ISO date range 'YYYY-MM-DD/YYYY-MM-DD'", async () => {
    const ctx = makeCtx("2024-10-15T00:00:00Z");
    let capturedArchiveUrl = "";
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async (url: string) => {
      const urlStr = String(url);
      if (urlStr.includes("geocoding-api")) {
        return { ok: true, status: 200, text: async () => TOKYO_GEO_BODY };
      }
      capturedArchiveUrl = urlStr;
      return { ok: true, status: 200, text: async () => DRY_ARCHIVE_BODY };
    }));

    const sc = weatherSubClaim({
      dateExpr: "2024-10-01/2024-10-03",
      entities: { city: "Tokyo" },
    });
    await organ.verify(sc, ctx);
    expect(capturedArchiveUrl).toContain("start_date=2024-10-01");
    expect(capturedArchiveUrl).toContain("end_date=2024-10-03");
  });

  it("resolves single ISO date to a one-day range", async () => {
    const ctx = makeCtx("2024-10-15T00:00:00Z");
    let capturedArchiveUrl = "";
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async (url: string) => {
      const urlStr = String(url);
      if (urlStr.includes("geocoding-api")) {
        return { ok: true, status: 200, text: async () => TOKYO_GEO_BODY };
      }
      capturedArchiveUrl = urlStr;
      return { ok: true, status: 200, text: async () => HOT_ARCHIVE_BODY };
    }));

    const sc = weatherSubClaim({
      dateExpr: "2024-08-01",
      entities: { city: "Tokyo", claimType: "temperature" },
      statedValue: 37,
      unit: "°C",
    });
    await organ.verify(sc, ctx);
    expect(capturedArchiveUrl).toContain("start_date=2024-08-01");
    expect(capturedArchiveUrl).toContain("end_date=2024-08-01");
  });

  it("includes latitude and longitude in the archive request URL (Req 6.2)", async () => {
    const ctx = makeCtx();
    let capturedArchiveUrl = "";
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async (url: string) => {
      const urlStr = String(url);
      if (urlStr.includes("geocoding-api")) {
        return { ok: true, status: 200, text: async () => TOKYO_GEO_BODY };
      }
      capturedArchiveUrl = urlStr;
      return { ok: true, status: 200, text: async () => TOKYO_ARCHIVE_BODY };
    }));

    await organ.verify(weatherSubClaim(), ctx);
    // Tokyo lat=35.6895, lon=139.6917
    expect(capturedArchiveUrl).toContain("latitude=35.6895");
    expect(capturedArchiveUrl).toContain("longitude=139.6917");
  });

  it("requests all four daily variables in the archive URL (Req 6.2)", async () => {
    const ctx = makeCtx();
    let capturedArchiveUrl = "";
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async (url: string) => {
      const urlStr = String(url);
      if (urlStr.includes("geocoding-api")) {
        return { ok: true, status: 200, text: async () => TOKYO_GEO_BODY };
      }
      capturedArchiveUrl = urlStr;
      return { ok: true, status: 200, text: async () => TOKYO_ARCHIVE_BODY };
    }));

    await organ.verify(weatherSubClaim(), ctx);
    expect(capturedArchiveUrl).toContain("precipitation_sum");
    expect(capturedArchiveUrl).toContain("temperature_2m_max");
    expect(capturedArchiveUrl).toContain("temperature_2m_min");
    expect(capturedArchiveUrl).toContain("temperature_2m_mean");
  });
});
