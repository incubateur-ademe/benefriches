import { useAppSelector } from "@/app/hooks/store.hooks";
import type { SiteYearlyExpensesConfig } from "@/features/create-site/core/steps/site-management/expenses.functions";
import { useCustomSiteForm } from "@/features/create-site/views/site-form/useCustomSiteForm";

import SiteYearlyExpensesForm, { type FormValues } from "./SiteYearlyExpensesForm";
import { mapFormDataToExpenses } from "./mappers";

function SiteYearlyExpensesFormContainer() {
  const { onBack, onRequestStepCompletion, selectSiteYearlyExpensesViewData } = useCustomSiteForm();
  const {
    siteNature,
    hasTenant,
    managementExpensesConfig,
    securityExpensesConfig,
    currentValues,
    suggestions,
  } = useAppSelector(selectSiteYearlyExpensesViewData);

  const expensesBaseconfig: SiteYearlyExpensesConfig = [
    ...managementExpensesConfig,
    ...securityExpensesConfig,
  ];

  return (
    <SiteYearlyExpensesForm
      siteNature={siteNature}
      hasTenant={hasTenant}
      currentValues={currentValues}
      onBack={() => {
        onBack();
      }}
      onSubmit={(formData: FormValues) => {
        const expenses = mapFormDataToExpenses(formData, expensesBaseconfig);
        onRequestStepCompletion({ stepId: "YEARLY_EXPENSES", answers: expenses });
      }}
      suggestions={suggestions}
      siteManagementYearlyExpensesConfig={managementExpensesConfig}
      siteSecurityExpensesConfig={securityExpensesConfig}
    />
  );
}

export default SiteYearlyExpensesFormContainer;
