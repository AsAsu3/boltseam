/**
 * Audit orchestration — wires Router + all organs + Stitcher into one
 * composable function.
 *
 * Extracted from src/main.ts so integration tests can import this module
 * without triggering the browser-DOM bootstrap that runs at the top level
 * of main.ts.
 */

import type { Worklist } from "./intake/types.ts";
import { Router } from "./router/index.ts";
import type { StatusEvent } from "./router/index.ts";
import { stitch } from "./stitcher/index.ts";
import type { ReportModel } from "./stitcher/types.ts";
import { RepoOrgan } from "./organs/repo/index.ts";
import { MarketOrgan } from "./organs/market/index.ts";
import { FxOrgan } from "./organs/fx/index.ts";
import { CalendarOrgan } from "./organs/calendar/index.ts";
import { SkyOrgan } from "./organs/sky/index.ts";
import { StatisticsOrgan } from "./organs/statistics/index.ts";
import { AbacusOrgan } from "./organs/abacus/index.ts";
import type { EvidencePacket } from "./organs/contract/index.ts";

/**
 * Run the full audit orchestration: build Router with all organs, dispatch
 * the worklist, and stitch results into a ReportModel.
 *
 * @param worklist  The frozen worklist from the intake pipeline.
 * @param onStatus  Callback for per-sub-claim status events.
 * @returns         The complete ReportModel.
 */
export async function runAudit(
  worklist: Readonly<Worklist>,
  onStatus: (e: StatusEvent) => void,
): Promise<ReportModel> {
  // Create router and register all organs
  const router = new Router(10_000);
  router
    .register(new RepoOrgan(null))
    .register(new MarketOrgan())
    .register(new FxOrgan())
    .register(new CalendarOrgan())
    .register(new SkyOrgan())
    .register(new StatisticsOrgan())
    .register(new AbacusOrgan());

  // Dispatch all sub-claims concurrently
  // Relative date expressions in claims are anchored at the moment the worklist
  // was frozen (when the user submitted the post for audit), not at the moment
  // the audit runs.
  const packets: EvidencePacket[] = await router.dispatch(worklist, {
    onStatus,
    anchorDate: worklist.createdAt,
  });

  // Stitch into report model
  return stitch(worklist, packets);
}
