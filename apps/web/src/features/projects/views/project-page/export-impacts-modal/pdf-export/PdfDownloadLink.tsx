import { type DocumentProps, usePDF } from "@react-pdf/renderer";
import { useEffect, useState } from "react";
import { roundToInteger } from "shared";

import { formatNumberFr } from "@/shared/core/format-number/formatNumber";

export const GENERATING_DOCUMENT_MESSAGE = "Génération du document...";
export const DOCUMENT_GENERATION_ERROR_MESSAGE = "Erreur lors de la génération du document.";

const octetsToKo = (octets: number) => octets / 1000;

const formatFileSize = (sizeInOctets: number) => {
  const sizeInKo = octetsToKo(sizeInOctets);
  const roundedSize = roundToInteger(sizeInKo);
  return `${formatNumberFr(roundedSize)} ko`;
};

type Props = {
  // the react-pdf document to generate
  pdfDocument: React.ReactElement<DocumentProps>;
  // start of the downloaded file's name, e.g. "Export Bénéfriches"
  fileNamePrefix: string;
  projectName: string;
  onDownloadAvailable: () => void;
  onDownloaded: () => void;
};

// Generates the PDF in the browser, then shows the link that downloads it.
export default function PdfDownloadLink({
  pdfDocument,
  fileNamePrefix,
  projectName,
  onDownloadAvailable,
  onDownloaded,
}: Props) {
  const [currentDate] = useState(() => new Date().toLocaleDateString("fr-FR"));

  const [instance] = usePDF({ document: pdfDocument });

  useEffect(() => {
    if (instance.url) onDownloadAvailable();
  }, [instance.url, onDownloadAvailable]);

  if (instance.loading) return GENERATING_DOCUMENT_MESSAGE;

  if (instance.error) return DOCUMENT_GENERATION_ERROR_MESSAGE;

  if (instance.url) {
    return (
      <a
        href={instance.url}
        download={`${fileNamePrefix} ${currentDate} - Projet ${projectName}.pdf`}
        onClick={onDownloaded}
      >
        Télécharger le document ({formatFileSize(instance.blob?.size ?? 0)})
      </a>
    );
  }
}
