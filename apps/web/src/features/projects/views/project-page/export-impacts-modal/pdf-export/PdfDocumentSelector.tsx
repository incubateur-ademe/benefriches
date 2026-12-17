import RadioButtons from "@codegouvfr/react-dsfr/RadioButtons";
import type { ImpactsExportDocument } from "shared";

const PDF_DOCUMENT_OPTIONS: { value: ImpactsExportDocument; label: string; hintText: string }[] = [
  {
    value: "synthesis",
    label: "Synthèse",
    hintText:
      "2 pages : score d'impact, chiffres clés, bilan et graphiques. Pour présenter le projet à vos élus et partenaires.",
  },
  {
    value: "detailed_report",
    label: "Rapport détaillé",
    hintText: "Toutes les données du site, du projet et des impacts, section par section.",
  },
];

type Props = {
  value: ImpactsExportDocument;
  onChange: (document: ImpactsExportDocument) => void;
};

export default function PdfDocumentSelector({ value, onChange }: Props) {
  return (
    <RadioButtons
      legend="Quel document souhaitez-vous télécharger ?"
      options={PDF_DOCUMENT_OPTIONS.map((option) => ({
        label: option.label,
        hintText: option.hintText,
        nativeInputProps: {
          checked: value === option.value,
          onChange: () => {
            onChange(option.value);
          },
        },
      }))}
    />
  );
}
