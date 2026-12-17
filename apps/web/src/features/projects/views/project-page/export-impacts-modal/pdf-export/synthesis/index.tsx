import { useEffect } from "react";

import { useAppDispatch, useAppSelector } from "@/app/hooks/store.hooks";
import { selectImpactsSynthesisExportViewData } from "@/features/projects/core/impacts-synthesis/impactsSynthesis.selectors";
import { siteMapImageRequested } from "@/features/projects/core/site-map/siteMapImageRequested.action";

import ImpactsSynthesisPdfDocument from "../../../../pdf-impacts-export/synthesis/ImpactsSynthesisPdfDocument";
import PdfDownloadLink, {
  DOCUMENT_GENERATION_ERROR_MESSAGE,
  GENERATING_DOCUMENT_MESSAGE,
} from "../PdfDownloadLink";
import { usePdfExport } from "../usePdfExport";

type Props = {
  projectId: string;
  siteId: string;
  onDownloadAvailable: () => void;
};

export default function SynthesisPdfExportDownloadContainer({
  projectId,
  siteId,
  onDownloadAvailable,
}: Props) {
  const dispatch = useAppDispatch();
  const {
    loadingState,
    synthesis,
    siteFeatures,
    projectFeatures,
    siteLocation,
    siteMap,
    isSiteMapSettled,
  } = useAppSelector(selectImpactsSynthesisExportViewData);
  const { reportDownloaded } = usePdfExport(projectId, siteId);

  // The thunk gives up after a few seconds: a missing map never blocks the export.
  useEffect(() => {
    if (siteLocation) void dispatch(siteMapImageRequested(siteLocation));
  }, [dispatch, siteLocation]);

  if (loadingState === "idle" || loadingState === "loading") return GENERATING_DOCUMENT_MESSAGE;

  if (loadingState === "error" || !synthesis || !projectFeatures || !siteFeatures)
    return DOCUMENT_GENERATION_ERROR_MESSAGE;

  // react-pdf generates the file when the link mounts: wait for the map (or its failure) first, so the
  // file is generated once, with its final content.
  if (!isSiteMapSettled) return GENERATING_DOCUMENT_MESSAGE;

  return (
    <PdfDownloadLink
      pdfDocument={
        <ImpactsSynthesisPdfDocument
          synthesis={synthesis}
          siteFeatures={siteFeatures}
          projectFeatures={projectFeatures}
          siteMap={siteMap}
        />
      }
      fileNamePrefix="Synthèse Bénéfriches"
      projectName={projectFeatures.name}
      onDownloadAvailable={onDownloadAvailable}
      onDownloaded={() => {
        reportDownloaded({ format: "pdf", document: "synthesis" });
      }}
    />
  );
}
