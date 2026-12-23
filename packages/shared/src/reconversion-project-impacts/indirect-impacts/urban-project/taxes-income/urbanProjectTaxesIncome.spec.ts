import { REFERENCE_DATA } from "@benefriches/reference-data";
import assert from "node:assert/strict";
import { describe, it, beforeEach, mock } from "node:test";

import type { SumOnEvolutionPeriodService } from "../../../../sum-on-evolution-period/SumOnEvolutionPeriodService";
import { getNewUsagesTaxesIncomeImpact } from "./urbanProjectTaxesIncomes";

describe("getNewUsagesTaxesIncomeImpact", () => {
  let getWeightedYearlyValuesSpy: ReturnType<typeof mock.fn>;
  let mockService: SumOnEvolutionPeriodService;

  beforeEach(() => {
    getWeightedYearlyValuesSpy = mock.fn((value: number) => [value, value, value]);
    mockService = {
      getWeightedYearlyValues: getWeightedYearlyValuesSpy,
    } as unknown as SumOnEvolutionPeriodService;
  });

  it("returns empty array if no RESIDENTIAL or operationsFullTimeJobs provided", () => {
    const result = getNewUsagesTaxesIncomeImpact({
      buildingsFloorAreaDistribution: { RECREATIONAL_FACILITY: 500 },
      sumOnEvolutionPeriodService: mockService,
    });
    assert.strictEqual(result.length, 0);
  });

  it("returns projectNewHousesTaxesIncome > 0 if no RESIDENTIAL > 0", () => {
    const result = getNewUsagesTaxesIncomeImpact({
      buildingsFloorAreaDistribution: { RESIDENTIAL: 2_000 },
      sumOnEvolutionPeriodService: mockService,
    });

    const housesImpact = result.find((r) => r.name === "projectNewHousesTaxesIncome");
    assert.ok(housesImpact !== undefined);
    assert.ok(housesImpact.total > 0);
  });

  it("excludes projectNewHousesTaxesIncome if RESIDENTIAL === 0", () => {
    const result = getNewUsagesTaxesIncomeImpact({
      buildingsFloorAreaDistribution: { RESIDENTIAL: 0 },
      sumOnEvolutionPeriodService: mockService,
    });
    assert.strictEqual(
      result.find((r) => r.name === "projectNewHousesTaxesIncome"),
      undefined,
    );
  });

  it("returns projectNewCompanyTaxationIncome if operationsFullTimeJobs with private company is provided", () => {
    const result = getNewUsagesTaxesIncomeImpact({
      buildingsFloorAreaDistribution: { OFFICES: 1_000 },
      operationsFullTimeJobs: { total: 25, fullTimeJobsByUsage: { OFFICES: 25 } },
      sumOnEvolutionPeriodService: mockService,
    });

    const officeImpact = result.find((r) => r.name === "projectNewCompanyTaxationIncome");
    assert.ok(officeImpact !== undefined);
    assert.ok(officeImpact.total > 0);
  });

  it("computes right taxes for provided operations full time jobs", () => {
    getNewUsagesTaxesIncomeImpact({
      buildingsFloorAreaDistribution: { OFFICES: 1500 },
      operationsFullTimeJobs: { total: 1, fullTimeJobsByUsage: { OFFICES: 1 } },
      sumOnEvolutionPeriodService: mockService,
    });

    const firstArg = getWeightedYearlyValuesSpy.mock.calls[0]?.arguments[0] as number;
    const secondArg = getWeightedYearlyValuesSpy.mock.calls[0]?.arguments[1];
    assert.ok(
      Math.abs(firstArg - REFERENCE_DATA.FISCALITE_LOCALE_PAR_SALARIE_DU_SECTEUR_PRIVE_EUR.value) <
        0.5,
    );
    assert.deepStrictEqual(secondArg, ["gdp_evolution", "discount"]);
  });

  it("computes right taxes for provided operations full time jobs", () => {
    const result = getNewUsagesTaxesIncomeImpact({
      buildingsFloorAreaDistribution: { OFFICES: 15 },
      operationsFullTimeJobs: { total: 25, fullTimeJobsByUsage: { OFFICES: 25 } },
      sumOnEvolutionPeriodService: mockService,
    });

    const companyTaxationIncome = result.find((r) => r.name === "projectNewCompanyTaxationIncome");
    assert.deepStrictEqual(companyTaxationIncome?.detailsByYear[0], 1785 * 25);
  });

  it("does not compute projectNewCompanyTaxationIncome if operations full time jobs are not for private sector", () => {
    const result = getNewUsagesTaxesIncomeImpact({
      buildingsFloorAreaDistribution: { OFFICES: 15 },
      operationsFullTimeJobs: {
        total: 25,
        fullTimeJobsByUsage: { HOSPITAL: 23000, SECONDARY_SCHOOL: 20000 },
      },
      sumOnEvolutionPeriodService: mockService,
    });

    assert.strictEqual(
      result.find((r) => r.name === "projectNewCompanyTaxationIncome"),
      undefined,
    );
  });

  it("returns two entries if RESIDENTIAL > 0 and operations full time jobs provided", () => {
    const result = getNewUsagesTaxesIncomeImpact({
      buildingsFloorAreaDistribution: { RESIDENTIAL: 1_000, OFFICES: 500 },
      operationsFullTimeJobs: { total: 25, fullTimeJobsByUsage: { OFFICES: 25 } },
      sumOnEvolutionPeriodService: mockService,
    });
    assert.strictEqual(result.length, 2);
  });

  it("computes coherent values for cumulativeByYear", () => {
    const result = getNewUsagesTaxesIncomeImpact({
      buildingsFloorAreaDistribution: { RESIDENTIAL: 1_000 },
      sumOnEvolutionPeriodService: mockService,
    });
    const [item] = result;
    assert.ok(item !== undefined);
    assert.ok((item.cumulativeByYear[0] ?? 0) < (item.cumulativeByYear[1] ?? 0));
    assert.ok((item.cumulativeByYear[1] ?? 0) < (item.cumulativeByYear[2] ?? 0));
  });
});
