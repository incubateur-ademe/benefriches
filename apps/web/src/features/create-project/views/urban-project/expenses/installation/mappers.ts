import type { UrbanProjectDevelopmentExpense } from "shared";
import { typedObjectEntries } from "shared";

import type { FormValues } from "./InstallationExpensesForm";

const purposeMapKeys = {
  technicalStudyAmount: "technical_studies",
  worksAmount: "development_works",
  otherAmount: "other",
} as const satisfies Record<keyof FormValues, UrbanProjectDevelopmentExpense["purpose"]>;

const expensesToFormValuesMap = {
  technical_studies: "technicalStudyAmount",
  development_works: "worksAmount",
  other: "otherAmount",
} as const satisfies Record<UrbanProjectDevelopmentExpense["purpose"], keyof FormValues>;

export const mapFormValuesToExpenses = (
  formValues: FormValues,
): UrbanProjectDevelopmentExpense[] => {
  return typedObjectEntries(formValues)
    .filter(([, amount]) => amount && amount > 0)
    .map(([purpose, amount]) => ({
      amount: amount as number,
      purpose: purposeMapKeys[purpose],
    }));
};

export const mapExpensesToFormValues = (expenses: UrbanProjectDevelopmentExpense[]): FormValues => {
  return expenses.reduce<FormValues>(
    (acc, cur) => {
      return { ...acc, [expensesToFormValuesMap[cur.purpose]]: cur.amount };
    },
    { worksAmount: undefined, technicalStudyAmount: undefined, otherAmount: undefined },
  );
};
