import type { PhotovoltaicInstallationExpense } from "shared";
import { typedObjectEntries } from "shared";

import { useAppSelector } from "@/app/hooks/store.hooks";
import { useRenewableEnergyForm } from "@/features/create-project/views/photovoltaic-power-station/renewable-energy-form/useRenewableEnergyForm";

import PhotovoltaicPanelsInstallationExpensesForm, {
  type FormValues,
} from "./InstallationExpensesForm";

const purposeMapKeys = {
  technicalStudyAmount: "technical_studies",
  worksAmount: "installation_works",
  otherAmount: "other",
} as const satisfies Record<keyof FormValues, PhotovoltaicInstallationExpense["purpose"]>;

function PhotovoltaicPanelsInstallationExpensesFormContainer() {
  const {
    onBack,
    onRequestStepCompletion,
    selectPhotovoltaicPowerStationInstallationExpensesInitialValues,
  } = useRenewableEnergyForm();

  const { installationExpenses, defaultValues } = useAppSelector(
    selectPhotovoltaicPowerStationInstallationExpensesInitialValues,
  );

  return (
    <PhotovoltaicPanelsInstallationExpensesForm
      currentValues={installationExpenses}
      suggestedValues={defaultValues}
      onSubmit={(formData: FormValues) => {
        const expenses: PhotovoltaicInstallationExpense[] = typedObjectEntries(formData)
          .filter(([, amount]) => amount && amount > 0)
          .map(([purpose, amount]) => ({
            amount: amount as number,
            purpose: purposeMapKeys[purpose],
          }));
        onRequestStepCompletion({
          stepId: "RENEWABLE_ENERGY_EXPENSES_PHOTOVOLTAIC_PANELS_INSTALLATION",
          answers: { photovoltaicPanelsInstallationExpenses: expenses },
        });
      }}
      onBack={onBack}
    />
  );
}

export default PhotovoltaicPanelsInstallationExpensesFormContainer;
