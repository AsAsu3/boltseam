/**
 * ReportView — renders a ReportModel into the DOM.
 *
 * Plain-DOM, no framework, matching the existing intake/correctionUI pattern.
 *
 * Layout (Requirements 3.1, 3.2, 6.2, 6.3):
 *
 * ┌─────────────────────────────────────────────────────────────┐
 * │  Headline: label + counts                                   │
 * ├─────────────────────────────────────────────────────────────┤
 * │  Original text (delimited)                                  │
 * ├─────────────────────────────────────────────────────────────┤
 * │  Consistency notes (if any)                                 │
 * ├─────────────────────────────────────────────────────────────┤
 * │  For each row:                                              │
 * │    Summary layer (always visible):                          │
 * │      verdict chip + sub-claim text                          │
 * │      claimed value / observed value / unit / organ          │
 * │    Seam layer (expandable via <details>):                   │
 * │      source, URL, fetched-at, tolerance,                    │
 * │      notes (plain language), raw excerpt, full hash         │
 * │    Display notes (plain language, Req 3.3)                  │
 * └─────────────────────────────────────────────────────────────┘
 *
 * All verdict and reason words come from reportLanguage.ts (Req 6.1).
 * Keyboard reachability: seam details element, verdict chip aria-label (Req 6.2).
 * 360 px viewport: single-column, no fixed widths (Req 6.3).
 */

import type { ReportModel, ReportRow } from "../stitcher/types.ts";
import type { EvidencePacket } from "../organs/contract/types.ts";
import {
  verdictToText,
  verdictClass,
  reasonCodeToText,
  organDisplayName,
  mixtureLabelDescription,
} from "./reportLanguage.ts";

// ── Helpers ────────────────────────────────────────────────────────────────

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs?: Record<string, string>,
  children?: (HTMLElement | Text | string)[],
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") e.className = v;
      else e.setAttribute(k, v);
    }
  }
  if (children) {
    for (const c of children) {
      if (typeof c === "string") e.appendChild(document.createTextNode(c));
      else e.appendChild(c);
    }
  }
  return e;
}

function text(s: string): Text {
  return document.createTextNode(s);
}

function hashDisplay(sha256: string | null): string {
  if (!sha256) return "";
  return sha256.slice(0, 16) + "…";
}

function formatTolerance(packet: EvidencePacket): string {
  const tol = packet.tolerance;
  if (!tol) return "none";
  if (tol.kind === "relative") {
    return `±${(tol.value * 100).toFixed(2)}%`;
  }
  return `±${tol.value} ${tol.unit}`;
}

// ── Headline ────────────────────────────────────────────────────────────────

function buildHeadline(model: ReportModel): HTMLElement {
  const { label, counts } = model.headline;

  const countParts = [
    counts.supported > 0 ? `${counts.supported} supported` : null,
    counts.partially_supported > 0
      ? `${counts.partially_supported} partially supported`
      : null,
    counts.contradicted > 0 ? `${counts.contradicted} contradicted` : null,
    counts.unverifiable > 0 ? `${counts.unverifiable} unverifiable` : null,
    counts.source_error > 0 ? `${counts.source_error} source error` : null,
  ].filter(Boolean);

  const countStr = countParts.join(" · ");

  const section = el("section", { class: "report-headline" });
  section.setAttribute("aria-label", "Audit headline");

  const labelEl = el("h2", { class: "report-headline__label" });
  labelEl.textContent = label;

  const countsEl = el("p", { class: "report-headline__counts", "aria-live": "polite" });
  countsEl.textContent = countStr || "0 rows";

  const descEl = el("p", { class: "report-headline__desc" });
  descEl.textContent = mixtureLabelDescription(label);

  section.append(labelEl, countsEl, descEl);
  return section;
}

// ── Original text display ───────────────────────────────────────────────────

function buildOriginalText(model: ReportModel): HTMLElement {
  const section = el("section", { class: "report-original-text" });
  section.setAttribute("aria-label", "Audited text");

  const title = el("h3");
  title.textContent = "Audited text";

  const pre = el("pre", { class: "report-original-text__body" });
  pre.setAttribute("aria-label", "Original claim text");
  pre.textContent = model.originalText;

  section.append(title, pre);
  return section;
}

// ── Consistency notes ──────────────────────────────────────────────────────

function buildConsistencyNotes(model: ReportModel): HTMLElement | null {
  if (model.consistencyNotes.length === 0) return null;

  const section = el("section", { class: "report-consistency-notes" });
  section.setAttribute("aria-label", "Cross-claim consistency notes");

  const title = el("h3");
  title.textContent = "Consistency notes";

  const list = el("ul");
  for (const note of model.consistencyNotes) {
    const item = el("li", { class: `consistency-note consistency-note--${note.kind}` });
    item.textContent = note.text;
    list.appendChild(item);
  }

  section.append(title, list);
  return section;
}

// ── Seam layer ─────────────────────────────────────────────────────────────

function buildSeamLayer(packet: EvidencePacket): HTMLElement {
  const details = el("details", { class: "seam-layer" });
  const summary = el("summary", { class: "seam-layer__toggle" });
  summary.textContent = "Show evidence seam";
  details.appendChild(summary);

  const body = el("div", { class: "seam-layer__body" });

  // Source
  const sourceRow = el("dl", { class: "seam-meta" });

  const addMeta = (label: string, value: string, isCode = false) => {
    const dt = el("dt");
    dt.textContent = label;
    const dd = el("dd");
    if (isCode) {
      const code = el("code");
      code.textContent = value;
      dd.appendChild(code);
    } else {
      dd.textContent = value;
    }
    sourceRow.append(dt, dd);
  };

  addMeta("Source", packet.provenance.source);
  addMeta("Request URL", packet.provenance.requestUrl, true);
  addMeta("Fetched at", packet.provenance.fetchedAt);
  addMeta("Tolerance", formatTolerance(packet));

  if (packet.provenance.fromCache) {
    addMeta("Cache", "Served from session cache");
  }
  if (packet.provenance.fixture) {
    addMeta("Mode", "Recorded fixture (demo mode — fetch time is the original recorded time)");
  }

  body.appendChild(sourceRow);

  // Raw excerpt
  const excerptLabel = el("p", { class: "seam-layer__excerpt-label" });
  excerptLabel.textContent = "Raw response excerpt:";
  body.appendChild(excerptLabel);

  const excerpt = el("pre", { class: "seam-layer__excerpt" });
  excerpt.setAttribute("aria-label", "Raw response excerpt");
  excerpt.textContent = packet.provenance.rawExcerpt || "(empty)";
  body.appendChild(excerpt);

  // Hash
  const hashSection = el("p", { class: "seam-layer__hash" });
  if (packet.provenance.rawSha256) {
    const abbr = el("abbr");
    abbr.title = packet.provenance.rawSha256;
    abbr.textContent = hashDisplay(packet.provenance.rawSha256);

    hashSection.textContent = "SHA-256: ";
    hashSection.appendChild(abbr);
    hashSection.appendChild(text(" (hover or focus for full value)"));
  } else {
    // Abacus or other local recomputation
    hashSection.textContent =
      `No hash — ${packet.provenance.rawSha256NullReason ?? "local recomputation; no source response to hash."}`;
    hashSection.className += " seam-layer__hash--local";
  }
  body.appendChild(hashSection);

  details.appendChild(body);
  return details;
}

// ── Row ────────────────────────────────────────────────────────────────────

function buildRow(row: ReportRow, originalText: string): HTMLElement {
  const packet = row.packet;
  const sc = row.subClaim;

  // Effective verdict and reason
  const verdict = packet?.verdict ?? "unverifiable";
  const reason = packet?.reason ?? "no_organ";

  const article = el("article", {
    class: `report-row report-row--${verdict}`,
    id: sc.id,
  });
  article.setAttribute("aria-label", `Sub-claim ${sc.id}: ${verdictToText(verdict)}`);

  // ── Summary layer ────────────────────────────────────────────────────────
  const summaryDiv = el("div", { class: "report-row__summary" });

  // Verdict chip
  const chip = el("span", {
    class: `verdict-chip ${verdictClass(verdict)}`,
    role: "img",
    "aria-label": `Verdict: ${verdictToText(verdict)}`,
  });
  chip.textContent = verdictToText(verdict);
  summaryDiv.appendChild(chip);

  // Sub-claim text with span highlighted
  const textDiv = el("div", { class: "report-row__text" });
  const [spanStart, spanEnd] = sc.span;
  if (
    spanStart >= 0 &&
    spanEnd <= originalText.length &&
    spanStart <= spanEnd
  ) {
    const before = originalText.slice(0, spanStart);
    const highlighted = originalText.slice(spanStart, spanEnd);
    const after = originalText.slice(spanEnd);

    if (before) textDiv.appendChild(text(`"${before}`));
    const mark = el("mark", { class: "span-highlight" });
    mark.textContent = highlighted;
    textDiv.appendChild(mark);
    if (after) textDiv.appendChild(text(`${after}"`));
  } else {
    textDiv.textContent = sc.text;
  }
  summaryDiv.appendChild(textDiv);

  // Values row
  if (packet && packet.claimedValue !== null && packet.observedValue !== null &&
      !(verdict === "partially_supported" && reason === "ambiguous_place")) {
    const valRow = el("div", { class: "report-row__values" });
    const unit = packet.unit ?? "";
    valRow.textContent =
      `Claimed: ${packet.claimedValue} ${unit}` +
      `  ·  Observed: ${packet.observedValue} ${unit}`;
    summaryDiv.appendChild(valRow);
  } else if (packet && verdict === "partially_supported" && reason === "ambiguous_place") {
    // Sky organ ambiguous-place: proxy numbers are not real measurements.
    // The report shows only the organ note, not the placeholder numbers (Req 3.1).
    const valRow = el("div", { class: "report-row__values report-row__values--no-numbers" });
    valRow.textContent =
      "No measured values — place name is ambiguous. See evidence seam for candidate locations.";
    summaryDiv.appendChild(valRow);
  }

  // Organ
  const organEl = el("div", { class: "report-row__organ" });
  organEl.textContent = `Organ: ${organDisplayName(packet?.organ ?? "router")}`;
  summaryDiv.appendChild(organEl);

  // Reason in plain language (for unverifiable and source_error — Req 3.4)
  if (
    (verdict === "unverifiable" || verdict === "source_error") &&
    reason !== null
  ) {
    const reasonEl = el("p", { class: "report-row__reason" });
    reasonEl.textContent = reasonCodeToText(reason);
    // Screen-reader: include in accessible text
    reasonEl.setAttribute("aria-live", "polite");
    summaryDiv.appendChild(reasonEl);
  }

  article.appendChild(summaryDiv);

  // ── Display notes (plain language, Req 3.3) ───────────────────────────
  if (row.displayNotes.length > 0) {
    const notesList = el("ul", { class: "report-row__notes" });
    for (const note of row.displayNotes) {
      const li = el("li");
      li.textContent = note;
      notesList.appendChild(li);
    }
    article.appendChild(notesList);
  }

  // ── Seam layer ────────────────────────────────────────────────────────
  if (packet) {
    article.appendChild(buildSeamLayer(packet));
  }

  return article;
}

// ── Export function ────────────────────────────────────────────────────────

/**
 * Mount the report view into `container`, replacing any existing content.
 * Returns a destroy function that removes the rendered content.
 */
export function mountReportView(
  container: HTMLElement,
  model: ReportModel,
): () => void {
  container.innerHTML = "";

  const root = el("div", { class: "boltseam-report" });
  root.setAttribute("role", "main");
  root.setAttribute("aria-label", "Audit report");

  root.appendChild(buildHeadline(model));
  root.appendChild(buildOriginalText(model));

  const consistencySection = buildConsistencyNotes(model);
  if (consistencySection) root.appendChild(consistencySection);

  // Row list
  const rowList = el("section", { class: "report-rows" });
  rowList.setAttribute("aria-label", "Sub-claim audit rows");

  for (const row of model.rows) {
    rowList.appendChild(buildRow(row, model.originalText));
  }
  root.appendChild(rowList);

  // Pagination for very long claim lists (Req design.md error table)
  if (model.rows.length > 20) {
    addPagination(rowList, model.rows.length);
  }

  container.appendChild(root);

  return () => {
    container.removeChild(root);
  };
}

// ── Pagination helper ──────────────────────────────────────────────────────

function addPagination(rowList: HTMLElement, total: number): void {
  const toggle = el("button", { class: "report-rows__show-all" });
  toggle.textContent = `Showing 20 of ${total} sub-claims — show all`;
  toggle.setAttribute("aria-expanded", "false");

  let expanded = false;

  // Hide rows beyond first 20
  const allRows = Array.from(rowList.querySelectorAll<HTMLElement>(".report-row"));
  for (let i = 20; i < allRows.length; i++) {
    allRows[i]!.hidden = true;
  }

  toggle.addEventListener("click", () => {
    expanded = !expanded;
    for (let i = 20; i < allRows.length; i++) {
      allRows[i]!.hidden = !expanded;
    }
    toggle.textContent = expanded
      ? `Showing all ${total} sub-claims — collapse`
      : `Showing 20 of ${total} sub-claims — show all`;
    toggle.setAttribute("aria-expanded", String(expanded));
  });

  rowList.appendChild(toggle);
}
