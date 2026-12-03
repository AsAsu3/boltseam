/**
 * Boltseam — application entry point.
 *
 * Wires the full pipeline:
 *   IntakeForm → DecompositionClient → ArithmeticExtractor →
 *   CorrectionUI → freezeWorklist → Router → Stitcher → ReportView
 *
 * Runs in fixture mode by default (no API key required for judges).
 */

import { mountIntakeForm } from "./intake/intakeForm.ts";
import { DecompositionClient } from "./intake/decompositionClient.ts";
import { extractArithmetic } from "./intake/arithmeticExtractor.ts";
import { mountCorrectionUI } from "./intake/correctionUI.ts";
import { freezeWorklist } from "./intake/worklistEmitter.ts";
import type { StatusEvent } from "./router/index.ts";
import { mountReportView, downloadStaticExport, injectReportStyles } from "./report/index.ts";
import { runAudit } from "./auditOrchestrator.ts";
import { injectAppStyles } from "./appStyles.ts";

// ── Inject styles at startup ───────────────────────────────────────────────
injectReportStyles();
injectAppStyles();

const app = document.getElementById("app");
if (!app) throw new Error("Root #app element not found");

// ── Page header ────────────────────────────────────────────────────────────
const header = document.createElement("header");
header.className = "app-header";
const h1 = document.createElement("h1");
h1.textContent = "Boltseam";
const tagline = document.createElement("p");
tagline.textContent =
  "Paste a claim post. Boltseam cuts it into checkable pieces, sends each " +
  "piece to a specialist verifier backed by a public data source, and " +
  "stitches the evidence into one audit report.";
header.append(h1, tagline);
app.appendChild(header);

const client = new DecompositionClient(); // uses FixtureProvider by default

mountIntakeForm(app, {
  onSubmit: async (result) => {
    // ── Step 1: show progress ───────────────────────────────────────────
    const statusEl = document.createElement("p");
    statusEl.className = "pipeline-status";
    statusEl.textContent = "Decomposing… (fixture mode)";
    app.appendChild(statusEl);

    // ── Step 2: decompose ──────────────────────────────────────────────
    const outcome = await client.decompose(result.trimmed);

    if (!outcome.ok) {
      statusEl.textContent = `⚠ ${outcome.message}`;
      return;
    }

    statusEl.textContent =
      `✓ ${outcome.subClaims.length} sub-claims extracted` +
      (outcome.source === "fixture" ? " [fixture mode]" : "");

    // ── Step 3: arithmetic extraction pass ─────────────────────────────
    const retagged = extractArithmetic(outcome.subClaims, result.original);

    // ── Step 4: correction UI ──────────────────────────────────────────
    const correctionContainer = document.createElement("div");
    correctionContainer.id = "correction-ui-root";
    app.appendChild(correctionContainer);

    let destroyUI: (() => void) | null = null;

    destroyUI = mountCorrectionUI(
      correctionContainer,
      retagged,
      result.original,
      {
        onConfirm: async (confirmedSubClaims) => {
          // ── Step 5: freeze worklist ───────────────────────────────────
          const worklist = freezeWorklist(confirmedSubClaims, result.original);

          // Tear down the correction UI
          if (destroyUI) {
            destroyUI();
            destroyUI = null;
          }

          // Show audit progress section
          const progressSection = document.createElement("section");
          progressSection.className = "audit-progress";

          const progressTitle = document.createElement("h2");
          progressTitle.textContent = "Audit in progress";

          const meta = document.createElement("p");
          meta.textContent =
            `Audit ID: ${worklist.auditId} · ` +
            `${worklist.subClaims.length} sub-claim(s) · ` +
            `Started at ${worklist.createdAt}`;

          const statusList = document.createElement("ul");
          statusList.className = "sub-claim-status-list";

          // Create status items for each sub-claim
          const statusItems = new Map<string, HTMLLIElement>();
          for (const sc of worklist.subClaims) {
            const li = document.createElement("li");
            li.id = `status-${sc.id}`;
            li.textContent = `[${sc.id}] (${sc.domain}) ${sc.text.slice(0, 60)}… — queued`;
            statusList.appendChild(li);
            statusItems.set(sc.id, li);
          }

          progressSection.append(progressTitle, meta, statusList);
          app.appendChild(progressSection);

          try {
            // ── Step 6: Run audit orchestration ──────────────────────────
            const model = await runAudit(worklist, (event: StatusEvent) => {
              const item = statusItems.get(event.subClaimId);
              if (item) {
                const [prefix] = item.textContent?.split(" — ") ?? [""];
                item.textContent = `${prefix} — ${event.status}`;
              }
            });

            // ── Step 7: Render report ────────────────────────────────────
            progressSection.remove();

            const reportContainer = document.createElement("div");
            reportContainer.id = "report-root";
            app.appendChild(reportContainer);

            mountReportView(reportContainer, model);

            // ── Step 8: Add download button ──────────────────────────────
            const downloadBtn = document.createElement("button");
            downloadBtn.className = "download-export-button";
            downloadBtn.textContent = "Download static HTML export";
            downloadBtn.setAttribute("aria-label", "Download static HTML export of this audit report");
            downloadBtn.addEventListener("click", () => {
              downloadStaticExport(model);
            });

            reportContainer.insertBefore(downloadBtn, reportContainer.firstChild);
          } catch (error) {
            // ── Step 9: Error handling ───────────────────────────────────
            progressSection.remove();

            const errorSection = document.createElement("section");
            errorSection.className = "audit-error";
            errorSection.setAttribute("role", "alert");

            const errorTitle = document.createElement("h2");
            errorTitle.textContent = "Audit failed";

            const errorMessage = document.createElement("p");
            errorMessage.textContent =
              error instanceof Error ? error.message : "An unexpected error occurred during the audit.";

            const errorDetails = document.createElement("pre");
            errorDetails.textContent = error instanceof Error && error.stack ? error.stack : String(error);

            errorSection.append(errorTitle, errorMessage, errorDetails);
            app.appendChild(errorSection);

            // Log to console for debugging
            console.error("Audit orchestration failed:", error);
          }
        },
      },
    );
  },
});
