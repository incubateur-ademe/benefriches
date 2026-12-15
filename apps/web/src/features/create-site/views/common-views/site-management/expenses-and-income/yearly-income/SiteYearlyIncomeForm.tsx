import ExternalLink from "@/shared/views/components/ExternalLink/ExternalLink";
import MonetaryInputsForm from "@/shared/views/components/form/MonetaryInputsForm/MonetaryInputsForm";

type Props = {
  onSubmit: (data: FormValues) => void;
  onBack: () => void;
  currentValues: FormValues;
  suggestions: { values: FormValues };
};

export type FormValues = Record<"product-sales" | "subsidies" | "other", number | undefined>;

export const FIELDS: { name: "product-sales" | "subsidies" | "other"; label: string }[] = [
  { name: "product-sales", label: "Vente de produits" },
  { name: "subsidies", label: "Subventions" },
  { name: "other", label: "Autres recettes" },
];

function SiteYearlyIncomeForm({ onSubmit, onBack, currentValues, suggestions }: Props) {
  return (
    <MonetaryInputsForm
      title="Recettes annuelles liées à l'exploitation"
      addonText="€ / an"
      onBack={onBack}
      onSubmit={onSubmit}
      currentValues={currentValues}
      fields={FIELDS}
      suggestions={{
        values: suggestions.values,
        explanation: {
          type: "node",
          children: (
            <>
              <p>
                Montants calculés d’après les informations que vous avez renseigné et les dépenses
                financiers moyens en France de chaque poste de dépense.
              </p>
              <span>Sources&nbsp;:</span>
              <ul>
                <li>
                  <ExternalLink href="https://agreste.agriculture.gouv.fr/agreste-web/download/publication/publie/Chd2418/cd2024-18_Rica2023-v2.pdf">
                    Résultats économiques des exploitations agricoles en France - Chiffres clés 2023
                    RICA
                  </ExternalLink>
                </li>
              </ul>
            </>
          ),
        },
      }}
    />
  );
}

export default SiteYearlyIncomeForm;
