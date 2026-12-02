import { computeDefaultPhotovoltaicYearlyRecurringRevenueAmount } from "shared";

import { ReadStateHelper } from "../../../helpers/readState";
import type { AnswerStepHandler } from "../../stepHandler.type";

export const YearlyProjectedRevenueHandler: AnswerStepHandler<"RENEWABLE_ENERGY_REVENUE_PROJECTED_YEARLY_REVENUE"> =
  {
    stepId: "RENEWABLE_ENERGY_REVENUE_PROJECTED_YEARLY_REVENUE",

    getNextStepId() {
      return "RENEWABLE_ENERGY_REVENUE_FINANCIAL_ASSISTANCE";
    },

    getDefaultAnswers({ answers }) {
      const photovoltaicExpectedAnnualProduction = ReadStateHelper.getStepAnswers(
        answers,
        "RENEWABLE_ENERGY_PHOTOVOLTAIC_EXPECTED_ANNUAL_PRODUCTION",
      )?.photovoltaicExpectedAnnualProduction;

      if (!photovoltaicExpectedAnnualProduction) {
        return undefined;
      }

      return {
        yearlyProjectedRevenues: [
          {
            source: "operations",
            amount: computeDefaultPhotovoltaicYearlyRecurringRevenueAmount(
              photovoltaicExpectedAnnualProduction ?? 0,
            ),
          },
          {
            source: "other",
            amount: 0,
          },
        ],
      };
    },
  };
