import { mapFormValuesToReinstatementExpenses } from "@/features/create-project/views/project-form/common/expenses/reinstatement/mappers";

import { mapFormValuesToExpenses } from "./mappers";

describe("Urban project installation costs form mappers", () => {
  describe("mapFormValuesToExpenses", () => {
    it("should return an empty when form values are empty", () => {
      const result = mapFormValuesToReinstatementExpenses({
        asbestosRemovalAmount: undefined,
        deimpermeabilizationAmount: undefined,
        demolitionAmount: undefined,
        otherReinstatementExpenseAmount: undefined,
        remediationAmount: undefined,
        sustainableSoilsReinstatementAmount: undefined,
        wasteCollectionAmount: undefined,
      });
      expect(result).toEqual([]);
    });
    it("should filter out undefined and zero values", () => {
      const result = mapFormValuesToExpenses({
        technicalStudyAmount: 0,
        worksAmount: undefined,
        otherAmount: 50,
      });
      expect(result).toEqual([{ purpose: "other", amount: 50 }]);
    });
  });
});
