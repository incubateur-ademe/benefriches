import { useAppSelector } from "@/app/hooks/store.hooks";
import { useRenewableEnergyForm } from "@/features/create-project/views/photovoltaic-power-station/renewable-energy-form/useRenewableEnergyForm";
import ProjectFinancialAssistanceRevenueForm from "@/features/create-project/views/project-form/common/revenues/financial-assistance";

function ProjectFinancialAssistanceRevenueFormContainer() {
  const {
    onBack,
    onRequestStepCompletion,
    selectPhotovoltaicPowerStationFinancialAssistanceRevenueInitialValues,
    selectProjectRevenuesSummaryDataView,
  } = useRenewableEnergyForm();
  const currentValues = useAppSelector(
    selectPhotovoltaicPowerStationFinancialAssistanceRevenueInitialValues,
  );
  const revenuesSummary = useAppSelector(selectProjectRevenuesSummaryDataView);

  return (
    <ProjectFinancialAssistanceRevenueForm
      currentValues={currentValues}
      onBack={onBack}
      onSubmit={(revenues) => {
        onRequestStepCompletion({
          stepId: "RENEWABLE_ENERGY_REVENUE_FINANCIAL_ASSISTANCE",
          answers: { financialAssistanceRevenues: revenues },
        });
      }}
      revenuesSummary={revenuesSummary.map((item) => ({
        ...item,
        current: item.name === "RENEWABLE_ENERGY_REVENUE_FINANCIAL_ASSISTANCE",
      }))}
    />
  );
}

export default ProjectFinancialAssistanceRevenueFormContainer;
