import { lazy } from "react";

import MonetaryInputsForm from "@/shared/views/components/form/MonetaryInputsForm/MonetaryInputsForm";
import type { SuggestedValuesModalComponentType } from "@/shared/views/components/form/MonetaryInputsForm/SuggestedValuesModalContent";

const MODAL_FILES = [
  lazy<SuggestedValuesModalComponentType>(
    () =>
      import("@/features/projects/views/impact-description-modals/mdx-component/economic-balance/photovoltaic_development_plan_installation.mdx"),
  ),
  lazy<SuggestedValuesModalComponentType>(
    () =>
      import("@/features/projects/views/impact-description-modals/mdx-component/economic-balance/photovoltaic_technical_studies.mdx"),
  ),
  lazy<SuggestedValuesModalComponentType>(
    () =>
      import("@/features/projects/views/impact-description-modals/mdx-component/economic-balance/photovoltaic_other.mdx"),
  ),
];

export type FormValues = {
  worksAmount: number | undefined;
  technicalStudyAmount: number | undefined;
  otherAmount: number | undefined;
};

type Props = {
  onSubmit: (data: FormValues) => void;
  onBack: () => void;
  currentValues: FormValues | undefined;
  suggestedValues: FormValues | undefined;
  expensesSummary: { label: string; value?: number; current: boolean }[];
};

function PhotovoltaicPanelsInstallationExpensesForm({
  onSubmit,
  onBack,
  currentValues,
  suggestedValues,
  expensesSummary,
}: Props) {
  return (
    <MonetaryInputsForm
      title="Dépenses d'installation de la centrale photovoltaïque"
      onSubmit={onSubmit}
      onBack={onBack}
      fields={[
        {
          name: "worksAmount",
          label: "Travaux d'installation",
        },
        {
          name: "technicalStudyAmount",
          label: "Études et honoraires techniques",
        },
        {
          name: "otherAmount",
          label: "Autres dépenses d'installation",
        },
      ]}
      currentValues={currentValues}
      suggestions={{
        values: suggestedValues,
        explanation: {
          type: "lazyMdx",
          files: MODAL_FILES,
        },
      }}
      chartTitle="Dépenses"
      chartData={expensesSummary}
      chartColor="negative"
    />
  );
}

export default PhotovoltaicPanelsInstallationExpensesForm;
