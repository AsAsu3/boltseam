/**
 * Report styles — injects the Boltseam report CSS into the document head.
 *
 * Called once at app startup. Styles are kept here rather than in a .css file
 * to keep the import chain explicit and to avoid a Vite CSS dependency for the
 * report layer specifically.
 *
 * Requirements: 6.2 (keyboard/screen-reader), 6.3 (360 px layout)
 */

export const REPORT_CSS = `
/* ── Boltseam report layout ────────────────────────────────────────────── */
.boltseam-report {
  max-width: 56rem;
  margin: 0 auto;
  padding: 1rem;
  font-family: system-ui, -apple-system, sans-serif;
  font-size: 1rem;
  line-height: 1.5;
  color: #1a1a1a;
}

/* Headline */
.report-headline {
  background: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  padding: 1rem;
  margin-bottom: 1rem;
}
.report-headline__label {
  font-size: 1.5rem;
  margin: 0 0 0.25rem;
}
.report-headline__counts {
  font-size: 1rem;
  color: #555;
  margin: 0 0 0.25rem;
}
.report-headline__desc {
  font-size: 0.9rem;
  color: #777;
  margin: 0;
}

/* Original text */
.report-original-text {
  background: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  padding: 1rem;
  margin-bottom: 1rem;
}
.report-original-text__body {
  white-space: pre-wrap;
  word-break: break-word;
  background: #f4f4f4;
  padding: 0.75rem;
  border-radius: 4px;
  font-size: 0.9rem;
  margin: 0;
}

/* Consistency notes */
.report-consistency-notes {
  background: #fffbe6;
  border: 1px solid #f0d050;
  border-radius: 6px;
  padding: 1rem;
  margin-bottom: 1rem;
}

/* Row list */
.report-rows {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

/* Individual row */
.report-row {
  background: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  padding: 0.75rem;
}
.report-row__summary {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: flex-start;
}

/* Verdict chips */
.verdict-chip {
  display: inline-block;
  padding: 0.2em 0.6em;
  border-radius: 3px;
  font-size: 0.85rem;
  font-weight: 600;
  white-space: nowrap;
}
.verdict-supported    { background: #d4f4dd; color: #1a6b30; }
.verdict-contradicted { background: #fddede; color: #8b1a1a; }
.verdict-partial      { background: #fff3cd; color: #856404; }
.verdict-unverifiable { background: #e8e8e8; color: #444; }
.verdict-source-error { background: #ffe5cc; color: #7a3200; }

/* Sub-claim text */
.report-row__text {
  flex: 1 1 100%;
  font-size: 0.95rem;
  line-height: 1.6;
  word-break: break-word;
}
.span-highlight {
  background: #fff3b0;
  padding: 0 2px;
  border-radius: 2px;
}

.report-row__values { flex: 1 1 100%; font-size: 0.85rem; color: #444; }
.report-row__values--no-numbers { font-style: italic; color: #666; }
.report-row__organ  { font-size: 0.8rem; color: #888; }
.report-row__reason { font-size: 0.9rem; color: #555; margin: 0.5rem 0 0; }
.report-row__notes  {
  margin: 0.5rem 0 0;
  padding-left: 1.25rem;
  font-size: 0.85rem;
  color: #555;
}

/* Seam layer */
.seam-layer { margin-top: 0.75rem; }
.seam-layer__toggle {
  cursor: pointer;
  font-size: 0.85rem;
  color: #2563eb;
  text-decoration: underline;
}
.seam-layer__toggle:focus-visible {
  outline: 2px solid #2563eb;
  outline-offset: 2px;
}
.seam-layer__body { margin-top: 0.5rem; }
.seam-meta {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 0.25rem 0.75rem;
  font-size: 0.8rem;
  margin: 0 0 0.5rem;
}
.seam-meta dt { font-weight: 600; color: #555; }
.seam-meta dd { margin: 0; word-break: break-all; }
.seam-layer__excerpt-label { font-size: 0.8rem; color: #666; margin: 0; }
.seam-layer__excerpt {
  font-size: 0.75rem;
  background: #f4f4f4;
  padding: 0.5rem;
  border-radius: 3px;
  overflow-x: auto;
  white-space: pre-wrap;
  word-break: break-word;
  max-height: 12rem;
  overflow-y: auto;
}
.seam-layer__hash { font-size: 0.8rem; color: #666; }
.seam-layer__hash--local { font-style: italic; }

/* Pagination */
.report-rows__show-all {
  align-self: flex-start;
  background: none;
  border: 1px solid #2563eb;
  border-radius: 4px;
  color: #2563eb;
  cursor: pointer;
  font-size: 0.85rem;
  padding: 0.4em 0.8em;
}
.report-rows__show-all:focus-visible {
  outline: 2px solid #2563eb;
  outline-offset: 2px;
}

/* 360 px narrow-viewport adjustments (Req 6.3) */
@media (max-width: 400px) {
  .boltseam-report { padding: 0.5rem; }
  .report-row__summary { flex-direction: column; }
  .seam-meta { grid-template-columns: 1fr; }
  .report-headline__label { font-size: 1.2rem; }
}
`;

let injected = false;

/** Inject the report CSS into the document <head> once. */
export function injectReportStyles(): void {
  if (injected || typeof document === "undefined") return;
  const style = document.createElement("style");
  style.id = "boltseam-report-styles";
  style.textContent = REPORT_CSS;
  document.head.appendChild(style);
  injected = injected || true;
}
