import { computePhotovoltaicPowerStationYearlyExpensesFromElectricalPower } from "shared";

import { ReadStateHelper } from "../../../helpers/readState";
import type { AnswerStepHandler } from "../../stepHandler.type";

export const YearlyProjectedExpensesHandler: AnswerStepHandler<"RENEWABLE_ENERGY_EXPENSES_PROJECTED_YEARLY_EXPENSES"> =
  {
    stepId: "RENEWABLE_ENERGY_EXPENSES_PROJECTED_YEARLY_EXPENSES",

    getNextStepId() {
      return "RENEWABLE_ENERGY_REVENUE_INTRODUCTION";
    },

    getDefaultAnswers({ answers }) {
      const electricalPowerKWc = ReadStateHelper.getStepAnswers(
        answers,
        "RENEWABLE_ENERGY_PHOTOVOLTAIC_POWER",
      )?.photovoltaicInstallationElectricalPowerKWc;

      if (!electricalPowerKWc) {
        return undefined;
      }

      const { rent, other, taxes, maintenance } =
        computePhotovoltaicPowerStationYearlyExpensesFromElectricalPower(electricalPowerKWc);

      return {
        yearlyProjectedExpenses: [
          {
            purpose: "rent",
            amount: rent,
          },
          {
            purpose: "maintenance",
            amount: maintenance,
          },
          {
            purpose: "taxes",
            amount: taxes,
          },
          {
            purpose: "other",
            amount: other,
          },
        ],
      };
    },
  };
