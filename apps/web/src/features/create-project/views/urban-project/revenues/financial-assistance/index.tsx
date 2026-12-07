import { useAppSelector } from "@/app/hooks/store.hooks";
import ProjectFinancialAssistanceRevenueForm from "@/features/create-project/views/project-form/common/revenues/financial-assistance";
import { useProjectForm } from "@/features/create-project/views/project-form/useProjectForm";

function ProjectFinancialAssistanceRevenueFormContainer() {
  const {
    onBack,
    onRequestStepCompletion,
    selectStepAnswers,
    selectProjectRevenuesSummaryDataView,
  } = useProjectForm();
  const stepAnswers = useAppSelector(
    selectStepAnswers("URBAN_PROJECT_REVENUE_FINANCIAL_ASSISTANCE"),
  );
  const revenuesSummary = useAppSelector(selectProjectRevenuesSummaryDataView);

  return (
    <ProjectFinancialAssistanceRevenueForm
      onSubmit={(formData) => {
        onRequestStepCompletion({
          stepId: "URBAN_PROJECT_REVENUE_FINANCIAL_ASSISTANCE",
          answers: {
            financialAssistanceRevenues: formData,
          },
        });
      }}
      onBack={onBack}
      revenuesSummary={revenuesSummary.map((item) => ({
        ...item,
        current: item.name === "URBAN_PROJECT_REVENUE_FINANCIAL_ASSISTANCE",
      }))}

      currentValues={{
        publicSubsidies:
          stepAnswers?.financialAssistanceRevenues?.find(
            ({ source }) => source === "public_subsidies",
          )?.amount ?? 0,
        localOrRegionalAuthority:
          stepAnswers?.financialAssistanceRevenues?.find(
            ({ source }) => source === "local_or_regional_authority_participation",
          )?.amount ?? 0,
        other:
          stepAnswers?.financialAssistanceRevenues?.find(({ source }) => source === "other")
            ?.amount ?? 0,
      }}
    />
  );
}

export default ProjectFinancialAssistanceRevenueFormContainer;
