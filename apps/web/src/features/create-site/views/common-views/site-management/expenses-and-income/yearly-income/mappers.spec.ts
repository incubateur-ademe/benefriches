import type { FormValues } from "./SiteYearlyIncomeForm";
import { mapFormDataToIncomes } from "./mappers";

describe("Site yearly incomes mappers", () => {
  it("returns empty array when no income", () => {
    expect(
      mapFormDataToIncomes({
        subsidies: undefined,
        "product-sales": 0,
        other: undefined,
      }),
    ).toEqual([
      { source: "subsidies", amount: 0 },
      { source: "product-sales", amount: 0 },
      { source: "other", amount: 0 },
    ]);
  });

  it("returns array with subsidies, product-sales and other incomes", () => {
    const formData: FormValues = {
      subsidies: 30000,
      "product-sales": 40000,
      other: 550,
    };
    expect(mapFormDataToIncomes(formData)).toEqual([
      { source: "subsidies", amount: 30000 },
      { source: "product-sales", amount: 40000 },
      { source: "other", amount: 550 },
    ]);
  });
});
