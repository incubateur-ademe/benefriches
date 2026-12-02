import { computePhotovoltaicPowerStationInstallationExpensesFromElectricalPower } from "shared";

import { ReadStateHelper } from "../../../helpers/readState";
import type { AnswerStepHandler } from "../../stepHandler.type";

export const InstallationExpensesHandler: AnswerStepHandler<"RENEWABLE_ENERGY_EXPENSES_PHOTOVOLTAIC_PANELS_INSTALLATION"> =
  {
    stepId: "RENEWABLE_ENERGY_EXPENSES_PHOTOVOLTAIC_PANELS_INSTALLATION",

    getPreviousStepId(params) {
      const involvesReinstatement = ReadStateHelper.getStepAnswers(
        params.answers,
        "RENEWABLE_ENERGY_INVOLVES_REINSTATEMENT",
      )?.involvesReinstatement;
      if (involvesReinstatement === true) {
        return "RENEWABLE_ENERGY_EXPENSES_REINSTATEMENT";
      }
      const willSiteBePurchased = ReadStateHelper.getStepAnswers(
        params.answers,
        "RENEWABLE_ENERGY_STAKEHOLDERS_SITE_PURCHASE",
      )?.willSiteBePurchased;

      return willSiteBePurchased
        ? "RENEWABLE_ENERGY_EXPENSES_SITE_PURCHASE_AMOUNTS"
        : "RENEWABLE_ENERGY_EXPENSES_INTRODUCTION";
    },

    getNextStepId() {
      return "RENEWABLE_ENERGY_EXPENSES_PROJECTED_YEARLY_EXPENSES";
    },

    getDefaultAnswers({ answers }) {
      const electricalPowerKWc = ReadStateHelper.getStepAnswers(
        answers,
        "RENEWABLE_ENERGY_PHOTOVOLTAIC_POWER",
      )?.photovoltaicInstallationElectricalPowerKWc;

      if (!electricalPowerKWc) {
        return undefined;
      }
      const { technicalStudy, other, works } =
        computePhotovoltaicPowerStationInstallationExpensesFromElectricalPower(electricalPowerKWc);

      return {
        photovoltaicPanelsInstallationExpenses: [
          { purpose: "installation_works", amount: works },
          { purpose: "technical_studies", amount: technicalStudy },
          { purpose: "other", amount: other },
        ],
      };
    },
  };
