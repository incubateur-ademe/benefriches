import { useAppSelector } from "@/app/hooks/store.hooks";
import { selectExportImpactsView } from "@/features/projects/application/project-impacts/selectors/exportImpacts.selectors";

import PdfExportDocument from "../../../pdf-impacts-export/pdf-export";
import PdfDownloadLink, {
  DOCUMENT_GENERATION_ERROR_MESSAGE,
  GENERATING_DOCUMENT_MESSAGE,
} from "./PdfDownloadLink";
import type { PdfExportSectionSelection } from "./pdfExportSections";
import { usePdfExport } from "./usePdfExport";

type Props = {
  projectId: string;
  siteId: string;
  selectedSections: PdfExportSectionSelection;
  onDownloadAvailable: () => void;
};

export default function PdfExportDownloadContainer({
  projectId,
  siteId,
  selectedSections,
  onDownloadAvailable,
}: Props) {
  const { loadingState, evaluationPeriodInYears, projectFeatures, siteFeatures, impacts } =
    useAppSelector(selectExportImpactsView);
  const { reportDownloaded } = usePdfExport(projectId, siteId);

  if (loadingState === "idle" || loadingState === "loading") return GENERATING_DOCUMENT_MESSAGE;

  if (loadingState === "error" || !projectFeatures || !siteFeatures)
    return DOCUMENT_GENERATION_ERROR_MESSAGE;

  return (
    <PdfDownloadLink
      pdfDocument={
        <PdfExportDocument
          siteFeatures={siteFeatures}
          projectFeatures={projectFeatures}
          impacts={impacts}
          evaluationPeriodInYears={evaluationPeriodInYears as number}
          selectedSections={selectedSections}
        />
      }
      fileNamePrefix="Export Bénéfriches"
      projectName={projectFeatures.name}
      onDownloadAvailable={onDownloadAvailable}
      onDownloaded={() => {
        reportDownloaded({
          format: "pdf",
          document: "detailed_report",
          sections: selectedSections,
        });
      }}
    />
  );
}
