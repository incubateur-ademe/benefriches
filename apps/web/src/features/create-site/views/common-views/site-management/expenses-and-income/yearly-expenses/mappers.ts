import type { SiteYearlyExpense } from "shared";

import type { SiteYearlyExpensesConfig } from "@/features/create-site/core/steps/site-management/expenses.functions";

import type { FormValues } from "./SiteYearlyExpensesForm";

export const mapFormDataToExpenses = (
  formData: FormValues,
  expensesConfig: SiteYearlyExpensesConfig,
): SiteYearlyExpense[] => {
  return expensesConfig.map(({ purpose, fixedBearer }) => ({
    purpose,
    bearer: fixedBearer ?? formData[purpose]?.bearer ?? "tenant",
    amount: formData[purpose]?.amount ?? 0,
  }));
};
