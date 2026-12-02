import {
  getCurrentStep,
  StoreBuilder,
} from "@/features/create-project/core/renewable-energy/__tests__/_testStoreHelpers";
import {
  nextStepRequested,
  previousStepRequested,
  stepCompletionRequested,
} from "@/features/create-project/core/renewable-energy/renewableEnergy.actions";

import { selectPVYearlyProjectedRevenueViewData } from "../../../renewableEnergyProject.selectors";

describe("Renewable energy creation - Steps - revenue yearly projected", () => {
  it("should complete step and navigate to financial assistance", () => {
    const store = new StoreBuilder().build();
    store.dispatch(
      stepCompletionRequested({
        stepId: "RENEWABLE_ENERGY_REVENUE_PROJECTED_YEARLY_REVENUE",
        answers: { yearlyProjectedRevenues: [{ source: "operations", amount: 13000 }] },
      }),
    );
    expect(
      store.getState().projectCreation.renewableEnergyProject.steps[
        "RENEWABLE_ENERGY_REVENUE_PROJECTED_YEARLY_REVENUE"
      ],
    ).toEqual({
      completed: true,
      payload: { yearlyProjectedRevenues: [{ source: "operations", amount: 13000 }] },
    });
    expect(getCurrentStep(store)).toBe("RENEWABLE_ENERGY_REVENUE_FINANCIAL_ASSISTANCE");
  });

  it("should navigate back to revenue introduction", () => {
    const store = new StoreBuilder()
      .withStepsSequence([
        "RENEWABLE_ENERGY_REVENUE_INTRODUCTION",
        "RENEWABLE_ENERGY_REVENUE_PROJECTED_YEARLY_REVENUE",
      ])
      .build();
    store.dispatch(previousStepRequested());
    expect(getCurrentStep(store)).toBe("RENEWABLE_ENERGY_REVENUE_INTRODUCTION");
  });

  it("computes the default recurring operations revenue from expected annual production when no revenue was manually entered", () => {
    const store = new StoreBuilder()
      .withStepsSequence(["RENEWABLE_ENERGY_REVENUE_INTRODUCTION"])
      .withSteps({
        RENEWABLE_ENERGY_PHOTOVOLTAIC_EXPECTED_ANNUAL_PRODUCTION: {
          completed: true,
          payload: { photovoltaicExpectedAnnualProduction: 12000 },
        },
      })
      .build();

    store.dispatch(nextStepRequested());

    const viewData = selectPVYearlyProjectedRevenueViewData(store.getState());

    expect(viewData.suggestedValues).toEqual({
      operations: 900000,
      other: 0,
    });
    expect(viewData.currentValues).toEqual(undefined);
  });
});
