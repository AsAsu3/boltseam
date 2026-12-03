/**
 * Contract tests for the Statistics Organ (World Bank).
 *
 * All tests run against recorded API fixtures — no live network calls.
 * Fixtures: src/fixtures/statistics/
 *
 * Tests cover:
 *   - Packet completeness (all required fields, valid structure)
 *   - missing_year: no year → unverifiable, no API call
 *   - missing_country: no country entity → unverifiable, no API call
 *   - ambiguous_country: "congo" → unverifiable with candidates listed
 *   - unknown_indicator: unmapped name → unverifiable, no API call
 *   - no_value_for_year: API returns null → unverifiable
 *   - supported: Japan population 2023 ~124.5M claimed
 *   - contradicted: Japan population 2023 with wrong value
 *   - observed year printed in packet (Req 3.2)
 *   - indicator code and name in packet (Req 2.3)
 *   - fetch time in every packet (Req 4.1)
 *   - unit mismatch without conversion → unverifiable
 *   - cache reuse
 *
 * Requirements: 1.1–1.4, 2.1–2.3, 3.1–3.4, 4.1–4.3, 5.1–5.2
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { StatisticsOrgan } from "../../../src/organs/statistics/statisticsOrgan.ts";
import { SessionCache } from "../../../src/organs/contract/sessionCache.ts";
import { validatePacket } from "../../../src/organs/contract/packetValidator.ts";
import type { SubClaim } from "../../../src/intake/types.ts";

// ── Fixtures ───────────────────────────────────────────────────────────────

import popJpn2023Fixture from "../../../src/fixtures/statistics/wb-population-jpn-2023.json";
import gdpUsa2022Fixture from "../../../src/fixtures/statistics/wb-gdp-usa-2022.json";
import popNull2023Fixture from "../../../src/fixtures/statistics/wb-population-null-2023.json";

const POP_JPN_2023_BODY = JSON.stringify(popJpn2023Fixture);
const GDP_USA_2022_BODY = JSON.stringify(gdpUsa2022Fixture);
const POP_NULL_2023_BODY = JSON.stringify(popNull2023Fixture);

// ── Helper builders ────────────────────────────────────────────────────────

function statsSubClaim(overrides: Partial<SubClaim> = {}): SubClaim {
  return {
    id: "sc-07",
    span: [300, 360],
    text: "Japan's population was about 124.5 million in 2023",
    domain: "statistic",
    statedValue: 124500000,
    unit: "persons",
    entities: {
      country: "Japan",
      indicator: "population",
      year: "2023",
    },
    dateExpr: "2023",
    arithmeticOperands: null,
    unroutedReason: null,
    userEdited: false,
    originalExtraction: null,
    ...overrides,
  };
}

function makeCtx(anchorDate = "2024-10-15T00:00:00Z") {
  const cache = new SessionCache();
  const controller = new AbortController();
  return { cache, signal: controller.signal, anchorDate };
}

function okFetch(body: string) {
  return vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    text: async () => body,
  });
}

function failFetch(status: number) {
  return vi.fn().mockResolvedValue({
    ok: false,
    status,
    text: async () => "",
  });
}

// ── Packet completeness ────────────────────────────────────────────────────

describe("StatisticsOrgan — packet completeness", () => {
  let organ: StatisticsOrgan;

  beforeEach(() => {
    organ = new StatisticsOrgan();
    vi.restoreAllMocks();
  });

  it("produces a structurally valid packet for a supported Japan population claim", async () => {
    vi.stubGlobal("fetch", okFetch(POP_JPN_2023_BODY));
    const ctx = makeCtx();

    const packet = await organ.verify(statsSubClaim(), ctx);
    const errors = validatePacket(packet);
    expect(errors, "validation errors: " + JSON.stringify(errors)).toHaveLength(0);
  });

  it("sets organ = 'statistics'", async () => {
    vi.stubGlobal("fetch", okFetch(POP_JPN_2023_BODY));
    const ctx = makeCtx();

    const packet = await organ.verify(statsSubClaim(), ctx);
    expect(packet.organ).toBe("statistics");
  });

  it("includes provenance.source referencing World Bank", async () => {
    vi.stubGlobal("fetch", okFetch(POP_JPN_2023_BODY));
    const ctx = makeCtx();

    const packet = await organ.verify(statsSubClaim(), ctx);
    expect(packet.provenance.source.toLowerCase()).toContain("world bank");
  });

  it("includes a rawSha256 hex string for a successful fetch", async () => {
    vi.stubGlobal("fetch", okFetch(POP_JPN_2023_BODY));
    const ctx = makeCtx();

    const packet = await organ.verify(statsSubClaim(), ctx);
    expect(packet.provenance.rawSha256).toMatch(/^[0-9a-f]{64}$/);
  });

  it("includes provenance.requestUrl with api.worldbank.org", async () => {
    vi.stubGlobal("fetch", okFetch(POP_JPN_2023_BODY));
    const ctx = makeCtx();

    const packet = await organ.verify(statsSubClaim(), ctx);
    expect(packet.provenance.requestUrl).toContain("api.worldbank.org");
  });

  it("includes fetchedAt in every packet", async () => {
    vi.stubGlobal("fetch", okFetch(POP_JPN_2023_BODY));
    const ctx = makeCtx();

    const packet = await organ.verify(statsSubClaim(), ctx);
    expect(packet.provenance.fetchedAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
  });
});

// ── missing_year ───────────────────────────────────────────────────────────

describe("StatisticsOrgan — missing_year (Req 1.2)", () => {
  let organ: StatisticsOrgan;
  let fetchSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    organ = new StatisticsOrgan();
    vi.restoreAllMocks();
    fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
  });

  it("returns unverifiable/missing_year when no year entity is present", async () => {
    const ctx = makeCtx();
    const sc = statsSubClaim({
      entities: { country: "Japan", indicator: "population" },
      dateExpr: null,
    });

    const packet = await organ.verify(sc, ctx);
    expect(packet.verdict).toBe("unverifiable");
    expect(packet.reason).toBe("missing_year");
  });

  it("makes no API call when year is missing", async () => {
    const ctx = makeCtx();
    const sc = statsSubClaim({
      entities: { country: "Japan", indicator: "population" },
      dateExpr: null,
    });

    await organ.verify(sc, ctx);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("produces a valid packet even for missing_year", async () => {
    const ctx = makeCtx();
    const sc = statsSubClaim({
      entities: { country: "Japan", indicator: "population" },
      dateExpr: null,
    });

    const packet = await organ.verify(sc, ctx);
    const errors = validatePacket(packet);
    expect(errors).toHaveLength(0);
  });

  it("extracts year from dateExpr when no year entity is set", async () => {
    vi.stubGlobal("fetch", okFetch(POP_JPN_2023_BODY));
    const ctx = makeCtx();
    const sc = statsSubClaim({
      entities: { country: "Japan", indicator: "population" },
      dateExpr: "2023",
    });

    const packet = await organ.verify(sc, ctx);
    // Should have fetched and returned a verdict (not missing_year)
    expect(packet.verdict).not.toBe("unverifiable");
    expect(packet.reason).not.toBe("missing_year");
  });
});

// ── missing_country ────────────────────────────────────────────────────────

describe("StatisticsOrgan — missing_country (Req 1.3)", () => {
  let organ: StatisticsOrgan;
  let fetchSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    organ = new StatisticsOrgan();
    vi.restoreAllMocks();
    fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
  });

  it("returns unverifiable/missing_country when no country entity is present", async () => {
    const ctx = makeCtx();
    const sc = statsSubClaim({
      entities: { indicator: "population", year: "2023" },
    });

    const packet = await organ.verify(sc, ctx);
    expect(packet.verdict).toBe("unverifiable");
    expect(packet.reason).toBe("missing_country");
  });

  it("makes no API call when country is missing", async () => {
    const ctx = makeCtx();
    const sc = statsSubClaim({
      entities: { indicator: "population", year: "2023" },
    });

    await organ.verify(sc, ctx);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("returns unverifiable/missing_country when country is not in table", async () => {
    const ctx = makeCtx();
    const sc = statsSubClaim({
      entities: { country: "Narnia", indicator: "population", year: "2023" },
    });

    const packet = await organ.verify(sc, ctx);
    expect(packet.verdict).toBe("unverifiable");
    expect(packet.reason).toBe("missing_country");
  });

  it("makes no API call for unknown country", async () => {
    const ctx = makeCtx();
    const sc = statsSubClaim({
      entities: { country: "Narnia", indicator: "population", year: "2023" },
    });

    await organ.verify(sc, ctx);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

// ── ambiguous_country ──────────────────────────────────────────────────────

describe("StatisticsOrgan — ambiguous_country (Req 1.4)", () => {
  let organ: StatisticsOrgan;
  let fetchSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    organ = new StatisticsOrgan();
    vi.restoreAllMocks();
    fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
  });

  it("returns unverifiable/ambiguous_country for 'Congo'", async () => {
    const ctx = makeCtx();
    const sc = statsSubClaim({
      entities: { country: "Congo", indicator: "population", year: "2023" },
    });

    const packet = await organ.verify(sc, ctx);
    expect(packet.verdict).toBe("unverifiable");
    expect(packet.reason).toBe("ambiguous_country");
  });

  it("lists candidate countries in the packet rawExcerpt for ambiguous country", async () => {
    const ctx = makeCtx();
    const sc = statsSubClaim({
      entities: { country: "Congo", indicator: "population", year: "2023" },
    });

    const packet = await organ.verify(sc, ctx);
    expect(packet.provenance.rawExcerpt).toContain("COD");
    expect(packet.provenance.rawExcerpt).toContain("COG");
  });

  it("makes no API call for ambiguous country", async () => {
    const ctx = makeCtx();
    const sc = statsSubClaim({
      entities: { country: "Congo", indicator: "population", year: "2023" },
    });

    await organ.verify(sc, ctx);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("produces a valid packet for ambiguous_country", async () => {
    const ctx = makeCtx();
    const sc = statsSubClaim({
      entities: { country: "Congo", indicator: "population", year: "2023" },
    });

    const packet = await organ.verify(sc, ctx);
    const errors = validatePacket(packet);
    expect(errors).toHaveLength(0);
  });
});

// ── unknown_indicator ──────────────────────────────────────────────────────

describe("StatisticsOrgan — unknown_indicator (Req 2.2)", () => {
  let organ: StatisticsOrgan;
  let fetchSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    organ = new StatisticsOrgan();
    vi.restoreAllMocks();
    fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
  });

  it("returns unverifiable/unknown_indicator for unmapped indicator", async () => {
    const ctx = makeCtx();
    const sc = statsSubClaim({
      entities: { country: "Japan", indicator: "moonbeam index", year: "2023" },
    });

    const packet = await organ.verify(sc, ctx);
    expect(packet.verdict).toBe("unverifiable");
    expect(packet.reason).toBe("unknown_indicator");
  });

  it("makes no API call for unknown indicator", async () => {
    const ctx = makeCtx();
    const sc = statsSubClaim({
      entities: { country: "Japan", indicator: "moonbeam index", year: "2023" },
    });

    await organ.verify(sc, ctx);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("resolves indicator aliases correctly", async () => {
    vi.stubGlobal("fetch", okFetch(POP_JPN_2023_BODY));
    const ctx = makeCtx();
    // "total population" is an alias for "population"
    const sc = statsSubClaim({
      entities: { country: "Japan", indicator: "total population", year: "2023" },
    });

    const packet = await organ.verify(sc, ctx);
    expect(packet.reason).not.toBe("unknown_indicator");
  });
});

// ── no_value_for_year ──────────────────────────────────────────────────────

describe("StatisticsOrgan — no_value_for_year (Req 3.4)", () => {
  let organ: StatisticsOrgan;

  beforeEach(() => {
    organ = new StatisticsOrgan();
    vi.restoreAllMocks();
  });

  it("returns unverifiable/no_value_for_year when API value is null", async () => {
    vi.stubGlobal("fetch", okFetch(POP_NULL_2023_BODY));
    const ctx = makeCtx();
    // South Sudan has a null fixture value
    const sc = statsSubClaim({
      statedValue: 11000000,
      entities: { country: "South Sudan", indicator: "population", year: "2023" },
    });

    const packet = await organ.verify(sc, ctx);
    expect(packet.verdict).toBe("unverifiable");
    expect(packet.reason).toBe("no_value_for_year");
  });

  it("produces a valid packet for no_value_for_year", async () => {
    vi.stubGlobal("fetch", okFetch(POP_NULL_2023_BODY));
    const ctx = makeCtx();
    const sc = statsSubClaim({
      statedValue: 11000000,
      entities: { country: "South Sudan", indicator: "population", year: "2023" },
    });

    const packet = await organ.verify(sc, ctx);
    const errors = validatePacket(packet);
    expect(errors).toHaveLength(0);
  });

  it("includes fetchedAt even for no_value_for_year (Req 4.1)", async () => {
    vi.stubGlobal("fetch", okFetch(POP_NULL_2023_BODY));
    const ctx = makeCtx();
    const sc = statsSubClaim({
      statedValue: 11000000,
      entities: { country: "South Sudan", indicator: "population", year: "2023" },
    });

    const packet = await organ.verify(sc, ctx);
    expect(packet.provenance.fetchedAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
  });
});

// ── supported ─────────────────────────────────────────────────────────────

describe("StatisticsOrgan — supported verdict", () => {
  let organ: StatisticsOrgan;

  beforeEach(() => {
    organ = new StatisticsOrgan();
    vi.restoreAllMocks();
  });

  it("returns supported when claimed value is within 1% of observed", async () => {
    vi.stubGlobal("fetch", okFetch(POP_JPN_2023_BODY));
    const ctx = makeCtx();
    // 124,516,650 observed; claim 124.5M = 124,500,000 — difference 0.013%
    const sc = statsSubClaim({ statedValue: 124500000 });

    const packet = await organ.verify(sc, ctx);
    expect(packet.verdict).toBe("supported");
  });

  it("prints observed year in rawExcerpt even when it equals claimed year (Req 3.2)", async () => {
    vi.stubGlobal("fetch", okFetch(POP_JPN_2023_BODY));
    const ctx = makeCtx();
    const sc = statsSubClaim({ statedValue: 124500000 });

    const packet = await organ.verify(sc, ctx);
    expect(packet.provenance.rawExcerpt).toContain("2023");
  });

  it("prints indicator code and name in rawExcerpt (Req 2.3)", async () => {
    vi.stubGlobal("fetch", okFetch(POP_JPN_2023_BODY));
    const ctx = makeCtx();
    const sc = statsSubClaim({ statedValue: 124500000 });

    const packet = await organ.verify(sc, ctx);
    expect(packet.provenance.rawExcerpt).toContain("SP.POP.TOTL");
    expect(packet.provenance.rawExcerpt.toLowerCase()).toContain("population");
  });

  it("includes the declared 1% tolerance in the packet (Req 3.1)", async () => {
    vi.stubGlobal("fetch", okFetch(POP_JPN_2023_BODY));
    const ctx = makeCtx();
    const sc = statsSubClaim({ statedValue: 124500000 });

    const packet = await organ.verify(sc, ctx);
    expect(packet.tolerance).not.toBeNull();
    expect(packet.tolerance?.kind).toBe("relative");
    expect((packet.tolerance as { kind: string; value: number }).value).toBe(0.01);
  });

  it("sets observedValue to the World Bank figure", async () => {
    vi.stubGlobal("fetch", okFetch(POP_JPN_2023_BODY));
    const ctx = makeCtx();
    const sc = statsSubClaim({ statedValue: 124500000 });

    const packet = await organ.verify(sc, ctx);
    expect(packet.observedValue).toBe(124516650);
  });

  it("sets unit to published World Bank unit", async () => {
    vi.stubGlobal("fetch", okFetch(POP_JPN_2023_BODY));
    const ctx = makeCtx();
    const sc = statsSubClaim({ statedValue: 124500000 });

    const packet = await organ.verify(sc, ctx);
    expect(packet.unit).toBe("persons");
  });
});

// ── contradicted ───────────────────────────────────────────────────────────

describe("StatisticsOrgan — contradicted verdict", () => {
  let organ: StatisticsOrgan;

  beforeEach(() => {
    organ = new StatisticsOrgan();
    vi.restoreAllMocks();
  });

  it("returns contradicted when claimed value is far outside 1% tolerance", async () => {
    vi.stubGlobal("fetch", okFetch(POP_JPN_2023_BODY));
    const ctx = makeCtx();
    // Claim 200M for a ~124.5M country — obviously wrong
    const sc = statsSubClaim({ statedValue: 200000000 });

    const packet = await organ.verify(sc, ctx);
    expect(packet.verdict).toBe("contradicted");
  });

  it("produces a valid packet for contradicted", async () => {
    vi.stubGlobal("fetch", okFetch(POP_JPN_2023_BODY));
    const ctx = makeCtx();
    const sc = statsSubClaim({ statedValue: 200000000 });

    const packet = await organ.verify(sc, ctx);
    const errors = validatePacket(packet);
    expect(errors).toHaveLength(0);
  });
});

// ── GDP (current US$) ──────────────────────────────────────────────────────

describe("StatisticsOrgan — GDP claim", () => {
  let organ: StatisticsOrgan;

  beforeEach(() => {
    organ = new StatisticsOrgan();
    vi.restoreAllMocks();
  });

  it("supports a close US GDP claim (25.5T ~ 25.46T, within 1%)", async () => {
    vi.stubGlobal("fetch", okFetch(GDP_USA_2022_BODY));
    const ctx = makeCtx();
    // 25,462,700,000,000 observed; claim 25.5T = 25,500,000,000,000 — 0.15%
    const sc = statsSubClaim({
      text: "US GDP was $25.5 trillion in 2022",
      statedValue: 25500000000000,
      unit: "current US$",
      entities: { country: "united states", indicator: "gdp", year: "2022" },
      dateExpr: "2022",
    });

    const packet = await organ.verify(sc, ctx);
    expect(packet.verdict).toBe("supported");
  });

  it("includes requestUrl with correct country code and indicator code", async () => {
    vi.stubGlobal("fetch", okFetch(GDP_USA_2022_BODY));
    const ctx = makeCtx();
    const sc = statsSubClaim({
      text: "US GDP was $25.5 trillion in 2022",
      statedValue: 25500000000000,
      unit: "current US$",
      entities: { country: "usa", indicator: "gdp", year: "2022" },
      dateExpr: "2022",
    });

    const packet = await organ.verify(sc, ctx);
    expect(packet.provenance.requestUrl).toContain("USA");
    expect(packet.provenance.requestUrl).toContain("NY.GDP.MKTP.CD");
  });
});

// ── Unit mismatch ──────────────────────────────────────────────────────────

describe("StatisticsOrgan — unit mismatch (Req 3.3)", () => {
  let organ: StatisticsOrgan;

  beforeEach(() => {
    organ = new StatisticsOrgan();
    vi.restoreAllMocks();
  });

  it("returns unverifiable when claimed unit has no conversion for that indicator", async () => {
    // GDP is in "current US$"; claiming in "PPP dollars" with no defined conversion
    const ctx = makeCtx();
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    const sc = statsSubClaim({
      statedValue: 20000000000000,
      unit: "ppp dollars",
      entities: { country: "usa", indicator: "gdp", year: "2022" },
      dateExpr: "2022",
    });

    const packet = await organ.verify(sc, ctx);
    expect(packet.verdict).toBe("unverifiable");
    // May get unknown_indicator reason due to unit mismatch path
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

// ── Cache reuse ────────────────────────────────────────────────────────────

describe("StatisticsOrgan — cache reuse (Req 4.2)", () => {
  let organ: StatisticsOrgan;

  beforeEach(() => {
    organ = new StatisticsOrgan();
    vi.restoreAllMocks();
  });

  it("reuses cache within the same audit (single fetch for two identical sub-claims)", async () => {
    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => POP_JPN_2023_BODY,
    });
    vi.stubGlobal("fetch", fetchSpy);

    const ctx = makeCtx();
    const sc1 = statsSubClaim({ id: "sc-07a" });
    const sc2 = statsSubClaim({ id: "sc-07b" });

    await organ.verify(sc1, ctx);
    await organ.verify(sc2, ctx);

    // Both claims hit the same URL; cache should deliver the second without a new fetch
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });
});

// ── Country table ──────────────────────────────────────────────────────────

describe("StatisticsOrgan — country table lookups", () => {
  let organ: StatisticsOrgan;

  beforeEach(() => {
    organ = new StatisticsOrgan();
    vi.restoreAllMocks();
  });

  const knownCountries = [
    ["japan", "JPN"],
    ["usa", "USA"],
    ["united states", "USA"],
    ["germany", "DEU"],
    ["united kingdom", "GBR"],
    ["uk", "GBR"],
    ["china", "CHN"],
    ["brazil", "BRA"],
    ["australia", "AUS"],
  ] as const;

  for (const [name, expectedIso] of knownCountries) {
    it(`resolves "${name}" → ${expectedIso}`, async () => {
      vi.stubGlobal("fetch", okFetch(POP_JPN_2023_BODY));
      const ctx = makeCtx();
      const sc = statsSubClaim({
        entities: { country: name, indicator: "population", year: "2023" },
      });

      const packet = await organ.verify(sc, ctx);
      // If the country resolved correctly, the URL will contain the ISO code
      expect(packet.provenance.requestUrl).toContain(expectedIso);
    });
  }

  it("returns missing_country for an unknown country name", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const ctx = makeCtx();
    const sc = statsSubClaim({
      entities: { country: "Zergovia", indicator: "population", year: "2023" },
    });

    const packet = await organ.verify(sc, ctx);
    expect(packet.verdict).toBe("unverifiable");
    expect(packet.reason).toBe("missing_country");
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

// ── Indicator table ────────────────────────────────────────────────────────

describe("StatisticsOrgan — indicator table lookups", () => {
  let organ: StatisticsOrgan;

  beforeEach(() => {
    organ = new StatisticsOrgan();
    vi.restoreAllMocks();
  });

  const knownIndicators: [string, string][] = [
    ["population", "SP.POP.TOTL"],
    ["gdp", "NY.GDP.MKTP.CD"],
    ["inflation", "FP.CPI.TOTL.ZG"],
    ["unemployment", "SL.UEM.TOTL.ZS"],
    ["life expectancy", "SP.DYN.LE00.IN"],
    ["gdp per capita", "NY.GDP.PCAP.CD"],
    // aliases
    ["total population", "SP.POP.TOTL"],
    ["gross domestic product", "NY.GDP.MKTP.CD"],
    ["inflation rate", "FP.CPI.TOTL.ZG"],
  ];

  for (const [name, expectedCode] of knownIndicators) {
    it(`resolves indicator "${name}" → ${expectedCode}`, async () => {
      vi.stubGlobal("fetch", okFetch(POP_JPN_2023_BODY));
      const ctx = makeCtx();
      const sc = statsSubClaim({
        // No unit so unit-mismatch check is skipped for non-population indicators
        unit: null,
        entities: { country: "japan", indicator: name, year: "2023" },
      });

      const packet = await organ.verify(sc, ctx);
      expect(packet.provenance.requestUrl).toContain(expectedCode);
    });
  }

  it("returns unknown_indicator for an unmapped name without approximation", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const ctx = makeCtx();
    const sc = statsSubClaim({
      entities: { country: "japan", indicator: "happiness index", year: "2023" },
    });

    const packet = await organ.verify(sc, ctx);
    expect(packet.verdict).toBe("unverifiable");
    expect(packet.reason).toBe("unknown_indicator");
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

// ── Source error ───────────────────────────────────────────────────────────

describe("StatisticsOrgan — source errors", () => {
  let organ: StatisticsOrgan;

  beforeEach(() => {
    organ = new StatisticsOrgan();
    vi.restoreAllMocks();
  });

  it("returns source_error/rate_limited on HTTP 429", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
      text: async () => "",
    }));
    const ctx = makeCtx();

    const packet = await organ.verify(statsSubClaim(), ctx);
    expect(packet.verdict).toBe("source_error");
    expect(packet.reason).toBe("rate_limited");
  });

  it("returns source_error/http_error on HTTP 500", async () => {
    vi.stubGlobal("fetch", failFetch(500));
    const ctx = makeCtx();

    const packet = await organ.verify(statsSubClaim(), ctx);
    expect(packet.verdict).toBe("source_error");
    expect(packet.reason).toBe("http_error");
  });

  it("returns source_error/parse_error on invalid JSON", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => "not json at all {{{",
    }));
    const ctx = makeCtx();

    const packet = await organ.verify(statsSubClaim(), ctx);
    expect(packet.verdict).toBe("source_error");
    expect(packet.reason).toBe("parse_error");
  });
});
