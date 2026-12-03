/**
 * Stitcher — pure function: (Worklist, EvidencePacket[]) → ReportModel.
 *
 * Guarantees (Requirements 1.1–1.4):
 * - Exactly one row per sub-claim in the worklist, in original text order.
 * - Missing packet → row rendered as unverifiable/no_packet.
 * - No value is introduced that is not present in the worklist or packets.
 * - The ConsistencyPass is applied after assembly.
 *
 * This function is I/O-free and model-free: it is fully testable by property
 * tests feeding generated worklists and packets.
 */

import type { Worklist } from "../intake/types.ts";
import type { EvidencePacket } from "../organs/contract/types.ts";
import type { ReportModel, ReportRow } from "./types.ts";
import { countVerdicts, deriveMixtureLabel } from "./mixtureLabel.ts";
import { runConsistencyPass } from "./consistencyPass.ts";

// ── Main stitcher ──────────────────────────────────────────────────────────

/**
 * Assemble the full ReportModel from a frozen Worklist and the organ packets.
 *
 * @param worklist  The frozen worklist from the intake pipeline.
 * @param packets   All packets produced by the router (may be in any order,
 *                  may be missing entries for some sub-claims).
 */
export function stitch(
  worklist: Readonly<Worklist>,
  packets: EvidencePacket[],
): ReportModel {
  // Index packets by subClaimId for O(1) lookup
  const packetMap = new Map<string, EvidencePacket>();
  for (const p of packets) {
    packetMap.set(p.subClaimId, p);
  }

  // Build one row per sub-claim, in original text order
  const rawRows: ReportRow[] = worklist.subClaims.map((sc) => {
    const packet = packetMap.get(sc.id) ?? null;
    return {
      subClaim: sc,
      packet,
      displayNotes: [],
    };
  });

  // Apply ConsistencyPass (adds display notes and global consistency notes)
  const { rows, consistencyNotes } = runConsistencyPass(rawRows);

  // Build headline from the effective verdict of each row
  const verdicts = rows.map((r) => {
    if (r.packet !== null) return r.packet.verdict;
    // No packet: treat as unverifiable (Req 1.3)
    return "unverifiable" as const;
  });
  const counts = countVerdicts(verdicts);
  const label = deriveMixtureLabel(counts);

  return {
    auditId: worklist.auditId,
    createdAt: worklist.createdAt,
    originalText: worklist.originalText,
    headline: { label, counts },
    rows,
    consistencyNotes,
  };
}
