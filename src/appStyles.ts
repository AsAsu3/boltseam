/**
 * App-shell styles — injects the Boltseam page-level CSS into the document
 * head (header, intake form, correction UI, pipeline status).
 *
 * Mirrors the reportStyles.ts pattern so the whole page reads as one
 * product: same palette (#2563eb accent, #1a1a1a text, 56rem column),
 * same system font stack. Called once at app startup from main.ts.
 */

export const APP_CSS = `
/* ── Boltseam app shell ────────────────────────────────────────────────── */
body {
  margin: 0;
  background: #f4f5f7;
  font-family: system-ui, -apple-system, sans-serif;
  color: #1a1a1a;
}

.app-header {
  max-width: 56rem;
  margin: 0 auto;
  padding: 2rem 1rem 0.5rem;
}
.app-header h1 {
  margin: 0;
  font-size: 2rem;
  letter-spacing: -0.02em;
}
.app-header p {
  margin: 0.35rem 0 0;
  color: #555;
  font-size: 1rem;
  line-height: 1.5;
}

/* Intake form */
.intake-form {
  max-width: 56rem;
  margin: 1rem auto;
  padding: 1rem;
  background: #fff;
  border: 1px solid #ddd;
  border-radius: 6px;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  box-sizing: border-box;
}
.intake-form textarea {
  width: 100%;
  box-sizing: border-box;
  padding: 0.75rem;
  font: inherit;
  line-height: 1.5;
  border: 1px solid #bbb;
  border-radius: 4px;
  resize: vertical;
}
.intake-form textarea:focus-visible {
  outline: 2px solid #2563eb;
  outline-offset: 1px;
}
.char-counter {
  align-self: flex-end;
  font-size: 0.8rem;
  color: #777;
}
.field-error {
  margin: 0;
  color: #b91c1c;
  font-size: 0.9rem;
}
.credential-warning {
  padding: 0.5rem 0.75rem;
  background: #fffbeb;
  border: 1px solid #f59e0b;
  border-radius: 4px;
  font-size: 0.9rem;
}
.intake-submit {
  align-self: flex-start;
  background: #2563eb;
  color: #fff;
  border: none;
  border-radius: 4px;
  padding: 0.55rem 1.25rem;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
}
.intake-submit:hover {
  background: #1d4ed8;
}
.intake-submit:focus-visible {
  outline: 2px solid #2563eb;
  outline-offset: 2px;
}

/* Pipeline status line */
.pipeline-status {
  max-width: 56rem;
  margin: 0.5rem auto;
  padding: 0 1rem;
  font-size: 0.95rem;
  color: #333;
  box-sizing: border-box;
}

/* Correction UI */
.correction-ui {
  max-width: 56rem;
  margin: 1rem auto;
  padding: 1rem;
  background: #fff;
  border: 1px solid #ddd;
  border-radius: 6px;
  box-sizing: border-box;
}
.correction-heading {
  margin: 0 0 0.5rem;
  font-size: 1.25rem;
  color: #333;
}
.correction-highlight-zone {
  padding: 0.75rem;
  background: #f9f9f9;
  border: 1px solid #e8e8e8;
  border-radius: 4px;
  line-height: 1.6;
  white-space: pre-wrap;
}
.correction-span-mark {
  background: #fef08a;
  border-radius: 2px;
  padding: 0 1px;
}
.correction-card-list {
  list-style: none;
  padding: 0;
  margin: 1rem 0 0;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.correction-card {
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  padding: 0.75rem;
}
.correction-card-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
}
.correction-card-id {
  font-family: ui-monospace, monospace;
  font-size: 0.8rem;
  color: #555;
}
.correction-card-domain {
  font-size: 0.75rem;
  font-weight: 600;
  padding: 0.1rem 0.5rem;
  border-radius: 999px;
  background: #e0e7ff;
  color: #3730a3;
}
.correction-card-edited-flag {
  font-size: 0.75rem;
  color: #b45309;
}
.correction-card-text {
  margin: 0.5rem 0;
  line-height: 1.5;
}
.correction-card-original {
  font-size: 0.85rem;
  color: #666;
}
.correction-card-actions,
.correction-toolbar {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
  margin-top: 0.5rem;
}
.correction-btn {
  background: #fff;
  color: #1a1a1a;
  border: 1px solid #bbb;
  border-radius: 4px;
  padding: 0.35rem 0.8rem;
  font-size: 0.85rem;
  cursor: pointer;
}
.correction-btn:hover {
  background: #f0f0f0;
}
.correction-btn:focus-visible {
  outline: 2px solid #2563eb;
  outline-offset: 2px;
}
.correction-btn--confirm {
  background: #2563eb;
  border-color: #2563eb;
  color: #fff;
  font-weight: 600;
}
.correction-btn--confirm:hover {
  background: #1d4ed8;
}
.correction-btn--delete:hover {
  background: #fef2f2;
  border-color: #fca5a5;
}
.correction-error {
  margin-top: 0.75rem;
  padding: 0.5rem 0.75rem;
  background: #fef2f2;
  border: 1px solid #fca5a5;
  border-radius: 4px;
  color: #991b1b;
  font-size: 0.9rem;
}
.correction-modal {
  border: 1px solid #bbb;
  border-radius: 6px;
  padding: 1rem;
  max-width: 32rem;
  width: calc(100% - 2rem);
}
.correction-modal-textarea,
.correction-modal-select,
.correction-modal-input {
  width: 100%;
  box-sizing: border-box;
  margin: 0.25rem 0 0.75rem;
  padding: 0.5rem;
  font: inherit;
  border: 1px solid #bbb;
  border-radius: 4px;
}

/* Hand-off confirmation (audit header above the progress list) */
.handoff-confirmation {
  max-width: 56rem;
  margin: 1rem auto 0;
  padding: 0 1rem;
  box-sizing: border-box;
}
.handoff-confirmation h2 {
  margin: 0 0 0.25rem;
  font-size: 1.25rem;
  color: #333;
}
.handoff-confirmation p {
  margin: 0;
  color: #555;
  font-size: 0.9rem;
}
.handoff-confirmation ul {
  margin: 0.5rem 0 0;
  padding-left: 1.25rem;
  color: #555;
  font-size: 0.85rem;
}
`;

export function injectAppStyles(): void {
  if (document.getElementById("boltseam-app-styles")) return;
  const style = document.createElement("style");
  style.id = "boltseam-app-styles";
  style.textContent = APP_CSS;
  document.head.appendChild(style);
}
