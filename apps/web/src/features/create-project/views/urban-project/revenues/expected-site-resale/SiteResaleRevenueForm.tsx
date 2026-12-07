import { computePropertyTransferDutiesFromSellingPrice } from "shared";

import ExternalLink from "@/shared/views/components/ExternalLink/ExternalLink";
import MonetaryInputsForm from "@/shared/views/components/form/MonetaryInputsForm/MonetaryInputsForm";
import FormWarning from "@/shared/views/layout/WizardFormLayout/FormWarning";

import SiteLandValuesExplanation, {
  type LandValuesExplanationProps,
} from "../../../project-form/modal-content/SiteLandValuesExplanation";

type Props = {
  currentValues: FormValues | undefined;
  defaultValues: FormValues | undefined;
  landValues?: LandValuesExplanationProps;
  onSubmit: (data: FormValues) => void;
  onBack: () => void;
  revenuesSummary: { label: string; value?: number; current: boolean }[];
};

type FormValues = {
  sellingPrice: number | undefined;
  propertyTransferDuties: number | undefined;
};

const SiteResaleRevenueForm = ({
  currentValues,
  defaultValues,
  landValues,
  onSubmit,
  onBack,
  revenuesSummary,
}: Props) => {
  return (
    <MonetaryInputsForm
      chartData={revenuesSummary}
      chartTitle="Recettes"
      title="Montant de la vente du foncier aménagé"
      onSubmit={onSubmit}
      onBack={onBack}
      onFieldChange={[
        {
          field: "sellingPrice",
          cb: ({ sellingPrice }, setValue) => {
            if (sellingPrice && !isNaN(sellingPrice)) {
              setValue(
                "propertyTransferDuties",
                computePropertyTransferDutiesFromSellingPrice(sellingPrice),
              );
            }
          },
        },
      ]}
      fields={[
        {
          name: "sellingPrice",
          label: "Prix de vente",
        },
        {
          name: "propertyTransferDuties",
          label: "Droit de mutation",
        },
      ]}
      currentValues={currentValues}
      suggestions={{
        values: defaultValues,
        explanation: landValues
          ? {
              type: "node",
              children: <SiteLandValuesExplanation {...landValues} />,
            }
          : undefined,
        fallback: (
          <FormWarning>
            <div>
              <strong>Estimation indisponible</strong>
              <p>
                Nous n'avons pas pu trouver de données pertinentes pour estimer le prix de revente
                du site. Vous pouvez saisir les montants manuellement si vous les connaissez, ou
                passer cette étape.
              </p>
              <ExternalLink href="https://explore.data.gouv.fr/fr/immobilier?onglet=carte&filtre=tous">
                Explorateur de données de valeurs foncières
              </ExternalLink>
            </div>
          </FormWarning>
        ),
      }}
    />
  );
};

export default SiteResaleRevenueForm;
