import { StoreBuilder } from "../../../__tests__/creation-steps/testUtils";
import { selectYearlyIncomeFormViewData } from "../siteManagement.selectors";

describe("incomes ViewData selectors", () => {
  describe("selectYearlyIncomeFormViewData", () => {
    it("returns incomes in store and estimated income amounts for agricultural operation", () => {
      const state = new StoreBuilder()
        .withCreationData({
          nature: "AGRICULTURAL_OPERATION",
          agriculturalOperationActivity: "CEREALS_AND_OILSEEDS_CULTIVATION",
          surfaceArea: 50000,
          isSiteOperated: true,
          yearlyIncomes: [
            { source: "operations", amount: 10000 },
            { source: "other", amount: 2000 },
          ],
        })
        .build()
        .getState();

      const viewData = selectYearlyIncomeFormViewData(state);

      expect(viewData.currentValues).toEqual({
        operations: 10000,
        other: 2000,
      });
      expect(viewData.suggestedValues["product-sales"]).toBeDefined();
      expect(viewData.suggestedValues.other).toBeDefined();
      expect(viewData.suggestedValues.subsidies).toBeDefined();
    });

    it("returns empty estimated income amounts for non-agricultural sites", () => {
      const state = new StoreBuilder()
        .withCreationData({
          nature: "FRICHE",
          surfaceArea: 50000,
          yearlyIncomes: [],
        })
        .build()
        .getState();

      const viewData = selectYearlyIncomeFormViewData(state);

      expect(viewData).toEqual({
        currentValues: {},
        suggestedValues: {},
      });
    });
  });
});
