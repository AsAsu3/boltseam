/**
 * Public API of the report package.
 */
export { mountReportView } from "./reportView.ts";
export { generateStaticExport, downloadStaticExport } from "./staticExport.ts";
export { injectReportStyles, REPORT_CSS } from "./reportStyles.ts";
export {
  verdictToText,
  verdictDescription,
  verdictClass,
  reasonCodeToText,
  noteCodeToText,
  organDisplayName,
  mixtureLabelDescription,
} from "./reportLanguage.ts";
