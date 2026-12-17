import z from "zod";

// Formats a user can download a project's impacts in. Only PDF is offered today; Excel and the
// sharing link are disabled in the UI.
export const impactsExportFormatSchema = z.enum(["pdf"]);

export type ImpactsExportFormat = z.infer<typeof impactsExportFormatSchema>;

// Documents a user can download as a PDF: the two-page synthesis, or the detailed report made of
// the sections they pick.
export const impactsExportDocumentSchema = z.enum(["synthesis", "detailed_report"]);

export type ImpactsExportDocument = z.infer<typeof impactsExportDocumentSchema>;

// Sections of the detailed report.
export const pdfExportSectionIdSchema = z.enum([
  "siteFeatures",
  "projectFeatures",
  "economicBalance",
  "socioEconomicImpacts",
  "socialImpacts",
  "environmentalImpacts",
  "aboutBenefriches",
]);

export type PdfExportSectionId = z.infer<typeof pdfExportSectionIdSchema>;

// Exhaustive: every section id is required, with whether the user included it in the PDF.
export const pdfExportSectionSelectionSchema = z.record(pdfExportSectionIdSchema, z.boolean());

export type PdfExportSectionSelection = z.infer<typeof pdfExportSectionSelectionSchema>;
