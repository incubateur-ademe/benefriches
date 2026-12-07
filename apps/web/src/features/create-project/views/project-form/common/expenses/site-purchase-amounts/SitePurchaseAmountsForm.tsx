import { computePropertyTransferDutiesFromSellingPrice } from "shared";

import ExternalLink from "@/shared/views/components/ExternalLink/ExternalLink";
import MonetaryInputsForm from "@/shared/views/components/form/MonetaryInputsForm/MonetaryInputsForm";
import FormWarning from "@/shared/views/layout/WizardFormLayout/FormWarning";

import SiteLandValuesExplanation, {
  type LandValuesExplanationProps,
} from "../../../modal-content/SiteLandValuesExplanation";

type Props = {
  currentValues: FormValues | undefined;
  defaultValues: FormValues | undefined;
  onSubmit: (data: FormValues) => void;
  onBack: () => void;
  futureSiteOwnerName: string | undefined;
  landAndRealEstateValues?: LandValuesExplanationProps;
  expensesSummary: { label: string; value?: number; current: boolean }[];
};

export type FormValues = {
  sellingPrice: number | undefined;
  propertyTransferDuties: number | undefined;
};

const SitePurchaseAmountsForm = ({
  currentValues,
  defaultValues,
  onSubmit,
  onBack,
  futureSiteOwnerName,
  landAndRealEstateValues,
  expensesSummary,
}: Props) => {
  return (
    <MonetaryInputsForm
      title={
        <span className="flex flex-col">
          Montant de l'acquisition foncière{" "}
          <span className="text-base mt-1.5 font-normal">
            à la charge de <strong>{futureSiteOwnerName ?? "l'acquéreur"}</strong>
          </span>
        </span>
      }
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
          label: "Prix d'acquisition",
        },
        {
          name: "propertyTransferDuties",
          label: "Droit de mutation",
        },
      ]}
      currentValues={currentValues}
      suggestions={{
        values: defaultValues,
        explanation: landAndRealEstateValues
          ? {
              type: "node",
              children: <SiteLandValuesExplanation {...landAndRealEstateValues} />,
            }
          : undefined,
        fallback: (
          <FormWarning>
            <div>
              <strong>Estimation indisponible</strong>
              <p>
                Nous n'avons pas pu trouver de données pertinentes pour estimer le prix d'achat du
                site. Vous pouvez saisir les montants manuellement si vous les connaissez, ou passer
                cette étape.
              </p>
              <ExternalLink href="https://explore.data.gouv.fr/fr/immobilier?onglet=carte&filtre=tous">
                Explorateur de données de valeurs foncières
              </ExternalLink>
            </div>
          </FormWarning>
        ),
      }}
      chartTitle="Dépenses"
      chartData={expensesSummary}
      chartColor="negative"
    />
  );
};

export default SitePurchaseAmountsForm;
