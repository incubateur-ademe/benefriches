import {
  getCurrentStep,
  StoreBuilder,
} from "@/features/create-project/core/renewable-energy/__tests__/_testStoreHelpers";
import {
  nextStepRequested,
  previousStepRequested,
  stepCompletionRequested,
} from "@/features/create-project/core/renewable-energy/renewableEnergy.actions";

import { selectPhotovoltaicPowerStationYearlyExpensesInitialValues } from "../../../renewableEnergyProject.selectors";

describe("Renewable energy creation - Steps - expenses yearly projected", () => {
  it("should complete step and navigate to revenue introduction", () => {
    const store = new StoreBuilder().build();
    store.dispatch(
      stepCompletionRequested({
        stepId: "RENEWABLE_ENERGY_EXPENSES_PROJECTED_YEARLY_EXPENSES",
        answers: { yearlyProjectedExpenses: [{ purpose: "rent", amount: 12000 }] },
      }),
    );
    expect(
      store.getState().projectCreation.renewableEnergyProject.steps[
        "RENEWABLE_ENERGY_EXPENSES_PROJECTED_YEARLY_EXPENSES"
      ],
    ).toEqual({
      completed: true,
      payload: { yearlyProjectedExpenses: [{ purpose: "rent", amount: 12000 }] },
    });
    expect(getCurrentStep(store)).toBe("RENEWABLE_ENERGY_REVENUE_INTRODUCTION");
  });

  it("should navigate back to photovoltaic panels installation", () => {
    const store = new StoreBuilder()
      .withStepsSequence([
        "RENEWABLE_ENERGY_EXPENSES_PHOTOVOLTAIC_PANELS_INSTALLATION",
        "RENEWABLE_ENERGY_EXPENSES_PROJECTED_YEARLY_EXPENSES",
      ])
      .build();
    store.dispatch(previousStepRequested());
    expect(getCurrentStep(store)).toBe(
      "RENEWABLE_ENERGY_EXPENSES_PHOTOVOLTAIC_PANELS_INSTALLATION",
    );
  });

  it("computes the default recurring operations revenue from expected annual production when no revenue was manually entered", () => {
    const store = new StoreBuilder()
      .withStepsSequence(["RENEWABLE_ENERGY_EXPENSES_PHOTOVOLTAIC_PANELS_INSTALLATION"])
      .withSteps({
        RENEWABLE_ENERGY_PHOTOVOLTAIC_POWER: {
          completed: true,
          payload: { photovoltaicInstallationElectricalPowerKWc: 120 },
        },
      })
      .build();

    store.dispatch(nextStepRequested());

    const viewData = selectPhotovoltaicPowerStationYearlyExpensesInitialValues(store.getState());

    expect(viewData.suggestedValues).toEqual({
      maintenance: 2000,
      rent: 800,
      taxes: 400,
      other: 0,
    });
    expect(viewData.currentValues).toEqual(undefined);
  });
});
