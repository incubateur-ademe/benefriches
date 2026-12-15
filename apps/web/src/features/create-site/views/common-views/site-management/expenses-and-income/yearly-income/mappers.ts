import type { SiteYearlyIncome } from "shared";
import { typedObjectEntries } from "shared";

import { FIELDS, type FormValues } from "./SiteYearlyIncomeForm";

const ORDER = FIELDS.map(({ name }) => name);

export const mapFormDataToIncomes = (formData: FormValues): SiteYearlyIncome[] => {
  return typedObjectEntries(formData)
    .map(([source, amount]) => ({
      source,
      amount: amount ?? 0,
    }))
    .toSorted((a, b) => ORDER.indexOf(a.source) - ORDER.indexOf(b.source));
};
