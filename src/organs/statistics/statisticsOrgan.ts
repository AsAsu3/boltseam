/**
 * Statistics Organ — World Bank indicator verification.
 *
 * Endpoint confirmed against current World Bank Indicators API documentation
 * (confirmed 2026-11-10):
 *
 *   GET https://api.worldbank.org/v2/country/{iso3}/indicator/{indicatorCode}
 *       ?date={year}&format=json&per_page=1
 *
 *   - No authentication required (fully public, keyless).
 *   - Response: JSON array of two elements: [metadata, [datapoint]].
 *   - Ref: https://datahelpdesk.worldbank.org/knowledgebase/articles/898581-api-basic-call-structures
 *
 * CORS: api.worldbank.org sets Access-Control-Allow-Origin: * for public
 *       endpoints; direct browser fetch is fine.
 *       Proxy decision: DIRECT (no proxy needed). Recorded in build log.
 *
 * Country table: ISO 3166-1 alpha-3 codes confirmed against World Bank
 * country list (https://api.worldbank.org/v2/country?format=json&per_page=300).
 * Only common names likely to appear in social posts are included; unknown
 * country names return unverifiable/missing_country rather than a fuzzy match.
 *
 * Indicator table: confirmed against World Bank Indicators API indicator list.
 * Exact codes verified at implementation time (2026-11-10). Unknown indicator
 * names return unverifiable/unknown_indicator with no approximation.
 *
 * Supported sub-claim domain: "statistic"
 *
 * Required sub-claim entities:
 *   entities.country     — country name (string; mapped to ISO alpha-3 via table)
 *   entities.indicator   — indicator name (string; mapped to WB code via table)
 *   entities.year        — 4-digit year as string or number
 *   statedValue          — the numeric value claimed in the post
 *
 * Relative tolerance: 1% (Req 3.1). Statistics are heavily rounded by posters
 * (populations in millions, GDPs in trillions); 1% is the floor for poster
 * rounding, not a claim about the data's precision.
 *
 * Year discipline: a missing year → unverifiable/missing_year with no API call.
 * The organ never substitutes the latest available value (Req 1.2).
 *
 * Null-value discipline: if the API returns null for the requested year →
 * unverifiable/no_value_for_year with no neighbouring-year substitution (Req 3.4).
 *
 * Revision honesty: fetch time is printed in every packet because World Bank
 * figures are revised; a cached value from an earlier audit must not appear
 * as a fresh observation (Req 4). The session cache applies within one audit
 * only; a new audit re-fetches.
 */

import type { Organ, OrganContext, EvidencePacket, Tolerance } from "../contract/index.ts";
import type { SubClaim } from "../../intake/types.ts";
import {
  sha256Hex,
  sourceFetch,
  RateLimitedError,
  SourceFetchError,
  compareWithTolerance,
} from "../contract/index.ts";

// ── Constants ──────────────────────────────────────────────────────────────

const WB_API_BASE = "https://api.worldbank.org/v2/country";

/** 1% relative tolerance for posted statistics (Req 3.1). */
const STATS_TOLERANCE: Tolerance = { kind: "relative", value: 0.01 };

// ── Country table: common name → ISO alpha-3 ──────────────────────────────
//
// Source: World Bank country list, filtered to countries likely to appear
// in social-media posts about economics and demographics.
// Confirmed at implementation time (2026-11-10) against:
//   https://api.worldbank.org/v2/country?format=json&per_page=300
//
// Design note: entries that are unambiguous abbreviations are included
// (e.g. "USA" → "USA", "UK" → "GBR"). Genuinely ambiguous names (e.g.
// "Congo" for both DRC and Republic of Congo) are entered as multi-code
// arrays to trigger the ambiguous_country path.

type CountryEntry = { code: string } | { codes: string[]; names: string[] };

const COUNTRY_TABLE: Record<string, CountryEntry> = {
  // Americas
  "united states": { code: "USA" },
  "united states of america": { code: "USA" },
  usa: { code: "USA" },
  us: { code: "USA" },
  canada: { code: "CAN" },
  mexico: { code: "MEX" },
  brazil: { code: "BRA" },
  argentina: { code: "ARG" },
  chile: { code: "CHL" },
  colombia: { code: "COL" },
  peru: { code: "PER" },
  venezuela: { code: "VEN" },
  ecuador: { code: "ECU" },
  bolivia: { code: "BOL" },
  uruguay: { code: "URY" },
  paraguay: { code: "PRY" },
  "costa rica": { code: "CRI" },
  panama: { code: "PAN" },
  cuba: { code: "CUB" },
  "puerto rico": { code: "PRI" },
  jamaica: { code: "JAM" },
  haiti: { code: "HTI" },
  "dominican republic": { code: "DOM" },
  guatemala: { code: "GTM" },
  honduras: { code: "HND" },
  "el salvador": { code: "SLV" },
  nicaragua: { code: "NIC" },
  trinidad: { code: "TTO" },
  "trinidad and tobago": { code: "TTO" },
  guyana: { code: "GUY" },
  suriname: { code: "SUR" },
  // Europe
  "united kingdom": { code: "GBR" },
  uk: { code: "GBR" },
  britain: { code: "GBR" },
  "great britain": { code: "GBR" },
  england: { code: "GBR" }, // WB uses GBR for England
  germany: { code: "DEU" },
  france: { code: "FRA" },
  italy: { code: "ITA" },
  spain: { code: "ESP" },
  netherlands: { code: "NLD" },
  holland: { code: "NLD" },
  belgium: { code: "BEL" },
  switzerland: { code: "CHE" },
  austria: { code: "AUT" },
  sweden: { code: "SWE" },
  norway: { code: "NOR" },
  denmark: { code: "DNK" },
  finland: { code: "FIN" },
  poland: { code: "POL" },
  "czech republic": { code: "CZE" },
  czechia: { code: "CZE" },
  hungary: { code: "HUN" },
  romania: { code: "ROU" },
  "slovakia": { code: "SVK" },
  bulgaria: { code: "BGR" },
  croatia: { code: "HRV" },
  serbia: { code: "SRB" },
  greece: { code: "GRC" },
  portugal: { code: "PRT" },
  ireland: { code: "IRL" },
  ukraine: { code: "UKR" },
  russia: { code: "RUS" },
  "russian federation": { code: "RUS" },
  turkey: { code: "TUR" },
  belarus: { code: "BLR" },
  "north macedonia": { code: "MKD" },
  albania: { code: "ALB" },
  "bosnia and herzegovina": { code: "BIH" },
  "bosnia": { code: "BIH" },
  "kosovo": { code: "XKX" },
  montenegro: { code: "MNE" },
  slovenia: { code: "SVN" },
  luxembourg: { code: "LUX" },
  iceland: { code: "ISL" },
  estonia: { code: "EST" },
  latvia: { code: "LVA" },
  lithuania: { code: "LTU" },
  moldova: { code: "MDA" },
  "north cyprus": { code: "CYP" }, // WB uses CYP for Cyprus
  cyprus: { code: "CYP" },
  malta: { code: "MLT" },
  // Asia
  china: { code: "CHN" },
  japan: { code: "JPN" },
  "south korea": { code: "KOR" },
  korea: { code: "KOR" }, // social posts almost always mean South Korea
  india: { code: "IND" },
  indonesia: { code: "IDN" },
  pakistan: { code: "PAK" },
  bangladesh: { code: "BGD" },
  vietnam: { code: "VNM" },
  "viet nam": { code: "VNM" },
  thailand: { code: "THA" },
  malaysia: { code: "MYS" },
  philippines: { code: "PHL" },
  myanmar: { code: "MMR" },
  "sri lanka": { code: "LKA" },
  cambodia: { code: "KHM" },
  laos: { code: "LAO" },
  singapore: { code: "SGP" },
  taiwan: { code: "TWN" },
  "hong kong": { code: "HKG" },
  nepal: { code: "NPL" },
  mongolia: { code: "MNG" },
  "north korea": { code: "PRK" },
  "south korea (republic of korea)": { code: "KOR" },
  // Middle East
  "saudi arabia": { code: "SAU" },
  iran: { code: "IRN" },
  iraq: { code: "IRQ" },
  israel: { code: "ISR" },
  "united arab emirates": { code: "ARE" },
  uae: { code: "ARE" },
  egypt: { code: "EGY" },
  jordan: { code: "JOR" },
  kuwait: { code: "KWT" },
  qatar: { code: "QAT" },
  oman: { code: "OMN" },
  bahrain: { code: "BHR" },
  yemen: { code: "YEM" },
  syria: { code: "SYR" },
  lebanon: { code: "LBN" },
  // Africa
  nigeria: { code: "NGA" },
  "south africa": { code: "ZAF" },
  kenya: { code: "KEN" },
  ghana: { code: "GHA" },
  ethiopia: { code: "ETH" },
  tanzania: { code: "TZA" },
  uganda: { code: "UGA" },
  mozambique: { code: "MOZ" },
  angola: { code: "AGO" },
  cameroon: { code: "CMR" },
  "ivory coast": { code: "CIV" },
  "côte d'ivoire": { code: "CIV" },
  senegal: { code: "SEN" },
  mali: { code: "MLI" },
  niger: { code: "NER" },
  "burkina faso": { code: "BFA" },
  morocco: { code: "MAR" },
  algeria: { code: "DZA" },
  tunisia: { code: "TUN" },
  libya: { code: "LBY" },
  sudan: { code: "SDN" },
  somalia: { code: "SOM" },
  rwanda: { code: "RWA" },
  zimbabwe: { code: "ZWE" },
  zambia: { code: "ZMB" },
  botswana: { code: "BWA" },
  namibia: { code: "NAM" },
  madagascar: { code: "MDG" },
  congo: {
    codes: ["COD", "COG"],
    names: ["Democratic Republic of the Congo (COD)", "Republic of Congo (COG)"],
  },
  "democratic republic of the congo": { code: "COD" },
  "republic of the congo": { code: "COG" },
  "drc": { code: "COD" },
  "south sudan": { code: "SSD" },
  // Pacific / Oceania
  australia: { code: "AUS" },
  "new zealand": { code: "NZL" },
  "papua new guinea": { code: "PNG" },
  fiji: { code: "FJI" },
};

// ── Indicator table: common name → { code, name, unit, conversions? } ──────
//
// Indicator codes confirmed against World Bank Indicators API (2026-11-10):
//   https://api.worldbank.org/v2/indicator?format=json&per_page=50
//   and individual indicator pages on data.worldbank.org.
//
// Conversion rules: only add when a deterministic scalar conversion exists
// and the source unit is the published World Bank unit (Req 3.3).

interface IndicatorEntry {
  /** World Bank indicator code */
  code: string;
  /** Published name as returned by the API */
  name: string;
  /** Published unit string */
  unit: string;
  /** Optional alias list (lower-cased) that also map here */
  aliases?: string[];
  /** Deterministic unit conversions: target unit → scale factor */
  conversions?: Record<string, number>;
}

// Published indicator names and units confirmed from World Bank API indicator
// metadata at https://api.worldbank.org/v2/indicator/{code}?format=json
const INDICATOR_TABLE: Record<string, IndicatorEntry> = {
  // Population
  population: {
    code: "SP.POP.TOTL",
    name: "Population, total",
    unit: "persons",
    aliases: ["total population", "pop"],
    conversions: {
      // Allow billions and millions as stated values when the post rounds
      "billion": 1e9,
      "millions": 1e6,
      "million": 1e6,
    },
  },
  "population growth": {
    code: "SP.POP.GROW",
    name: "Population growth (annual %)",
    unit: "annual %",
    aliases: ["pop growth"],
  },
  // GDP / National accounts
  gdp: {
    code: "NY.GDP.MKTP.CD",
    name: "GDP (current US$)",
    unit: "current US$",
    aliases: ["gross domestic product"],
  },
  "gdp growth": {
    code: "NY.GDP.MKTP.KD.ZG",
    name: "GDP growth (annual %)",
    unit: "annual %",
    aliases: ["gdp annual growth", "economic growth"],
  },
  "gdp per capita": {
    code: "NY.GDP.PCAP.CD",
    name: "GDP per capita (current US$)",
    unit: "current US$",
    aliases: ["gdp per person", "income per capita", "gdp per head"],
  },
  "gni per capita": {
    code: "NY.GNP.PCAP.CD",
    name: "GNI per capita, Atlas method (current US$)",
    unit: "current US$",
    aliases: ["gnp per capita"],
  },
  // Inflation / Prices
  inflation: {
    code: "FP.CPI.TOTL.ZG",
    name: "Inflation, consumer prices (annual %)",
    unit: "annual %",
    aliases: [
      "consumer price inflation",
      "cpi inflation",
      "inflation rate",
      "consumer inflation",
    ],
  },
  // Trade
  exports: {
    code: "NE.EXP.GNFS.CD",
    name: "Exports of goods and services (current US$)",
    unit: "current US$",
    aliases: ["total exports"],
  },
  imports: {
    code: "NE.IMP.GNFS.CD",
    name: "Imports of goods and services (current US$)",
    unit: "current US$",
    aliases: ["total imports"],
  },
  // Labour / Poverty
  unemployment: {
    code: "SL.UEM.TOTL.ZS",
    name: "Unemployment, total (% of total labor force) (modeled ILO estimate)",
    unit: "% of labor force",
    aliases: ["unemployment rate", "jobless rate"],
  },
  "poverty rate": {
    code: "SI.POV.DDAY",
    name: "Poverty headcount ratio at $2.15 a day (2017 PPP) (% of population)",
    unit: "% of population",
    aliases: ["poverty headcount", "extreme poverty rate"],
  },
  // Health / Social
  "life expectancy": {
    code: "SP.DYN.LE00.IN",
    name: "Life expectancy at birth, total (years)",
    unit: "years",
    aliases: ["life expectancy at birth"],
  },
  "infant mortality": {
    code: "SP.DYN.IMRT.IN",
    name: "Mortality rate, infant (per 1,000 live births)",
    unit: "per 1,000 live births",
    aliases: ["infant mortality rate"],
  },
  // Energy
  "co2 emissions": {
    code: "EN.ATM.CO2E.KT",
    name: "CO2 emissions (kt)",
    unit: "kt",
    aliases: ["carbon dioxide emissions", "co2"],
  },
  // Education
  "literacy rate": {
    code: "SE.ADT.LITR.ZS",
    name: "Literacy rate, adult total (% of people ages 15 and above)",
    unit: "% of adults",
    aliases: ["adult literacy rate"],
  },
  // Government
  "government debt": {
    code: "GC.DOD.TOTL.GD.ZS",
    name: "Central government debt, total (% of GDP)",
    unit: "% of GDP",
    aliases: ["national debt", "public debt"],
  },
  "foreign reserves": {
    code: "FI.RES.TOTL.CD",
    name: "Total reserves (includes gold, current US$)",
    unit: "current US$",
    aliases: ["international reserves", "forex reserves"],
  },
};

// Build reverse lookup: alias → canonical key
const INDICATOR_ALIAS_MAP = new Map<string, string>();
for (const [key, entry] of Object.entries(INDICATOR_TABLE)) {
  INDICATOR_ALIAS_MAP.set(key, key);
  for (const alias of entry.aliases ?? []) {
    INDICATOR_ALIAS_MAP.set(alias, key);
  }
}

// ── World Bank API response shape ──────────────────────────────────────────

interface WBMeta {
  page: number;
  pages: number;
  per_page: number;
  total: number;
  sourceid?: string;
  lastupdated?: string;
}

interface WBDataPoint {
  indicator: { id: string; value: string };
  country: { id: string; value: string };
  countryiso3code: string;
  date: string;        // "2023"
  value: number | null;
  unit: string;
  obs_status: string;
  decimal: number;
}

type WBResponse = [WBMeta, WBDataPoint[]];

// ── Statistics Organ ───────────────────────────────────────────────────────

export class StatisticsOrgan implements Organ {
  readonly domain = "statistic";

  async verify(sc: SubClaim, ctx: OrganContext): Promise<EvidencePacket> {
    const { cache, signal } = ctx;
    const fetchedAt = nowIso();

    // ── 1. Resolve year (Req 1.2) ──────────────────────────────────────────
    const year = extractYear(sc);
    if (year === null) {
      return this._unverifiablePacket(
        sc,
        "missing_year",
        "boltseam://statistics/unverifiable/missing_year",
        fetchedAt,
        "No year found in sub-claim entities (year) or dateExpr. " +
          "A statistic without a year cannot be settled — the value changes annually.",
        "no fetch attempted — missing year (Req 1.2)",
      );
    }

    // ── 2. Resolve country (Req 1.3, 1.4) ──────────────────────────────────
    const countryRaw = extractString(sc.entities["country"]) ?? null;
    if (countryRaw === null) {
      return this._unverifiablePacket(
        sc,
        "missing_country",
        "boltseam://statistics/unverifiable/missing_country",
        fetchedAt,
        "No country found in sub-claim entities (country). Cannot query without a country.",
        "no fetch attempted — missing country (Req 1.3)",
      );
    }

    const countryResult = resolveCountry(countryRaw);
    if (countryResult.kind === "not_found") {
      return this._unverifiablePacket(
        sc,
        "missing_country",
        "boltseam://statistics/unverifiable/missing_country",
        fetchedAt,
        `Country name "${countryRaw}" is not in the checked-in country table. ` +
          "No fuzzy match is attempted; add the country to the table to verify this claim.",
        "no fetch attempted — country not in table (Req 1.3)",
      );
    }
    if (countryResult.kind === "ambiguous") {
      return this._unverifiablePacket(
        sc,
        "ambiguous_country",
        "boltseam://statistics/unverifiable/ambiguous_country",
        fetchedAt,
        `Country name "${countryRaw}" is ambiguous. Candidates: ${countryResult.candidates.join("; ")}. ` +
          "Specify the country more precisely.",
        "no fetch attempted — ambiguous country (Req 1.4)",
      );
    }

    const isoCode = countryResult.code;

    // ── 3. Resolve indicator (Req 2.1, 2.2) ────────────────────────────────
    const indicatorRaw = extractString(sc.entities["indicator"]) ?? null;
    if (indicatorRaw === null) {
      return this._unverifiablePacket(
        sc,
        "unknown_indicator",
        "boltseam://statistics/unverifiable/unknown_indicator",
        fetchedAt,
        "No indicator found in sub-claim entities (indicator). Cannot query without an indicator.",
        "no fetch attempted — missing indicator (Req 2.2)",
      );
    }

    const indicatorKey = resolveIndicatorKey(indicatorRaw);
    if (indicatorKey === null) {
      return this._unverifiablePacket(
        sc,
        "unknown_indicator",
        "boltseam://statistics/unverifiable/unknown_indicator",
        fetchedAt,
        `Indicator name "${indicatorRaw}" is not in the checked-in indicator table. ` +
          "No approximation is attempted; add the indicator to the table to verify this claim.",
        "no fetch attempted — indicator not in table (Req 2.2)",
      );
    }

    const indicatorEntry = INDICATOR_TABLE[indicatorKey]!;

    // ── 4. Check unit compatibility (Req 3.3) ──────────────────────────────
    const claimedUnit = sc.unit ?? null;
    let unitScale = 1;

    if (claimedUnit !== null) {
      const claimedUnitNorm = claimedUnit.toLowerCase().trim();
      const publishedUnitNorm = indicatorEntry.unit.toLowerCase().trim();
      if (claimedUnitNorm !== publishedUnitNorm) {
        // Check if there is a deterministic conversion for this unit
        const scale = indicatorEntry.conversions?.[claimedUnitNorm] ?? null;
        if (scale === null) {
          return this._unverifiablePacket(
            sc,
            "unknown_indicator",
            "boltseam://statistics/unverifiable/unit_mismatch",
            fetchedAt,
            `Claimed unit "${claimedUnit}" differs from published unit "${indicatorEntry.unit}" for ` +
              `indicator "${indicatorEntry.name}". No deterministic conversion is defined for this pair. ` +
              "Verdict cannot be computed without silent unit substitution (Req 3.3).",
            "no fetch attempted — unit mismatch (Req 3.3)",
          );
        }
        unitScale = scale;
      }
    }

    // ── 5. Fetch from World Bank API ────────────────────────────────────────
    const url = buildUrl(isoCode, indicatorEntry.code, year);

    let body: string;
    let liveFetchedAt: string;
    let fromCacheFlag: boolean;

    try {
      const result = await sourceFetch(url, cache, signal);
      body = result.body;
      liveFetchedAt = result.fetchedAt;
      fromCacheFlag = result.fromCache;
    } catch (err) {
      if (err instanceof RateLimitedError) {
        return this._errorPacket(sc, "rate_limited", url, nowIso());
      }
      if (err instanceof SourceFetchError) {
        return this._errorPacket(sc, "http_error", url, nowIso());
      }
      return this._errorPacket(sc, "http_error", url, nowIso());
    }

    // ── 6. Parse response ───────────────────────────────────────────────────
    let parsed: WBResponse;
    try {
      parsed = JSON.parse(body) as WBResponse;
      if (
        !Array.isArray(parsed) ||
        parsed.length < 2 ||
        !Array.isArray(parsed[1])
      ) {
        return this._errorPacket(sc, "parse_error", url, liveFetchedAt);
      }
    } catch {
      return this._errorPacket(sc, "parse_error", url, liveFetchedAt);
    }

    const dataPoints = parsed[1];

    // ── 7. Find value for the requested year ────────────────────────────────
    const dataPoint = dataPoints.find((d) => d.date === String(year)) ?? null;
    const rawValue = dataPoint?.value ?? null;

    const rawSha256 = await sha256Hex(body);
    const baseProvenance = {
      source: "World Bank Indicators API",
      requestUrl: url,
      fetchedAt: liveFetchedAt,
      rawExcerpt: body.slice(0, 2048),
      rawSha256,
      fromCache: fromCacheFlag,
      notes: [
        `Country: ${countryRaw} → ISO alpha-3: ${isoCode}`,
        `Indicator: ${indicatorRaw} → ${indicatorEntry.code} (${indicatorEntry.name})`,
        `Requested year: ${year}`,
        `Published unit: ${indicatorEntry.unit}`,
        `Fetch method: direct browser (World Bank API allows CORS) — no proxy`,
        `Fetch time: ${liveFetchedAt} UTC — World Bank figures are periodically revised; this verdict reflects today's published value`,
      ].join("\n"),
    };

    // ── 8. Null value → unverifiable/no_value_for_year (Req 3.4) ───────────
    if (rawValue === null) {
      const noDataNote = dataPoints.length === 0
        ? `The API returned no data points for ${isoCode}/${indicatorEntry.code}/${year}. ` +
          "This indicator may not be reported for this country or year."
        : `The API returned a null value for ${isoCode}/${indicatorEntry.code}/${year}. ` +
          "No data is available for this country/indicator/year combination.";

      return {
        subClaimId: sc.id,
        organ: "statistics",
        verdict: "unverifiable",
        reason: "no_value_for_year",
        claimedValue: sc.statedValue,
        observedValue: null,
        unit: indicatorEntry.unit,
        tolerance: null,
        notes: [],
        provenance: {
          source: baseProvenance.source,
          requestUrl: baseProvenance.requestUrl,
          fetchedAt: baseProvenance.fetchedAt,
          rawExcerpt: baseProvenance.rawExcerpt + "\n" + noDataNote,
          rawSha256: baseProvenance.rawSha256,
          fromCache: baseProvenance.fromCache,
        },
      };
    }

    // ── 9. Apply unit scale to claimed value if needed ──────────────────────
    const claimedValueScaled =
      sc.statedValue !== null ? sc.statedValue * unitScale : null;

    // ── 10. No stated value — report observed but cannot compare ─────────────
    if (claimedValueScaled === null) {
      return {
        subClaimId: sc.id,
        organ: "statistics",
        verdict: "unverifiable",
        reason: "missing_operands",
        claimedValue: null,
        observedValue: rawValue,
        unit: indicatorEntry.unit,
        tolerance: null,
        notes: [],
        provenance: {
          source: baseProvenance.source,
          requestUrl: baseProvenance.requestUrl,
          fetchedAt: baseProvenance.fetchedAt,
          rawExcerpt:
            baseProvenance.rawExcerpt +
            `\nObserved ${indicatorEntry.name} for ${countryRaw} in ${year}: ${rawValue} ${indicatorEntry.unit}` +
            `\n${baseProvenance.notes}`,
          rawSha256: baseProvenance.rawSha256,
          fromCache: baseProvenance.fromCache,
        },
      };
    }

    // ── 11. Compare ──────────────────────────────────────────────────────────
    const { verdict } = compareWithTolerance(
      claimedValueScaled,
      rawValue,
      STATS_TOLERANCE,
    );

    const observedYear = dataPoint?.date ?? String(year);
    const comparisonNote =
      `Claimed: ${sc.statedValue}${claimedUnit ? " " + claimedUnit : ""}` +
      (unitScale !== 1 ? ` (scaled to ${claimedValueScaled} ${indicatorEntry.unit})` : "") +
      `; Observed: ${rawValue} ${indicatorEntry.unit} (year: ${observedYear}).\n` +
      `Tolerance: 1% relative. Verdict: ${verdict}.\n` +
      baseProvenance.notes;

    return {
      subClaimId: sc.id,
      organ: "statistics",
      verdict,
      reason: null,
      claimedValue: claimedValueScaled,
      observedValue: rawValue,
      unit: indicatorEntry.unit,
      tolerance: STATS_TOLERANCE,
      notes: [],
      provenance: {
        source: baseProvenance.source,
        requestUrl: baseProvenance.requestUrl,
        fetchedAt: baseProvenance.fetchedAt,
        rawExcerpt:
          baseProvenance.rawExcerpt +
          "\n" +
          comparisonNote,
        rawSha256: baseProvenance.rawSha256,
        fromCache: baseProvenance.fromCache,
      },
    };
  }

  // ── Packet factories ───────────────────────────────────────────────────

  private _unverifiablePacket(
    sc: SubClaim,
    reason: import("../contract/types.ts").ReasonCode,
    requestUrl: string,
    fetchedAt: string,
    rawExcerpt: string,
    rawSha256NullReason: string,
  ): EvidencePacket {
    return {
      subClaimId: sc.id,
      organ: "statistics",
      verdict: "unverifiable",
      reason,
      claimedValue: sc.statedValue,
      observedValue: null,
      unit: sc.unit,
      tolerance: null,
      notes: [],
      provenance: {
        source: "World Bank Indicators API",
        requestUrl,
        fetchedAt,
        rawExcerpt,
        rawSha256: null,
        rawSha256NullReason,
      },
    };
  }

  private _errorPacket(
    sc: SubClaim,
    reason: "rate_limited" | "http_error" | "parse_error",
    requestUrl: string,
    fetchedAt: string,
  ): EvidencePacket {
    return {
      subClaimId: sc.id,
      organ: "statistics",
      verdict: "source_error",
      reason,
      claimedValue: sc.statedValue,
      observedValue: null,
      unit: sc.unit,
      tolerance: null,
      notes: [],
      provenance: {
        source: "World Bank Indicators API",
        requestUrl,
        fetchedAt,
        rawExcerpt: "",
        rawSha256: null,
        rawSha256NullReason: `fetch failed with reason: ${reason}`,
      },
    };
  }
}

// ── Utilities ──────────────────────────────────────────────────────────────

function nowIso(): string {
  return new Date().toISOString().replace(/\.\d+Z$/, "Z");
}

function buildUrl(isoCode: string, indicatorCode: string, year: number): string {
  const params = new URLSearchParams({
    date: String(year),
    format: "json",
    per_page: "1",
  });
  return `${WB_API_BASE}/${isoCode}/indicator/${indicatorCode}?${params.toString()}`;
}

function extractString(v: string | number | null | undefined): string | undefined {
  if (typeof v === "string" && v.length > 0) return v;
  return undefined;
}

/** Extract the year from entities.year or dateExpr. Returns null if absent. */
function extractYear(sc: SubClaim): number | null {
  const yearEntity = sc.entities["year"];

  if (typeof yearEntity === "number") {
    const y = Math.round(yearEntity);
    if (y >= 1960 && y <= 2100) return y;
  }

  if (typeof yearEntity === "string" && /^\d{4}$/.test(yearEntity.trim())) {
    const y = parseInt(yearEntity.trim(), 10);
    if (y >= 1960 && y <= 2100) return y;
  }

  // Fall back to dateExpr: extract a 4-digit year
  const dateExpr = (sc.dateExpr ?? "").trim();
  const match = dateExpr.match(/\b((?:19|20)\d{2})\b/);
  if (match) {
    const y = parseInt(match[1], 10);
    if (y >= 1960 && y <= 2100) return y;
  }

  return null;
}

/** Resolve a country name to an ISO alpha-3 code using the checked-in table. */
type CountryResolution =
  | { kind: "ok"; code: string }
  | { kind: "not_found" }
  | { kind: "ambiguous"; candidates: string[] };

function resolveCountry(name: string): CountryResolution {
  const key = name.toLowerCase().trim();
  const entry = COUNTRY_TABLE[key];

  if (entry === undefined) return { kind: "not_found" };

  if ("code" in entry) return { kind: "ok", code: entry.code };

  // Ambiguous entry
  return { kind: "ambiguous", candidates: entry.names };
}

/** Resolve an indicator name to its canonical table key, or null if unknown. */
function resolveIndicatorKey(name: string): string | null {
  const key = name.toLowerCase().trim();
  return INDICATOR_ALIAS_MAP.get(key) ?? null;
}
