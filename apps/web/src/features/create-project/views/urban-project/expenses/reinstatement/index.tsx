import { useAppSelector } from "@/app/hooks/store.hooks";
import ReinstatementsExpensesForm from "@/features/create-project/views/project-form/common/expenses/reinstatement/ReinstatementExpensesForm";
import {
  mapFormValuesToReinstatementExpenses,
  mapReinstatementExpensesToFormValues,
} from "@/features/create-project/views/project-form/common/expenses/reinstatement/mappers";
import { useProjectForm } from "@/features/create-project/views/project-form/useProjectForm";

function ReinstatementExpensesFormContainer() {
  const { onBack, onRequestStepCompletion, selectReinstatementExpensesViewData } = useProjectForm();
  const { reinstatementExpenses, defaultValues, decontaminatedSurfaceArea } = useAppSelector(
    selectReinstatementExpensesViewData,
  );

  return (
    <ReinstatementsExpensesForm
      onBack={onBack}
      onSubmit={(data) => {
        onRequestStepCompletion({
          stepId: "URBAN_PROJECT_EXPENSES_REINSTATEMENT",
          answers: {
            reinstatementExpenses: mapFormValuesToReinstatementExpenses(data),
          },
        });
      }}
      hasProjectedDecontamination={Boolean(
        decontaminatedSurfaceArea && decontaminatedSurfaceArea > 0,
      )}
      currentValues={
        reinstatementExpenses
          ? mapReinstatementExpensesToFormValues(reinstatementExpenses)
          : undefined
      }
      defaultValues={
        defaultValues ? mapReinstatementExpensesToFormValues(defaultValues) : undefined
      }
    />
  );
}

export default ReinstatementExpensesFormContainer;
