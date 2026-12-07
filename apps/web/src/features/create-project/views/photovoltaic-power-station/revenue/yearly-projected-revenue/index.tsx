import type { RecurringRevenue } from "shared";

import { useAppSelector } from "@/app/hooks/store.hooks";
import { useRenewableEnergyForm } from "@/features/create-project/views/photovoltaic-power-station/renewable-energy-form/useRenewableEnergyForm";
import { getLabelForRecurringRevenueSource } from "@/shared/core/reconversionProject";
import ExternalLink from "@/shared/views/components/ExternalLink/ExternalLink";
import MonetaryInputsForm from "@/shared/views/components/form/MonetaryInputsForm/MonetaryInputsForm";

const FIELDS: {
  name: Extract<RecurringRevenue["source"], "operations" | "other">;
  label: string;
}[] = [
  { name: "operations", label: getLabelForRecurringRevenueSource("operations") },
  { name: "other", label: getLabelForRecurringRevenueSource("other") },
];

function YearlyProjectedRevenueFormContainer() {
  const {
    onBack,
    onRequestStepCompletion,
    selectPVYearlyProjectedRevenueViewData,
    selectProjectRevenuesSummaryDataView,
  } = useRenewableEnergyForm();

  const { currentValues, suggestedValues } = useAppSelector(selectPVYearlyProjectedRevenueViewData);
  const revenuesSummary = useAppSelector(selectProjectRevenuesSummaryDataView);

  return (
    <MonetaryInputsForm
      onBack={onBack}
      onSubmit={(formData) => {
        const yearlyProjectedRevenues: RecurringRevenue[] = [];
        for (const { name: field } of FIELDS) {
          if (formData[field] !== undefined) {
            yearlyProjectedRevenues.push({
              source: field,
              amount: formData[field],
            });
          }
        }
        onRequestStepCompletion({
          stepId: "RENEWABLE_ENERGY_REVENUE_PROJECTED_YEARLY_REVENUE",
          answers: { yearlyProjectedRevenues },
        });
      }}
      title="Recettes annuelles d'exploitation"
      currentValues={currentValues}
      fields={FIELDS}
      addonText="€ / an"
      suggestions={{
        values: suggestedValues,
        explanation: {
          type: "node",
          children: (
            <>
              <p>
                Montants calculés d’après les informations que vous avez renseignées (Production
                annuelle en KWh) et les dépenses financiers moyens en France de chaque poste de
                dépense.
              </p>
              <p>
                <strong>Source&nbsp;: </strong>
                <br />
                <ExternalLink href="https://www.cre.fr/documents/Publications/Rapports-thematiques/Couts-et-rentabilites-du-grand-photovoltaique-en-metropole-continentale">
                  Commission de régulation de l'énergie
                </ExternalLink>
              </p>
            </>
          ),
        },
      }}
      chartTitle="Recettes"
      chartData={revenuesSummary.map((item) => ({
        ...item,
        current: item.name === "RENEWABLE_ENERGY_REVENUE_PROJECTED_YEARLY_REVENUE",
      }))}
    />
  );
}

export default YearlyProjectedRevenueFormContainer;
