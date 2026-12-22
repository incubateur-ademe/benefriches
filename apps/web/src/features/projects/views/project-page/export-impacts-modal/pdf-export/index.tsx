import { useAppSelector } from "@/app/hooks/store.hooks";
import { selectExportImpactsView } from "@/features/projects/application/project-impacts/selectors/exportImpacts.selectors";

import PdfExportDocument from "../../../pdf-impacts-export/pdf-export";
import PdfFileDownload, {
  DOCUMENT_GENERATION_ERROR_MESSAGE,
  GENERATING_DOCUMENT_MESSAGE,
} from "./PdfFileDownload";
import type { PdfExportSectionSelection } from "./pdfExportSections";
import { usePdfExport } from "./usePdfExport";

type Props = {
  projectId: string;
  siteId: string;
  selectedSections: PdfExportSectionSelection;
  onDownloaded: () => void;
};

export default function PdfExportDownloadContainer({
  projectId,
  siteId,
  selectedSections,
  onDownloaded,
}: Props) {
  const { loadingState, evaluationPeriodInYears, projectFeatures, siteFeatures, impacts } =
    useAppSelector(selectExportImpactsView);
  const { reportDownloaded } = usePdfExport(projectId, siteId);

  if (loadingState === "idle" || loadingState === "loading") return GENERATING_DOCUMENT_MESSAGE;

  if (loadingState === "error" || !projectFeatures || !siteFeatures)
    return DOCUMENT_GENERATION_ERROR_MESSAGE;

  return (
    <PdfFileDownload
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
      onDownloaded={() => {
        reportDownloaded({
          format: "pdf",
          document: "detailed_report",
          sections: selectedSections,
        });
        onDownloaded();
      }}
    />
  );
}
