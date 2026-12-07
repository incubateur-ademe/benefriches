import { useAppSelector } from "@/app/hooks/store.hooks";
import { useProjectForm } from "@/features/create-project/views/project-form/useProjectForm";

import UrbanProjectInstallationExpensesForm from "./InstallationExpensesForm";
import { mapExpensesToFormValues, mapFormValuesToExpenses } from "./mappers";

function InstallationExpensesFormContainer() {
  const {
    onBack,
    selectStepValues,
    onRequestStepCompletion,
    selectProjectExpensesSummaryDataView,
  } = useProjectForm();

  const step = useAppSelector(selectStepValues("URBAN_PROJECT_EXPENSES_INSTALLATION"));

  const currentValues = step?.payload
    ? mapExpensesToFormValues(step.payload?.installationExpenses ?? [])
    : undefined;

  const defaultValues = step?.defaultValues
    ? mapExpensesToFormValues(step.defaultValues.installationExpenses ?? [])
    : undefined;

  const expensesSummary = useAppSelector(selectProjectExpensesSummaryDataView);

  return (
    <UrbanProjectInstallationExpensesForm
      onSubmit={(formData) => {
        onRequestStepCompletion({
          stepId: "URBAN_PROJECT_EXPENSES_INSTALLATION",
          answers: {
            installationExpenses: mapFormValuesToExpenses(formData),
          },
        });
      }}
      onBack={onBack}
      currentValues={currentValues}
      suggestedValues={defaultValues}
      expensesSummary={expensesSummary.map((item) => ({
        ...item,
        current: item.name === "URBAN_PROJECT_EXPENSES_INSTALLATION",
      }))}
    />
  );
}

export default InstallationExpensesFormContainer;
