import { useAppSelector } from "@/app/hooks/store.hooks";
import { useProjectForm } from "@/features/create-project/views/project-form/useProjectForm";

import UrbanProjectInstallationExpensesForm from "./InstallationExpensesForm";
import { mapExpensesToFormValues, mapFormValuesToExpenses } from "./mappers";

function InstallationExpensesFormContainer() {
  const { onBack, selectStepValues, onRequestStepCompletion } = useProjectForm();

  const step = useAppSelector(selectStepValues("URBAN_PROJECT_EXPENSES_INSTALLATION"));

  const currentValues = step?.payload
    ? mapExpensesToFormValues(step.payload?.installationExpenses ?? [])
    : undefined;

  const defaultValues = step?.defaultValues
    ? mapExpensesToFormValues(step.defaultValues.installationExpenses ?? [])
    : undefined;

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
    />
  );
}

export default InstallationExpensesFormContainer;
