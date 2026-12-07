import { lazy } from "react";
import { computePropertyTransferDutiesFromSellingPrice } from "shared";

import type { RelatedSiteCityReferenceData } from "@/features/create-project/core/project-form/projectSite.types";
import ExternalLink from "@/shared/views/components/ExternalLink/ExternalLink";
import MonetaryInputsForm from "@/shared/views/components/form/MonetaryInputsForm/MonetaryInputsForm";
import FormWarning from "@/shared/views/layout/WizardFormLayout/FormWarning";

const SiteRealEstateValuesExplanation = lazy(
  () => import("../../../project-form/modal-content/SiteRealEstateValuesExplanation"),
);

type Props = {
  defaultValues: FormValues | undefined;
  currentValues: FormValues | undefined;
  onSubmit: (data: FormValues) => void;
  onBack: () => void;
  revenuesSummary: { label: string; value?: number; current: boolean }[];

  landAndRealEstateValues?: {
    cityName?: string;
    addressLabel: string;
  } & RelatedSiteCityReferenceData["landAndRealEstateValues"];
};

type FormValues = {
  sellingPrice: number | undefined;
  propertyTransferDuties: number | undefined;
};

const BuildingsResaleRevenueForm = ({
  currentValues,
  defaultValues,
  onSubmit,
  onBack,
  landAndRealEstateValues,
  revenuesSummary,
}: Props) => {
  return (
    <MonetaryInputsForm
      chartData={revenuesSummary}
      chartTitle="Recettes"
      title="Montant de la vente des bâtiments"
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
        explanation: landAndRealEstateValues
          ? {
              type: "node",
              children: <SiteRealEstateValuesExplanation {...landAndRealEstateValues} />,
            }
          : undefined,
        fallback: (
          <FormWarning>
            <div>
              <strong>Estimation indisponible</strong>
              <p>
                Nous n'avons pas pu trouver de données pertinentes pour estimer le prix de revente
                des bâtiments. Vous pouvez saisir les montants manuellement si vous les connaissez,
                ou passer cette étape.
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

export default BuildingsResaleRevenueForm;
