import {
  computeEstimatedPropertyTaxesAmount,
  computeIllegalDumpingDefaultCost,
  computeMaintenanceDefaultCost,
  computeSecurityDefaultCost,
} from "shared";

import { StoreBuilder } from "../../../__tests__/creation-steps/testUtils";
import { selectSiteYearlyExpensesViewData } from "../siteManagement.selectors";

describe("expenses ViewData selectors", () => {
  describe("selectSiteYearlyExpensesViewData estimated amounts", () => {
    it("estimates illegal dumping, security, maintenance and property taxes for a friche with buildings", () => {
      const surfaceArea = 10000;
      const buildingsSurface = 2000;
      const population = 15000;

      const state = new StoreBuilder()
        .withCreationData({
          nature: "FRICHE",
          surfaceArea,
          soilsDistribution: { BUILDINGS: buildingsSurface, IMPERMEABLE_SOILS: 8000 },
        })
        .withCityPopulation(population)
        .build()
        .getState();

      const { suggestions } = selectSiteYearlyExpensesViewData(state);

      expect(suggestions.values).toEqual({
        illegalDumpingCost: {
          amount: computeIllegalDumpingDefaultCost(population),
          bearer: "owner",
        },
        security: { amount: computeSecurityDefaultCost(surfaceArea), bearer: "owner" },
        maintenance: { amount: computeMaintenanceDefaultCost(buildingsSurface), bearer: "owner" },
        propertyTaxes: {
          amount: computeEstimatedPropertyTaxesAmount(buildingsSurface),
          bearer: "owner",
        },
        otherManagementCosts: { amount: 0, bearer: "owner" },
        otherSecuringCosts: { amount: 0, bearer: "owner" },
      });
    });

    it("omits maintenance and property taxes for a friche without buildings", () => {
      const surfaceArea = 10000;
      const population = 15000;

      const state = new StoreBuilder()
        .withCreationData({ nature: "FRICHE", surfaceArea, soilsDistribution: {} })
        .withCityPopulation(population)
        .build()
        .getState();

      const { suggestions } = selectSiteYearlyExpensesViewData(state);

      expect(suggestions.values).toEqual({
        illegalDumpingCost: {
          amount: computeIllegalDumpingDefaultCost(population),
          bearer: "owner",
        },
        security: { amount: computeSecurityDefaultCost(surfaceArea), bearer: "owner" },
        maintenance: { amount: 0, bearer: "owner" },
        propertyTaxes: { amount: 0, bearer: "owner" },
        otherManagementCosts: { amount: 0, bearer: "owner" },
        otherSecuringCosts: { amount: 0, bearer: "owner" },
      });
    });

    it("omits security cost for a friche in a rural city", () => {
      const surfaceArea = 10000;
      const population = 15000;

      const state = new StoreBuilder()
        .withCreationData({ nature: "FRICHE", surfaceArea, soilsDistribution: {} })
        .withCityPopulation(population)
        .withCityIsRural(true)
        .build()
        .getState();

      const { suggestions } = selectSiteYearlyExpensesViewData(state);

      expect(suggestions.values).toEqual({
        illegalDumpingCost: {
          amount: computeIllegalDumpingDefaultCost(population),
          bearer: "owner",
        },
        security: { amount: 0, bearer: "owner" },
        maintenance: { amount: 0, bearer: "owner" },
        propertyTaxes: { amount: 0, bearer: "owner" },
        otherManagementCosts: { amount: 0, bearer: "owner" },
        otherSecuringCosts: { amount: 0, bearer: "owner" },
      });
    });
  });

  describe("selectSiteYearlyExpensesViewData", () => {
    it("returns view data with expenses in store for friche", () => {
      const state = new StoreBuilder()
        .withCreationData({
          nature: "FRICHE",
          surfaceArea: 10000,
          soilsDistribution: {
            BUILDINGS: 2000,
            IMPERMEABLE_SOILS: 8000,
          },
          tenant: {
            name: "Locataire",
            structureType: "company",
          },
          yearlyExpenses: [
            { purpose: "maintenance", amount: 5000, bearer: "tenant" },
            { purpose: "security", amount: 3000, bearer: "owner" },
          ],
        })
        .build()
        .getState();

      const viewData = selectSiteYearlyExpensesViewData(state);

      expect(viewData.siteNature).toBe("FRICHE");
      expect(viewData.hasTenant).toBe(true);
      expect(viewData.currentValues).toEqual({
        illegalDumpingCost: {
          amount: 0,
          bearer: undefined,
        },
        maintenance: {
          amount: 5000,
          bearer: "tenant",
        },
        otherManagementCosts: {
          amount: 0,
          bearer: undefined,
        },
        otherSecuringCosts: {
          amount: 0,
          bearer: undefined,
        },
        propertyTaxes: {
          amount: 0,
          bearer: "owner",
        },
        rent: {
          amount: 0,
          bearer: "tenant",
        },
        security: {
          amount: 3000,
          bearer: "owner",
        },
      });
      expect(viewData.managementExpensesConfig.length).toBeGreaterThan(0);
      expect(viewData.securityExpensesConfig.length).toBeGreaterThan(0);
    });

    it("returns view data with empty security config for non-friche sites", () => {
      const state = new StoreBuilder()
        .withCreationData({
          nature: "AGRICULTURAL_OPERATION",
          agriculturalOperationActivity: "CEREALS_AND_OILSEEDS_CULTIVATION",
          surfaceArea: 50000,
          isSiteOperated: true,
          yearlyExpenses: [],
        })
        .build()
        .getState();

      const viewData = selectSiteYearlyExpensesViewData(state);

      expect(viewData.siteNature).toBe("AGRICULTURAL_OPERATION");
      expect(viewData.securityExpensesConfig).toEqual([]);
      expect(viewData.currentValues).toEqual({
        otherOperationsCosts: {
          amount: 0,
          bearer: "owner",
        },
        taxes: {
          amount: 0,
          bearer: "owner",
        },
      });
    });
  });
});
