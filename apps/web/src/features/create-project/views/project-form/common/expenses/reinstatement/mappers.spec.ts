import { mapFormValuesToReinstatementExpenses } from "./mappers";

describe("Reinstatement expenses form mappers", () => {
  describe("convertFormValuesToExpenses", () => {
    it("should return an empty array when form values are empty", () => {
      const result = mapFormValuesToReinstatementExpenses({
        wasteCollectionAmount: undefined,
        asbestosRemovalAmount: undefined,
        demolitionAmount: undefined,
        remediationAmount: undefined,
        deimpermeabilizationAmount: undefined,
        sustainableSoilsReinstatementAmount: undefined,
        otherReinstatementExpenseAmount: undefined,
      });
      expect(result).toEqual([]);
    });
    it("should filter out undefined and zero values", () => {
      const result = mapFormValuesToReinstatementExpenses({
        asbestosRemovalAmount: 0,
        deimpermeabilizationAmount: undefined,
        demolitionAmount: 50,
        wasteCollectionAmount: 100,
        sustainableSoilsReinstatementAmount: undefined,
        otherReinstatementExpenseAmount: undefined,
        remediationAmount: undefined,
      });
      expect(result).toEqual([
        { purpose: "demolition", amount: 50 },
        { purpose: "waste_collection", amount: 100 },
      ]);
    });
  });
});
