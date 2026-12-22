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

export default function PdfExportStep({ projectId, siteId, onCancel }: Props) {
  const [selectedDocument, setSelectedDocument] = useState<ImpactsExportDocument>("synthesis");
  const [selectedSections, setSelectedSections] = useState<PdfExportSectionSelection>(
    getDefaultSectionSelection,
  );
  const [isGenerating, setIsGenerating] = useState(false);

  // A PDF being generated no longer matches the form once the document or its sections change
  const cancelGeneration = () => {
    setIsGenerating(false);
  };

  const handleDocumentChange = (document: ImpactsExportDocument) => {
    setSelectedDocument(document);
    cancelGeneration();
  };

  const handleSectionChange = (sectionKey: PdfExportSectionId, checked: boolean) => {
    setSelectedSections((prev) => ({ ...prev, [sectionKey]: checked }));
    cancelGeneration();
  };

  const handleGenerate = () => {
    setIsGenerating(true);
  };

  // Unmounting the download gets the button ready for another export
  const handleDownloaded = () => {
    setIsGenerating(false);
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
        {isGenerating ? (
          <Button disabled>
            {selectedDocument === "synthesis" ? (
              <SynthesisPdfExportDownload
                projectId={projectId}
                siteId={siteId}
                onDownloaded={handleDownloaded}
              />
            ) : (
              <PdfExportDownload
                projectId={projectId}
                siteId={siteId}
                selectedSections={selectedSections}
                onDownloaded={handleDownloaded}
              />
            )}
          </Button>
        ) : (
          <Button disabled={!canGenerate} onClick={handleGenerate}>
            Télécharger le PDF
          </Button>
        )}
      </div>
    </div>
  );
}
