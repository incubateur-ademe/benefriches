import Button from "@codegouvfr/react-dsfr/Button";
import { useState } from "react";
import type { ImpactsExportDocument } from "shared";

import PdfExportDownload from ".";
import PdfDocumentSelector from "./PdfDocumentSelector";
import PdfExportForm from "./PdfExportForm";
import {
  getDefaultSectionSelection,
  hasAtLeastOneSectionSelected,
  type PdfExportSectionId,
  type PdfExportSectionSelection,
} from "./pdfExportSections";
import SynthesisPdfExportDownload from "./synthesis";

type Props = {
  projectId: string;
  siteId: string;
  onCancel: () => void;
};

type ActionButtonProps = {
  canGenerate: boolean;
  shouldRenderPdf: boolean;
  isDownloadAvailable: boolean;
  onGenerateClick: () => void;
  downloadElement: React.ReactNode;
};

function ActionButton({
  canGenerate,
  shouldRenderPdf,
  isDownloadAvailable,
  onGenerateClick,
  downloadElement,
}: ActionButtonProps) {
  if (shouldRenderPdf) {
    return (
      <Button type="submit" disabled={!isDownloadAvailable || !canGenerate}>
        {downloadElement}
      </Button>
    );
  }

  return (
    <Button disabled={!canGenerate} onClick={onGenerateClick}>
      Générer le PDF
    </Button>
  );
}

export default function PdfExportStep({ projectId, siteId, onCancel }: Props) {
  const [isDownloadAvailable, setIsDownloadAvailable] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<ImpactsExportDocument>("synthesis");
  const [selectedSections, setSelectedSections] = useState<PdfExportSectionSelection>(
    getDefaultSectionSelection,
  );
  const [shouldRenderPdf, setShouldRenderPdf] = useState(false);

  // A generated PDF no longer matches the form once the document or its sections change
  const resetGeneratedPdf = () => {
    setShouldRenderPdf(false);
    setIsDownloadAvailable(false);
  };

  const handleDocumentChange = (document: ImpactsExportDocument) => {
    setSelectedDocument(document);
    resetGeneratedPdf();
  };

  const handleSectionChange = (sectionKey: PdfExportSectionId, checked: boolean) => {
    setSelectedSections((prev) => ({ ...prev, [sectionKey]: checked }));
    resetGeneratedPdf();
  };

  const handleGenerate = () => {
    setShouldRenderPdf(true);
  };

  const handleDownloadAvailable = () => {
    setIsDownloadAvailable(true);
  };

  // Sections only apply to the detailed report
  const canGenerate =
    selectedDocument === "synthesis" || hasAtLeastOneSectionSelected(selectedSections);

  return (
    <div>
      <PdfDocumentSelector value={selectedDocument} onChange={handleDocumentChange} />
      {selectedDocument === "detailed_report" && (
        <PdfExportForm selectedSections={selectedSections} onSectionChange={handleSectionChange} />
      )}
      {/* we use a negative margin here to compensate Modal padding-bottom */}
      <div className="fr-btns-group fr-btns-group--right fr-btns-group--inline-lg mt-6 -mb-12">
        <Button priority="secondary" onClick={onCancel}>
          Annuler
        </Button>
        <ActionButton
          canGenerate={canGenerate}
          shouldRenderPdf={shouldRenderPdf}
          isDownloadAvailable={isDownloadAvailable}
          onGenerateClick={handleGenerate}
          downloadElement={
            selectedDocument === "synthesis" ? (
              <SynthesisPdfExportDownload
                projectId={projectId}
                siteId={siteId}
                onDownloadAvailable={handleDownloadAvailable}
              />
            ) : (
              <PdfExportDownload
                projectId={projectId}
                siteId={siteId}
                selectedSections={selectedSections}
                onDownloadAvailable={handleDownloadAvailable}
              />
            )
          }
        />
      </div>
    </div>
  );
}
