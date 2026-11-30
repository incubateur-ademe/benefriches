import { willHaveBuildings } from "@/features/create-project/core/urban-project/helpers/readers/buildingsReaders";
import { willInvolveReinstatementOnFriche } from "@/features/create-project/core/urban-project/helpers/readers/soilsReaders";

import type { AnswerStepHandler } from "../../stepHandler.type";

export const StakeholdersProjectDeveloperHandler = {
  stepId: "URBAN_PROJECT_STAKEHOLDERS_PROJECT_DEVELOPER",

  getPreviousStepId() {
    return "URBAN_PROJECT_STAKEHOLDERS_INTRODUCTION";
  },

  getNextStepId({ answers, context }) {
    if (willHaveBuildings(answers)) {
      return "URBAN_PROJECT_STAKEHOLDERS_BUILDINGS_DEVELOPER";
    }

    if (willInvolveReinstatementOnFriche(answers, context.siteData?.nature)) {
      return "URBAN_PROJECT_STAKEHOLDERS_REINSTATEMENT_CONTRACT_OWNER";
    }

    return "URBAN_PROJECT_SITE_RESALE_INTRODUCTION";
  },
} satisfies AnswerStepHandler<"URBAN_PROJECT_STAKEHOLDERS_PROJECT_DEVELOPER">;
