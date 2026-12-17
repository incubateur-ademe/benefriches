import z from "zod";

import {
  impactsExportDocumentSchema,
  impactsExportFormatSchema,
  pdfExportSectionSelectionSchema,
} from "../../reconversion-project-impacts/impacts-export";

const synthesisExportedSchema = z.object({
  format: impactsExportFormatSchema,
  document: impactsExportDocumentSchema.extract(["synthesis"]),
});

const detailedReportExportedSchema = z.object({
  format: impactsExportFormatSchema,
  // Optional with a default: a web client loaded before the synthesis existed sends no document,
  // and could only download the detailed report.
  document: impactsExportDocumentSchema
    .extract(["detailed_report"])
    .optional()
    .default("detailed_report"),
  sections: pdfExportSectionSelectionSchema,
});

// No userId: the API takes the user from the access token, never from the body.
// `sections` only exists for the detailed report.
export const reportImpactsExportedRequestDtoSchema = z.discriminatedUnion("document", [
  synthesisExportedSchema,
  detailedReportExportedSchema,
]);

export type ReportImpactsExportedRequestDto = z.infer<typeof reportImpactsExportedRequestDtoSchema>;
