/**
 * Sky Organ — historical weather verification via Open-Meteo.
 *
 * Endpoints confirmed against Open-Meteo documentation (confirmed 2026-11-02):
 *
 *   Geocoding:
 *     GET https://geocoding-api.open-meteo.com/v1/search
 *       ?name={placeName}&count=5&language=en&format=json
 *     - No authentication required.
 *     - Returns up to `count` matching places with lat/lon, country, admin region.
 *     - Ref: https://open-meteo.com/en/docs/geocoding-api
 *
 *   Archive (historical weather):
 *     GET https://archive-api.open-meteo.com/v1/archive
 *       ?latitude={lat}&longitude={lon}
 *       &start_date={YYYY-MM-DD}&end_date={YYYY-MM-DD}
 *       &daily=precipitation_sum,temperature_2m_max,temperature_2m_min,temperature_2m_mean
 *       &timezone=GMT
 *     - No authentication required.
 *     - Returns daily aggregates from 1940-01-01 through approximately 5–7 days
 *       before today (rolling lag). Future dates or dates past the lag return an
 *       error or empty data array.
 *     - timezone=GMT: daily values are anchored to UTC calendar days. The packet
 *       records this explicitly so a reader knows no local-timezone shift was applied.
 *     - Ref: https://open-meteo.com/en/docs/historical-weather-api
 *
 * CORS: Both APIs set Access-Control-Allow-Origin: * — direct browser fetch is fine.
 *       Proxy decision: DIRECT (no proxy needed). Recorded in build log.
 *
 * Archive earliest available date: 1940-01-01 (per documentation).
 * Archive lag: approximately 5 days behind today; exact availability is checked
 * from the API response — if the returned daily.time array is empty or ends before
 * the requested end_date, the missing dates are marked data_not_yet_available.
 *
 * Rain rule (Req 2.2):
 *   A day is a rain day iff precipitation_sum > 0 mm. Exactly 0 mm → dry day.
 *
 * Temperature tolerance (Req 3.3): 1 °C absolute (posters round temperatures).
 *
 * Supported sub-claim kinds (entities.claimType):
 *   "rain"         — asserts rain or no-rain over a date range
 *   "temperature"  — asserts a temperature (max/min/mean selected by claimType variant)
 *
 * Default when claimType is absent: inferred from statedValue and unit context.
 */

import type { Organ, OrganContext, EvidencePacket, Tolerance } from "../contract/index.ts";
import type { SubClaim } from "../../intake/types.ts";
import {
  sha256Hex,
  sourceFetch,
  RateLimitedError,
  SourceFetchError,
} from "../contract/index.ts";

// ── Constants ──────────────────────────────────────────────────────────────

const GEOCODING_BASE = "https://geocoding-api.open-meteo.com/v1/search";
const ARCHIVE_BASE = "https://archive-api.open-meteo.com/v1/archive";

/** Earliest date covered by the Open-Meteo archive. */
const ARCHIVE_EARLIEST = "1940-01-01";

/** Temperature tolerance: 1 °C absolute (Req 3.3). */
const TEMP_TOLERANCE: Tolerance = { kind: "absolute", value: 1, unit: "°C" };

// ── Open-Meteo API response shapes ────────────────────────────────────────

interface GeocodingResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  admin1?: string;
  country_code?: string;
}

interface GeocodingResponse {
  results?: GeocodingResult[];
  generationtime_ms?: number;
}

interface ArchiveResponse {
  latitude: number;
  longitude: number;
  daily_units?: Record<string, string>;
  daily?: {
    time: string[];
    precipitation_sum: (number | null)[];
    temperature_2m_max: (number | null)[];
    temperature_2m_min: (number | null)[];
    temperature_2m_mean: (number | null)[];
  };
  error?: boolean;
  reason?: string;
}

// ── Resolved place ──────────────────────────────────────────────────────────

interface ResolvedPlace {
  displayName: string;
  latitude: number;
  longitude: number;
}

// ── Sky Organ ──────────────────────────────────────────────────────────────

export class SkyOrgan implements Organ {
  readonly domain = "weather";

  async verify(sc: SubClaim, ctx: OrganContext): Promise<EvidencePacket> {
    const { cache, signal, anchorDate } = ctx;

    // ── 1. Extract place and date range from sub-claim ─────────────────────
    const placeName = extractPlace(sc);
    if (placeName === null) {
      return this._unverifiablePacket(sc, "place_not_found", nowIso(),
        "boltseam://sky/unverifiable/no_place_entity",
        "No place name found in sub-claim entities (city, place, or location).",
        "no fetch attempted — no place entity");
    }

    const dateRange = extractDateRange(sc, anchorDate);
    if (dateRange === null) {
      return this._unverifiablePacket(sc, "unknown_date", nowIso(),
        "boltseam://sky/unverifiable/unknown_date",
        `Could not resolve dateExpr "${sc.dateExpr ?? "(none)"}" to a concrete date range.`,
        "no fetch attempted — unresolvable dateExpr");
    }
    const { startDate, endDate } = dateRange;

    // ── 2. Coverage check (Req 5) ──────────────────────────────────────────
    const today = anchorDate.slice(0, 10); // YYYY-MM-DD
    if (startDate < ARCHIVE_EARLIEST) {
      return this._unverifiablePacket(sc, "date_out_of_range", nowIso(),
        "boltseam://sky/unverifiable/date_out_of_range",
        `Requested start date ${startDate} is before the archive's earliest available date (${ARCHIVE_EARLIEST}).`,
        "no fetch attempted — date before archive start");
    }
    if (endDate > today) {
      return this._unverifiablePacket(sc, "data_not_yet_available", nowIso(),
        "boltseam://sky/unverifiable/data_not_yet_available",
        `Requested end date ${endDate} is in the future (anchor date: ${today}). The archive covers past dates only.`,
        "no fetch attempted — future date");
    }

    // ── 3. Hour-precision check (Req 4) ────────────────────────────────────
    const hourPrecision = detectHourPrecision(sc);

    // ── 4. Geocode the place ───────────────────────────────────────────────
    const geoUrl = buildGeoUrl(placeName);
    let geoBody: string;
    let geoFetchedAt: string;
    let geoFromCache: boolean;

    try {
      const geoResult = await sourceFetch(geoUrl, cache, signal);
      geoBody = geoResult.body;
      geoFetchedAt = geoResult.fetchedAt;
      geoFromCache = geoResult.fromCache;
    } catch (err) {
      return this._sourceErrorPacket(sc, rateLimitedOrHttp(err), geoUrl, nowIso(),
        "Geocoding API fetch failed.",
        "geocoding fetch failed — no hash available");
    }

    let geoResponse: GeocodingResponse;
    try {
      geoResponse = JSON.parse(geoBody) as GeocodingResponse;
    } catch {
      return this._sourceErrorPacket(sc, "parse_error", geoUrl, nowIso(),
        "Geocoding API returned unparseable JSON.",
        "parse error — no hash available");
    }

    const geoSha256 = await sha256Hex(geoBody);
    const geoProvenance = {
      source: "Open-Meteo Geocoding API",
      requestUrl: geoUrl,
      fetchedAt: geoFetchedAt,
      rawExcerpt: geoBody.slice(0, 2048),
      rawSha256: geoSha256,
      fromCache: geoFromCache,
      fixture: undefined as boolean | undefined,
    };

    // No results (Req 1.2)
    const results = geoResponse.results ?? [];
    if (results.length === 0) {
      return {
        subClaimId: sc.id,
        organ: "sky",
        verdict: "unverifiable",
        reason: "place_not_found",
        claimedValue: sc.statedValue,
        observedValue: null,
        unit: sc.unit,
        tolerance: null,
        notes: [],
        provenance: {
          ...geoProvenance,
          rawExcerpt: geoProvenance.rawExcerpt +
            `\nGeocoding API returned no results for place: "${placeName}".`,
        },
      };
    }

    // Ambiguity check (Req 1.3): if multiple results whose coordinates differ
    // enough to change the verdict, return partially_supported with all candidates.
    if (results.length > 1 && couldAffectVerdict(results)) {
      const candidates = results.map(formatCandidate);
      return {
        subClaimId: sc.id,
        organ: "sky",
        verdict: "partially_supported",
        reason: "ambiguous_place",
        claimedValue: sc.statedValue ?? 0,
        observedValue: 0,
        unit: sc.unit ?? "mm",
        tolerance: { kind: "absolute", value: 0, unit: sc.unit ?? "mm" },
        notes: [],
        provenance: {
          ...geoProvenance,
          rawExcerpt: geoProvenance.rawExcerpt +
            `\nAmbiguous place "${placeName}". Multiple candidates:\n` +
            candidates.map((c, i) => `  ${i + 1}. ${c}`).join("\n") +
            "\nThe claim cannot be settled without specifying which place was meant.",
        },
      };
    }

    // Use the first (best-match) result
    const place: ResolvedPlace = {
      displayName: formatCandidate(results[0]),
      latitude: results[0].latitude,
      longitude: results[0].longitude,
    };

    // ── 5. Fetch archive data ──────────────────────────────────────────────
    const archiveUrl = buildArchiveUrl(place.latitude, place.longitude, startDate, endDate);
    let archiveBody: string;
    let archiveFetchedAt: string;
    let archiveFromCache: boolean;

    try {
      const archiveResult = await sourceFetch(archiveUrl, cache, signal);
      archiveBody = archiveResult.body;
      archiveFetchedAt = archiveResult.fetchedAt;
      archiveFromCache = archiveResult.fromCache;
    } catch (err) {
      return this._sourceErrorPacket(sc, rateLimitedOrHttp(err), archiveUrl, nowIso(),
        `Archive API fetch failed for ${place.displayName} (${startDate} – ${endDate}).`,
        "archive fetch failed — no hash available");
    }

    let archiveResponse: ArchiveResponse;
    try {
      archiveResponse = JSON.parse(archiveBody) as ArchiveResponse;
    } catch {
      return this._sourceErrorPacket(sc, "parse_error", archiveUrl, nowIso(),
        "Archive API returned unparseable JSON.",
        "parse error — no hash available");
    }

    if (archiveResponse.error === true) {
      return this._sourceErrorPacket(sc, "http_error", archiveUrl, nowIso(),
        `Archive API returned an error: ${archiveResponse.reason ?? "unknown"}`,
        "API error — no hash available");
    }

    const archiveSha256 = await sha256Hex(archiveBody);
    const archiveProvenance = {
      source: "Open-Meteo Archive API",
      requestUrl: archiveUrl,
      fetchedAt: archiveFetchedAt,
      rawExcerpt: archiveBody.slice(0, 2048),
      rawSha256: archiveSha256,
      fromCache: archiveFromCache,
      fixture: undefined as boolean | undefined,
    };

    // ── 6. Check archive coverage ──────────────────────────────────────────
    const daily = archiveResponse.daily;
    if (daily === undefined || daily.time.length === 0) {
      return {
        subClaimId: sc.id,
        organ: "sky",
        verdict: "unverifiable",
        reason: "data_not_yet_available",
        claimedValue: sc.statedValue,
        observedValue: null,
        unit: sc.unit,
        tolerance: null,
        notes: [],
        provenance: combineProvenance(geoProvenance, archiveProvenance,
          `Place: ${place.displayName} (lat=${place.latitude}, lon=${place.longitude})\n` +
          `Requested: ${startDate} – ${endDate}\n` +
          "Archive returned no data for the requested date range."),
      };
    }

    // Check if any requested dates are missing from the response
    const availableDates = new Set(daily.time);
    const requestedDates = expandDateRange(startDate, endDate);
    const missingDates = requestedDates.filter((d) => !availableDates.has(d));
    if (missingDates.length > 0) {
      return {
        subClaimId: sc.id,
        organ: "sky",
        verdict: "unverifiable",
        reason: "data_not_yet_available",
        claimedValue: sc.statedValue,
        observedValue: null,
        unit: sc.unit,
        tolerance: null,
        notes: [],
        provenance: combineProvenance(geoProvenance, archiveProvenance,
          `Place: ${place.displayName} (lat=${place.latitude}, lon=${place.longitude})\n` +
          `Requested: ${startDate} – ${endDate}\n` +
          `Missing dates (not yet in archive): ${missingDates.join(", ")}`),
      };
    }

    // ── 7. Build per-day data ──────────────────────────────────────────────
    const dayData = daily.time.map((date, i) => ({
      date,
      precipitation: daily.precipitation_sum[i] ?? null,
      tempMax: daily.temperature_2m_max[i] ?? null,
      tempMin: daily.temperature_2m_min[i] ?? null,
      tempMean: daily.temperature_2m_mean[i] ?? null,
    }));

    const placeNote =
      `Place: ${place.displayName} (lat=${place.latitude}, lon=${place.longitude})\n` +
      `Date range: ${startDate} – ${endDate} (timezone: GMT/UTC calendar days)\n` +
      "Fetch method: direct browser (no proxy; both Open-Meteo APIs allow CORS)\n";

    // ── 8. Determine claim type and dispatch ───────────────────────────────
    const claimType = detectClaimType(sc);

    if (claimType === "temperature") {
      return this._verifyTemperature(sc, dayData, hourPrecision, placeNote,
        geoProvenance, archiveProvenance);
    }

    // Default: rain claim
    return this._verifyRain(sc, dayData, hourPrecision, placeNote,
      geoProvenance, archiveProvenance);
  }

  // ── Rain verification (Req 2) ────────────────────────────────────────────

  private _verifyRain(
    sc: SubClaim,
    dayData: DayData[],
    hourPrecision: boolean,
    placeNote: string,
    geoProv: ProvenanceInput,
    archiveProv: ProvenanceInput,
  ): EvidencePacket {
    const wetDays = dayData.filter((d) => d.precipitation !== null && d.precipitation > 0);
    const dryDays = dayData.filter((d) => d.precipitation !== null && d.precipitation <= 0);
    const noRainAsserted = isNoRainClaim(sc);

    // Build day summary for rawExcerpt
    const daySummary = dayData.map((d) =>
      `  ${d.date}: precipitation = ${d.precipitation ?? "null"} mm` +
      (d.precipitation !== null && d.precipitation > 0 ? " ← rain day" : " (dry)")
    ).join("\n");

    const baseNote = placeNote +
      `Rain rule: precipitation_sum > 0 mm → rain day; = 0 mm → dry day (Req 2.2)\n` +
      `Daily precipitation values:\n${daySummary}\n`;

    // Tolerance for rain claims: exact threshold (> 0 mm), no fuzziness
    const rainTolerance: Tolerance = { kind: "absolute", value: 0, unit: "mm" };

    // Hour-precision cap (Req 4)
    if (hourPrecision) {
      const totalPrecip = wetDays.reduce((s, d) => s + (d.precipitation ?? 0), 0);
      return {
        subClaimId: sc.id,
        organ: "sky",
        verdict: "partially_supported",
        reason: "hourly_not_available",
        claimedValue: sc.statedValue ?? 0,
        observedValue: totalPrecip,
        unit: "mm",
        tolerance: rainTolerance,
        notes: [],
        provenance: combineProvenance(geoProv, archiveProv,
          baseNote +
          "Hour-precision requested but only daily aggregates are available. " +
          "Verdict capped at partially_supported (Req 4.1)."),
      };
    }

    if (noRainAsserted) {
      // Claim: no rain over the whole range
      if (wetDays.length > 0) {
        // Contradicted: at least one wet day (Req 2.3)
        const wetList = wetDays.map((d) => `${d.date} (${d.precipitation} mm)`).join(", ");
        const totalObserved = wetDays.reduce((s, d) => s + (d.precipitation ?? 0), 0);
        return {
          subClaimId: sc.id,
          organ: "sky",
          verdict: "contradicted",
          reason: null,
          claimedValue: 0,
          observedValue: totalObserved,
          unit: "mm",
          tolerance: rainTolerance,
          notes: [],
          provenance: combineProvenance(geoProv, archiveProv,
            baseNote +
            `Claim: no rain over the range. Wet days found: ${wetList}. Verdict: contradicted.`),
        };
      }
      // Supported: all days dry (Req 2.4)
      return {
        subClaimId: sc.id,
        organ: "sky",
        verdict: "supported",
        reason: null,
        claimedValue: 0,
        observedValue: 0,
        unit: "mm",
        tolerance: rainTolerance,
        notes: [],
        provenance: combineProvenance(geoProv, archiveProv,
          baseNote +
          `Claim: no rain over the range. All ${dryDays.length} day(s) had 0 mm precipitation. Verdict: supported.`),
      };
    }

    // Claim: rain on a specific day (Req 2.5)
    const anyWet = wetDays.length > 0;
    return {
      subClaimId: sc.id,
      organ: "sky",
      verdict: anyWet ? "supported" : "contradicted",
      reason: null,
      claimedValue: sc.statedValue ?? 1,
      observedValue: anyWet ? (wetDays[0]?.precipitation ?? 0) : 0,
      unit: "mm",
      tolerance: rainTolerance,
      notes: [],
      provenance: combineProvenance(geoProv, archiveProv,
        baseNote +
        (anyWet
          ? `Claim: rain. Observed rain on: ${wetDays.map((d) => d.date).join(", ")}. Verdict: supported.`
          : "Claim: rain. No rain day found in the range. Verdict: contradicted.")),
    };
  }

  // ── Temperature verification (Req 3) ────────────────────────────────────

  private _verifyTemperature(
    sc: SubClaim,
    dayData: DayData[],
    hourPrecision: boolean,
    placeNote: string,
    geoProv: ProvenanceInput,
    archiveProv: ProvenanceInput,
  ): EvidencePacket {
    const aggregate = selectTemperatureAggregate(sc);
    const claimedTemp = sc.statedValue;

    if (claimedTemp === null) {
      return {
        subClaimId: sc.id,
        organ: "sky",
        verdict: "unverifiable",
        reason: "missing_operands",
        claimedValue: null,
        observedValue: null,
        unit: "°C",
        tolerance: null,
        notes: [],
        provenance: combineProvenance(geoProv, archiveProv,
          placeNote + "No claimed temperature value found in sub-claim (statedValue is null)."),
      };
    }

    // Build day summary
    const daySummary = dayData.map((d) =>
      `  ${d.date}: max=${d.tempMax ?? "null"}°C, min=${d.tempMin ?? "null"}°C, mean=${d.tempMean ?? "null"}°C`
    ).join("\n");

    const aggregateNote =
      `Temperature aggregate used: ${aggregate.label} (${aggregate.reasoning})\n` +
      `Tolerance: 1 °C absolute (posters round temperatures)\n` +
      `Daily temperature values (°C):\n${daySummary}\n`;

    // Hour-precision cap (Req 4)
    if (hourPrecision) {
      const observed = dayData[0] ? aggregate.select(dayData[0]) : null;
      return {
        subClaimId: sc.id,
        organ: "sky",
        verdict: "partially_supported",
        reason: "hourly_not_available",
        claimedValue: claimedTemp,
        observedValue: observed ?? claimedTemp,
        unit: "°C",
        tolerance: TEMP_TOLERANCE,
        notes: [],
        provenance: combineProvenance(geoProv, archiveProv,
          placeNote + aggregateNote +
          "Hour-precision requested but only daily aggregates are available. " +
          "Verdict capped at partially_supported (Req 4.1)."),
      };
    }

    // For single-day claims use the first day; for multi-day use the first
    // (the organ treats multi-day temperature claims as checking any/all days).
    // The common case is a single day claim.
    if (dayData.length === 1) {
      const observed = aggregate.select(dayData[0]);
      if (observed === null) {
        return {
          subClaimId: sc.id,
          organ: "sky",
          verdict: "unverifiable",
          reason: "data_not_yet_available",
          claimedValue: claimedTemp,
          observedValue: null,
          unit: "°C",
          tolerance: TEMP_TOLERANCE,
          notes: [],
          provenance: combineProvenance(geoProv, archiveProv,
            placeNote + aggregateNote +
            `Observed ${aggregate.label} for ${dayData[0].date} is null in the archive.`),
        };
      }

      const diff = Math.abs(claimedTemp - observed);
      const verdict = diff <= 1 ? "supported" : "contradicted";
      return {
        subClaimId: sc.id,
        organ: "sky",
        verdict,
        reason: null,
        claimedValue: claimedTemp,
        observedValue: observed,
        unit: "°C",
        tolerance: TEMP_TOLERANCE,
        notes: [],
        provenance: combineProvenance(geoProv, archiveProv,
          placeNote + aggregateNote +
          `Claimed: ${claimedTemp}°C; Observed ${aggregate.label} on ${dayData[0].date}: ${observed}°C. ` +
          `Difference: ${diff.toFixed(1)}°C. Tolerance: 1°C. Verdict: ${verdict}.`),
      };
    }

    // Multi-day: check each day; if all within tolerance → supported; else contradicted
    const results = dayData.map((d) => ({ date: d.date, observed: aggregate.select(d) }));
    const failing = results.filter((r) =>
      r.observed === null || Math.abs(claimedTemp - r.observed) > 1
    );
    const verdict = failing.length === 0 ? "supported" : "contradicted";
    const firstObs = results[0]?.observed ?? null;

    return {
      subClaimId: sc.id,
      organ: "sky",
      verdict,
      reason: null,
      claimedValue: claimedTemp,
      observedValue: firstObs,
      unit: "°C",
      tolerance: TEMP_TOLERANCE,
      notes: [],
      provenance: combineProvenance(geoProv, archiveProv,
        placeNote + aggregateNote +
        (failing.length > 0
          ? `Claimed: ${claimedTemp}°C; days outside 1°C tolerance: ` +
            failing.map((r) => `${r.date} (observed ${r.observed ?? "null"}°C)`).join(", ") +
            `. Verdict: contradicted.`
          : `Claimed: ${claimedTemp}°C; all ${results.length} day(s) within 1°C tolerance. Verdict: supported.`)),
    };
  }

  // ── Packet factories ───────────────────────────────────────────────────

  private _unverifiablePacket(
    sc: SubClaim,
    reason: import("../contract/types.ts").ReasonCode,
    fetchedAt: string,
    requestUrl: string,
    rawExcerpt: string,
    rawSha256NullReason: string,
  ): EvidencePacket {
    return {
      subClaimId: sc.id,
      organ: "sky",
      verdict: "unverifiable",
      reason,
      claimedValue: sc.statedValue,
      observedValue: null,
      unit: sc.unit,
      tolerance: null,
      notes: [],
      provenance: {
        source: "Open-Meteo (Sky Organ)",
        requestUrl,
        fetchedAt,
        rawExcerpt,
        rawSha256: null,
        rawSha256NullReason,
      },
    };
  }

  private _sourceErrorPacket(
    sc: SubClaim,
    reason: "rate_limited" | "http_error" | "parse_error",
    requestUrl: string,
    fetchedAt: string,
    rawExcerpt: string,
    rawSha256NullReason: string,
  ): EvidencePacket {
    return {
      subClaimId: sc.id,
      organ: "sky",
      verdict: "source_error",
      reason,
      claimedValue: sc.statedValue,
      observedValue: null,
      unit: sc.unit,
      tolerance: null,
      notes: [],
      provenance: {
        source: "Open-Meteo (Sky Organ)",
        requestUrl,
        fetchedAt,
        rawExcerpt,
        rawSha256: null,
        rawSha256NullReason,
      },
    };
  }
}

// ── Type aliases ───────────────────────────────────────────────────────────

interface DayData {
  date: string;
  precipitation: number | null;
  tempMax: number | null;
  tempMin: number | null;
  tempMean: number | null;
}

interface ProvenanceInput {
  source: string;
  requestUrl: string;
  fetchedAt: string;
  rawExcerpt: string;
  rawSha256: string | null;
  fromCache?: boolean;
}

interface TemperatureAggregate {
  label: string;
  reasoning: string;
  select: (d: DayData) => number | null;
}

// ── URL builders ───────────────────────────────────────────────────────────

function buildGeoUrl(placeName: string): string {
  const params = new URLSearchParams({
    name: placeName,
    count: "5",
    language: "en",
    format: "json",
  });
  return `${GEOCODING_BASE}?${params.toString()}`;
}

function buildArchiveUrl(
  lat: number,
  lon: number,
  startDate: string,
  endDate: string,
): string {
  const params = new URLSearchParams({
    latitude: lat.toString(),
    longitude: lon.toString(),
    start_date: startDate,
    end_date: endDate,
    daily: "precipitation_sum,temperature_2m_max,temperature_2m_min,temperature_2m_mean",
    timezone: "GMT",
  });
  return `${ARCHIVE_BASE}?${params.toString()}`;
}

// ── Entity extraction ──────────────────────────────────────────────────────

function extractPlace(sc: SubClaim): string | null {
  const city = sc.entities["city"];
  const place = sc.entities["place"];
  const location = sc.entities["location"];
  const val = city ?? place ?? location;
  if (typeof val === "string" && val.length > 0) return val;
  return null;
}

/** Detect whether the claim specifies a particular hour (Req 4). */
function detectHourPrecision(sc: SubClaim): boolean {
  const hourEntity = sc.entities["hour"];
  if (hourEntity !== null && hourEntity !== undefined) return true;
  // Check dateExpr for hour-like patterns ("at 3pm", "at 15:00", etc.)
  const dateExpr = sc.dateExpr ?? "";
  return /\b(at\s+\d{1,2}(:\d{2})?\s*(am|pm)?|\d{1,2}:\d{2})\b/i.test(dateExpr);
}

/** Infer whether this is a rain claim or a temperature claim. */
function detectClaimType(sc: SubClaim): "rain" | "temperature" {
  const kind = sc.entities["claimType"];
  if (kind === "temperature") return "temperature";
  if (kind === "rain") return "rain";

  // Infer from unit
  const unit = (sc.unit ?? "").toLowerCase();
  if (unit === "°c" || unit === "°f" || unit === "celsius" || unit === "fahrenheit") {
    return "temperature";
  }

  // Infer from text
  const text = sc.text.toLowerCase();
  if (/temper|degree|hot|cold|warm|cool|°c|celsius/.test(text)) return "temperature";

  return "rain";
}

/** Determine whether the sub-claim asserts no rain over the range. */
function isNoRainClaim(sc: SubClaim): boolean {
  const noRain = sc.entities["noRain"];
  if (noRain === "true" || noRain === 1) return true;
  if (noRain === "false" || noRain === 0) return false;

  // Infer from text
  const text = sc.text.toLowerCase();
  return /never\s+(\w+\s+)*rain(ed)?|no\s+rain(ed)?|didn.t\s+rain(ed)?|not\s+rain(ed)?|dry/.test(text);
}

/** Select the appropriate daily temperature aggregate (Req 3.1–3.2). */
function selectTemperatureAggregate(sc: SubClaim): TemperatureAggregate {
  const kind = sc.entities["temperatureAggregate"];
  const text = sc.text.toLowerCase();

  if (kind === "max" || /\b(high|reached|maximum|max)\b/.test(text)) {
    return {
      label: "daily maximum (temperature_2m_max)",
      reasoning: "claim uses 'high/reached' wording or entities.temperatureAggregate=max",
      select: (d) => d.tempMax,
    };
  }
  if (kind === "min" || /\b(low|dropped to|minimum|min|coldest)\b/.test(text)) {
    return {
      label: "daily minimum (temperature_2m_min)",
      reasoning: "claim uses 'low/dropped to' wording or entities.temperatureAggregate=min",
      select: (d) => d.tempMin,
    };
  }
  if (kind === "mean" || /\b(average|mean|averaged)\b/.test(text)) {
    return {
      label: "daily mean (temperature_2m_mean)",
      reasoning: "claim uses 'average/mean' wording or entities.temperatureAggregate=mean",
      select: (d) => d.tempMean,
    };
  }

  // Default: heat claim → max; cold claim → min (Req 3.2)
  if (/\b(hot|heat|warm|over\s+\d+|above\s+\d+)\b/.test(text)) {
    return {
      label: "daily maximum (temperature_2m_max) — default for heat claim",
      reasoning: "default: heat claim → maximum (Req 3.2)",
      select: (d) => d.tempMax,
    };
  }
  if (/\b(cold|cool|chilly|under\s+\d+|below\s+\d+|freezing)\b/.test(text)) {
    return {
      label: "daily minimum (temperature_2m_min) — default for cold claim",
      reasoning: "default: cold claim → minimum (Req 3.2)",
      select: (d) => d.tempMin,
    };
  }

  // Final default: maximum
  return {
    label: "daily maximum (temperature_2m_max) — default",
    reasoning: "no wording cue found; defaulting to daily maximum",
    select: (d) => d.tempMax,
  };
}

// ── Date extraction ────────────────────────────────────────────────────────

interface DateRange {
  startDate: string;
  endDate: string;
}

/**
 * Resolve sc.dateExpr to a concrete YYYY-MM-DD range.
 *
 * The organ receives already-resolved dates from the worklist in the
 * ideal case. When dateExpr is a simple ISO date or pair, parse it directly.
 * For natural-language expressions like "that weekend", fall back to
 * interpreting "that weekend" as the most recent past Saturday–Sunday
 * relative to anchorDate.
 */
function extractDateRange(sc: SubClaim, anchorDate: string): DateRange | null {
  // Prefer explicit date entities
  const startEntity = sc.entities["startDate"] ?? sc.entities["date"];
  const endEntity = sc.entities["endDate"];

  if (typeof startEntity === "string" && /^\d{4}-\d{2}-\d{2}$/.test(startEntity)) {
    const end = typeof endEntity === "string" && /^\d{4}-\d{2}-\d{2}$/.test(endEntity)
      ? endEntity
      : startEntity;
    return { startDate: startEntity, endDate: end };
  }

  const expr = (sc.dateExpr ?? "").trim().toLowerCase();
  if (!expr) return null;

  // Single ISO date
  if (/^\d{4}-\d{2}-\d{2}$/.test(expr)) return { startDate: expr, endDate: expr };

  // ISO date range: "2024-10-12/2024-10-13" or "2024-10-12 to 2024-10-13"
  const rangeMatch = expr.match(/^(\d{4}-\d{2}-\d{2})\s*(?:\/|to)\s*(\d{4}-\d{2}-\d{2})$/);
  if (rangeMatch) return { startDate: rangeMatch[1], endDate: rangeMatch[2] };

  // "last weekend" or "that weekend" → most recent Sat–Sun before anchorDate
  if (/\b(last|that)\s+weekend\b/.test(expr)) {
    return resolveWeekend(anchorDate);
  }

  // "this weekend" → upcoming Sat–Sun from anchorDate (future → will fail coverage check)
  if (/\bthis\s+weekend\b/.test(expr)) {
    return resolveThisWeekend(anchorDate);
  }

  return null;
}

/**
 * Resolve "last/that weekend" to the most recent Sat–Sun before anchorDate.
 * anchorDate is a YYYY-MM-DD prefix (ISO-8601 like "2024-10-15T00:00:00Z").
 */
function resolveWeekend(anchorDate: string): DateRange {
  const anchor = new Date(anchorDate.slice(0, 10) + "T00:00:00Z");
  const dow = anchor.getUTCDay(); // 0=Sun, 1=Mon, ..., 6=Sat

  // Days back to most recent Sunday
  const daysToSun = dow === 0 ? 7 : dow; // if today is Sunday, go back 7
  const sunday = new Date(anchor);
  sunday.setUTCDate(sunday.getUTCDate() - daysToSun);

  const saturday = new Date(sunday);
  saturday.setUTCDate(saturday.getUTCDate() - 1);

  return {
    startDate: toIsoDate(saturday),
    endDate: toIsoDate(sunday),
  };
}

function resolveThisWeekend(anchorDate: string): DateRange {
  const anchor = new Date(anchorDate.slice(0, 10) + "T00:00:00Z");
  const dow = anchor.getUTCDay();

  // Days forward to next Saturday
  const daysToSat = (6 - dow + 7) % 7 || 7;
  const saturday = new Date(anchor);
  saturday.setUTCDate(saturday.getUTCDate() + daysToSat);

  const sunday = new Date(saturday);
  sunday.setUTCDate(sunday.getUTCDate() + 1);

  return {
    startDate: toIsoDate(saturday),
    endDate: toIsoDate(sunday),
  };
}

function toIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Expand a date range to an array of YYYY-MM-DD strings, inclusive. */
function expandDateRange(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  const current = new Date(startDate + "T00:00:00Z");
  const end = new Date(endDate + "T00:00:00Z");
  while (current <= end) {
    dates.push(toIsoDate(current));
    current.setUTCDate(current.getUTCDate() + 1);
  }
  return dates;
}

// ── Ambiguity check ────────────────────────────────────────────────────────

/**
 * Returns true when the geocoding results are from different countries or
 * separated by more than 1 degree in lat or lon — large enough that weather
 * could differ.
 */
function couldAffectVerdict(results: GeocodingResult[]): boolean {
  if (results.length < 2) return false;
  const first = results[0];
  for (let i = 1; i < results.length; i++) {
    const r = results[i];
    if (r.country_code !== first.country_code) return true;
    if (Math.abs(r.latitude - first.latitude) > 1) return true;
    if (Math.abs(r.longitude - first.longitude) > 1) return true;
  }
  return false;
}

function formatCandidate(r: GeocodingResult): string {
  const parts = [r.name];
  if (r.admin1) parts.push(r.admin1);
  parts.push(r.country);
  parts.push(`lat=${r.latitude}, lon=${r.longitude}`);
  return parts.join(", ");
}

// ── Combined provenance (two-source packets) ───────────────────────────────

function combineProvenance(
  geo: ProvenanceInput,
  archive: ProvenanceInput,
  summaryNote: string,
): import("../contract/types.ts").Provenance {
  const excerpt =
    `=== Geocoding ===\nURL: ${geo.requestUrl}\nFetchedAt: ${geo.fetchedAt}\n` +
    geo.rawExcerpt.slice(0, 1000) +
    `\n\n=== Archive ===\nURL: ${archive.requestUrl}\nFetchedAt: ${archive.fetchedAt}\n` +
    archive.rawExcerpt.slice(0, 800) +
    `\n\n=== Summary ===\n${summaryNote}`;

  // Use the archive SHA-256 as the primary hash (the weather data is what settles the claim).
  if (archive.rawSha256 !== null) {
    return {
      source: "Open-Meteo Geocoding API + Open-Meteo Archive API",
      requestUrl: archive.requestUrl,
      fetchedAt: archive.fetchedAt,
      rawExcerpt: excerpt.slice(0, 4096),
      rawSha256: archive.rawSha256,
      fromCache: archive.fromCache,
    };
  }
  return {
    source: "Open-Meteo Geocoding API + Open-Meteo Archive API",
    requestUrl: archive.requestUrl,
    fetchedAt: archive.fetchedAt,
    rawExcerpt: excerpt.slice(0, 4096),
    rawSha256: null,
    rawSha256NullReason: "archive fetch failed — see summary",
    fromCache: archive.fromCache,
  };
}

// ── Error classification ───────────────────────────────────────────────────

function rateLimitedOrHttp(err: unknown): "rate_limited" | "http_error" {
  if (err instanceof RateLimitedError) return "rate_limited";
  if (err instanceof SourceFetchError && err.status === 429) return "rate_limited";
  return "http_error";
}

// ── Utilities ──────────────────────────────────────────────────────────────

function nowIso(): string {
  return new Date().toISOString().replace(/\.\d+Z$/, "Z");
}
