import { useIsModalOpen } from "@codegouvfr/react-dsfr/Modal/useIsModalOpen";
import { useState } from "react";

import { exportImpactsModal } from "./createExportModal";
import PdfExportStep from "./pdf-export/PdfExportStep";

type Props = {
  projectId: string;
  siteId: string;
};

export default function ExportImpactsModal({ projectId, siteId }: Props) {
  // Remounting the step on close resets its state (document, sections, generated PDF)
  const [stepKey, setStepKey] = useState(0);

  useIsModalOpen(exportImpactsModal, {
    onConceal: () => {
      setStepKey((key) => key + 1);
    },
  });

  return (
    <exportImpactsModal.Component
      title="Télécharger les impacts du projet"
      iconId="fr-icon-file-download-line"
      size="large"
    >
      <PdfExportStep
        key={stepKey}
        projectId={projectId}
        siteId={siteId}
        onCancel={() => {
          exportImpactsModal.close();
        }}
      />
    </exportImpactsModal.Component>
  );
}
