import type { ImpactsExportDocument, ImpactsExportFormat, PdfExportSectionSelection } from "shared";

import { DomainEvent } from "src/shared-kernel/domainEvent";

export const RECONVERSION_PROJECT_IMPACTS_EXPORTED = "reconversion-project.impacts-exported";

// The document the user downloaded. `sections` only exists for the detailed report.
export type ExportedImpactsDocument =
  | { document: Extract<ImpactsExportDocument, "synthesis"> }
  | {
      document: Extract<ImpactsExportDocument, "detailed_report">;
      sections: PdfExportSectionSelection;
    };

export type ReconversionProjectImpactsExportedEvent = DomainEvent<
  typeof RECONVERSION_PROJECT_IMPACTS_EXPORTED,
  {
    userId: string;
    reconversionProjectId: string;
    format: ImpactsExportFormat;
  } & ExportedImpactsDocument
>;

export const createReconversionProjectImpactsExportedEvent = (
  id: string,
  payload: ReconversionProjectImpactsExportedEvent["payload"],
): ReconversionProjectImpactsExportedEvent => {
  return {
    id,
    name: RECONVERSION_PROJECT_IMPACTS_EXPORTED,
    payload,
  };
};
