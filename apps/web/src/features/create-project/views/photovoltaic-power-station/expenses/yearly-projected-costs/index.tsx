import { type RecurringExpensePurpose, typedObjectKeys } from "shared";

import { useAppSelector } from "@/app/hooks/store.hooks";
import { useRenewableEnergyForm } from "@/features/create-project/views/photovoltaic-power-station/renewable-energy-form/useRenewableEnergyForm";
import ExternalLink from "@/shared/views/components/ExternalLink/ExternalLink";
import MonetaryInputsForm from "@/shared/views/components/form/MonetaryInputsForm/MonetaryInputsForm";

const FIELDS: { name: RecurringExpensePurpose; label: string }[] = [
  { name: "rent", label: "Loyer" },
  { name: "maintenance", label: "Maintenance" },
  { name: "taxes", label: "Taxes et impôts" },
  { name: "other", label: "Autres dépenses" },
];

function YearlyProjectedExpensesFormContainer() {
  const {
    onBack,
    onRequestStepCompletion,
    selectPhotovoltaicPowerStationYearlyExpensesInitialValues,
    selectProjectExpensesSummaryDataView,
  } = useRenewableEnergyForm();
  const { currentValues, suggestedValues } = useAppSelector(
    selectPhotovoltaicPowerStationYearlyExpensesInitialValues,
  );

  const expensesSummary = useAppSelector(selectProjectExpensesSummaryDataView);

  return (
    <MonetaryInputsForm
      currentValues={currentValues}
      fields={FIELDS}
      suggestions={{
        values: suggestedValues,
        explanation: {
          type: "node",
          children: (
            <>
              <p>
                Montants calculés d’après les informations que vous avez renseignées (Puissance
                installée en KWc) et les dépenses financiers moyens en France de chaque poste de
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
      addonText="€ / an"
      onSubmit={(expenses) => {
        onRequestStepCompletion({
          stepId: "RENEWABLE_ENERGY_EXPENSES_PROJECTED_YEARLY_EXPENSES",
          answers: {
            yearlyProjectedExpenses: typedObjectKeys(expenses)
              .filter((sourceKey) => !!expenses[sourceKey])
              .map((sourceKey) => ({
                purpose: sourceKey,
                amount: expenses[sourceKey] as number,
              })),
          },
        });
      }}
      onBack={onBack}
      title="Dépenses annuelles d'exploitation"
      chartTitle="Dépenses"
      chartColor="negative"
      chartData={expensesSummary.map((item) => ({
        ...item,
        current: item.name === "RENEWABLE_ENERGY_EXPENSES_PROJECTED_YEARLY_EXPENSES",
      }))}
    />
  );
}

export default YearlyProjectedExpensesFormContainer;
