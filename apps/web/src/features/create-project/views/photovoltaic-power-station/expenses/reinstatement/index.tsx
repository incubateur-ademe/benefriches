import { useAppSelector } from "@/app/hooks/store.hooks";
import { useRenewableEnergyForm } from "@/features/create-project/views/photovoltaic-power-station/renewable-energy-form/useRenewableEnergyForm";
import ReinstatementsExpensesForm from "@/features/create-project/views/project-form/common/expenses/reinstatement/ReinstatementExpensesForm";
import {
  mapFormValuesToReinstatementExpenses,
  mapReinstatementExpensesToFormValues,
} from "@/features/create-project/views/project-form/common/expenses/reinstatement/mappers";

function ReinstatementExpensesFormContainer() {
  const {
    onBack,
    onRequestStepCompletion,
    selectPVReinstatementExpensesViewData,
    selectProjectExpensesSummaryDataView,
  } = useRenewableEnergyForm();
  const {
    decontaminatedSurfaceArea,
    reinstatementExpenses: currentValues,
    defaultValues,
  } = useAppSelector(selectPVReinstatementExpensesViewData);

  const expensesSummary = useAppSelector(selectProjectExpensesSummaryDataView);

  return (
    <ReinstatementsExpensesForm
      onBack={onBack}
      onSubmit={(expenses) => {
        onRequestStepCompletion({
          stepId: "RENEWABLE_ENERGY_EXPENSES_REINSTATEMENT",
          answers: { reinstatementExpenses: mapFormValuesToReinstatementExpenses(expenses) },
        });
      }}
      hasProjectedDecontamination={Boolean(
        decontaminatedSurfaceArea && decontaminatedSurfaceArea > 0,
      )}
      currentValues={
        currentValues ? mapReinstatementExpensesToFormValues(currentValues) : undefined
      }
      defaultValues={
        defaultValues ? mapReinstatementExpensesToFormValues(defaultValues) : undefined
      }
      expensesSummary={expensesSummary.map((item) => ({
        ...item,
        current: item.name === "RENEWABLE_ENERGY_EXPENSES_REINSTATEMENT",
      }))}
    />
  );
}

export default ReinstatementExpensesFormContainer;
