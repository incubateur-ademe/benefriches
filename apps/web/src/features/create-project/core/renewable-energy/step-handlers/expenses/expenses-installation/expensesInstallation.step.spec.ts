import {
  getCurrentStep,
  StoreBuilder,
} from "@/features/create-project/core/renewable-energy/__tests__/_testStoreHelpers";
import {
  nextStepRequested,
  previousStepRequested,
  stepCompletionRequested,
} from "@/features/create-project/core/renewable-energy/renewableEnergy.actions";

import { selectPhotovoltaicPowerStationInstallationExpensesInitialValues } from "../../../renewableEnergyProject.selectors";

describe("Renewable energy creation - Steps - expenses photovoltaic panels installation", () => {
  it("should complete step and navigate to yearly projected expenses", () => {
    const store = new StoreBuilder().build();
    store.dispatch(
      stepCompletionRequested({
        stepId: "RENEWABLE_ENERGY_EXPENSES_PHOTOVOLTAIC_PANELS_INSTALLATION",
        answers: {
          photovoltaicPanelsInstallationExpenses: [
            { amount: 20000, purpose: "installation_works" },
          ],
        },
      }),
    );
    expect(
      store.getState().projectCreation.renewableEnergyProject.steps[
        "RENEWABLE_ENERGY_EXPENSES_PHOTOVOLTAIC_PANELS_INSTALLATION"
      ],
    ).toEqual({
      completed: true,
      payload: {
        photovoltaicPanelsInstallationExpenses: [{ amount: 20000, purpose: "installation_works" }],
      },
    });
    expect(getCurrentStep(store)).toBe("RENEWABLE_ENERGY_EXPENSES_PROJECTED_YEARLY_EXPENSES");
  });

  it("should navigate back to reinstatement when involvesReinstatement is true", () => {
    const store = new StoreBuilder()
      .withSteps({
        RENEWABLE_ENERGY_INVOLVES_REINSTATEMENT: {
          completed: true,
          payload: { involvesReinstatement: true },
        },
      })
      .withStepsSequence([
        "RENEWABLE_ENERGY_EXPENSES_REINSTATEMENT",
        "RENEWABLE_ENERGY_EXPENSES_PHOTOVOLTAIC_PANELS_INSTALLATION",
      ])
      .build();
    store.dispatch(previousStepRequested());
    expect(getCurrentStep(store)).toBe("RENEWABLE_ENERGY_EXPENSES_REINSTATEMENT");
  });

  it("should navigate back to expenses introduction when involvesReinstatement is false and not purchased", () => {
    const store = new StoreBuilder()
      .withSteps({
        RENEWABLE_ENERGY_INVOLVES_REINSTATEMENT: {
          completed: true,
          payload: { involvesReinstatement: false },
        },
      })
      .withStepsSequence([
        "RENEWABLE_ENERGY_EXPENSES_INTRODUCTION",
        "RENEWABLE_ENERGY_EXPENSES_PHOTOVOLTAIC_PANELS_INSTALLATION",
      ])
      .build();
    store.dispatch(previousStepRequested());
    expect(getCurrentStep(store)).toBe("RENEWABLE_ENERGY_EXPENSES_INTRODUCTION");
  });

  it("computes default amounts from electrical power", () => {
    const store = new StoreBuilder()
      .withSteps({
        RENEWABLE_ENERGY_PHOTOVOLTAIC_POWER: {
          completed: true,
          payload: { photovoltaicInstallationElectricalPowerKWc: 3000 },
        },
      })
      .withStepsSequence(["RENEWABLE_ENERGY_EXPENSES_INTRODUCTION"])
      .build();
    store.dispatch(nextStepRequested());

    const initialValues = selectPhotovoltaicPowerStationInstallationExpensesInitialValues(
      store.getState(),
    );

    expect(initialValues).toEqual({
      defaultValues: {
        worksAmount: 2490000,
        technicalStudyAmount: 120000,
        otherAmount: 255000,
      },
      installationExpenses: undefined,
    });
  });
});
