import { type DocumentProps, usePDF } from "@react-pdf/renderer";
import { useEffect, useRef } from "react";

export const GENERATING_DOCUMENT_MESSAGE = "Génération du document...";
export const DOCUMENT_GENERATION_ERROR_MESSAGE = "Erreur lors de la génération du document.";

type Props = {
  // the react-pdf document to generate
  pdfDocument: React.ReactElement<DocumentProps>;
  // start of the downloaded file's name, e.g. "Export Bénéfriches"
  fileNamePrefix: string;
  projectName: string;
  onDownloaded: () => void;
};

// Generates the PDF in the browser, then downloads it without waiting for another click.
export default function PdfFileDownload({
  pdfDocument,
  fileNamePrefix,
  projectName,
  onDownloaded,
}: Props) {
  const [instance] = usePDF({ document: pdfDocument });
  const isDownloaded = useRef(false);

  useEffect(() => {
    if (!instance.url || isDownloaded.current) return;
    isDownloaded.current = true;

    const link = document.createElement("a");
    link.href = instance.url;
    link.download = `${fileNamePrefix} ${new Date().toLocaleDateString("fr-FR")} - Projet ${projectName}.pdf`;
    link.click();
    onDownloaded();
  }, [instance.url, fileNamePrefix, projectName, onDownloaded]);

  if (instance.error) return DOCUMENT_GENERATION_ERROR_MESSAGE;

  return GENERATING_DOCUMENT_MESSAGE;
}
