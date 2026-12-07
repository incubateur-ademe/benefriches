import { useAppSelector } from "@/app/hooks/store.hooks";
import { useProjectForm } from "@/features/create-project/views/project-form/useProjectForm";

import BuildingsConstructionAndRehabilitationExpensesForm from "./BuildingsConstructionAndRehabilitationExpensesForm";

export default function BuildingsConstructionAndRehabilitationExpensesContainer() {
  const {
    onBack,
    onRequestStepCompletion,
    selectExpensesBuildingsConstructionAndRehabilitationViewData,
    selectProjectExpensesSummaryDataView,
  } = useProjectForm();
  const viewData = useAppSelector(selectExpensesBuildingsConstructionAndRehabilitationViewData);
  const expensesSummary = useAppSelector(selectProjectExpensesSummaryDataView);

  return (
    <BuildingsConstructionAndRehabilitationExpensesForm
      currentValues={{
        technicalStudiesAndFees: viewData.technicalStudiesAndFees,
        buildingsConstructionWorks: viewData.buildingsConstructionWorks,
        buildingsRehabilitationWorks: viewData.buildingsRehabilitationWorks,
        otherConstructionExpenses: viewData.otherConstructionExpenses,
      }}
      hasConstruction={viewData.hasConstruction}
      hasRehabilitation={viewData.hasRehabilitation}
      expensesSummary={expensesSummary.map((item) => ({
        ...item,
        current: item.name === "URBAN_PROJECT_EXPENSES_BUILDINGS_CONSTRUCTION_AND_REHABILITATION",
      }))}
      onBack={onBack}
      onSubmit={(formData) => {
        onRequestStepCompletion({
          stepId: "URBAN_PROJECT_EXPENSES_BUILDINGS_CONSTRUCTION_AND_REHABILITATION",
          answers: {
            technicalStudiesAndFees: formData.technicalStudiesAndFees,
            buildingsConstructionWorks: viewData.hasConstruction
              ? formData.buildingsConstructionWorks
              : undefined,
            buildingsRehabilitationWorks: viewData.hasRehabilitation
              ? formData.buildingsRehabilitationWorks
              : undefined,
            otherConstructionExpenses: formData.otherConstructionExpenses,
          },
        });
      }}
    />
  );
}
