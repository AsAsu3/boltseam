/**
 * Public API of the stitcher package.
 */
export { stitch } from "./stitcher.ts";
export type {
  ReportModel,
  ReportRow,
  Headline,
  HeadlineCounts,
  MixtureLabel,
  ConsistencyNote,
  ConsistencyNoteKind,
} from "./types.ts";
export { deriveMixtureLabel, countVerdicts } from "./mixtureLabel.ts";
export { runConsistencyPass } from "./consistencyPass.ts";
