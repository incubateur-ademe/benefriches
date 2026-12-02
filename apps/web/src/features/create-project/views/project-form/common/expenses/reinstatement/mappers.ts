import type { ReinstatementExpense, ReinstatementExpensePurpose } from "shared";
import { typedObjectKeys } from "shared";

import type { FormValues } from "./ReinstatementExpensesForm";

const formValuesExpensesMap = {
  asbestosRemovalAmount: "asbestos_removal",
  deimpermeabilizationAmount: "deimpermeabilization",
  demolitionAmount: "demolition",
  otherReinstatementExpenseAmount: "other_reinstatement",
  remediationAmount: "remediation",
  sustainableSoilsReinstatementAmount: "sustainable_soils_reinstatement",
  wasteCollectionAmount: "waste_collection",
} as const satisfies Record<keyof FormValues, ReinstatementExpense["purpose"]>;

const expensesToFormValuesMap = {
  asbestos_removal: "asbestosRemovalAmount",
  deimpermeabilization: "deimpermeabilizationAmount",
  demolition: "demolitionAmount",
  other_reinstatement: "otherReinstatementExpenseAmount",
  remediation: "remediationAmount",
  sustainable_soils_reinstatement: "sustainableSoilsReinstatementAmount",
  waste_collection: "wasteCollectionAmount",
} as const satisfies Record<ReinstatementExpensePurpose, keyof FormValues>;

export const mapFormValuesToReinstatementExpenses = (
  amounts: FormValues,
): ReinstatementExpense[] => {
  return typedObjectKeys(amounts)
    .filter((amountKey) => !!amounts[amountKey])
    .map((sourceKey) => ({
      purpose: formValuesExpensesMap[sourceKey],
      amount: amounts[sourceKey] as number,
    }));
};

export const mapReinstatementExpensesToFormValues = (
  values: ReinstatementExpense[],
): FormValues => {
  return values.reduce<FormValues>(
    (acc, cur) => {
      if (cur.amount === 0) {
        return acc;
      }
      return { ...acc, [expensesToFormValuesMap[cur.purpose]]: cur.amount };
    },
    {
      asbestosRemovalAmount: undefined,
      deimpermeabilizationAmount: undefined,
      demolitionAmount: undefined,
      otherReinstatementExpenseAmount: undefined,
      remediationAmount: undefined,
      sustainableSoilsReinstatementAmount: undefined,
      wasteCollectionAmount: undefined,
    },
  );
};
