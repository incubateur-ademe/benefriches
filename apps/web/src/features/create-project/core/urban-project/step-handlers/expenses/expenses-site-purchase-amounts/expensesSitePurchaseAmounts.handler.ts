import { computePropertyTransferDutiesFromSellingPrice, roundEstimatedValue } from "shared";

import { willInvolveReinstatementOnFriche } from "@/features/create-project/core/urban-project/helpers/readers/soilsReaders";

import type { AnswerStepHandler } from "../../stepHandler.type";

export const ExpensesSitePurchaseAmountsHandler = {
  stepId: "URBAN_PROJECT_EXPENSES_SITE_PURCHASE_AMOUNTS",

  getPreviousStepId() {
    return "URBAN_PROJECT_EXPENSES_INTRODUCTION";
  },

  getNextStepId({ answers, context }) {
    if (willInvolveReinstatementOnFriche(answers, context.siteData?.nature)) {
      return "URBAN_PROJECT_EXPENSES_REINSTATEMENT";
    }
    return "URBAN_PROJECT_EXPENSES_INSTALLATION";
  },

  getDefaultAnswers({ context }) {
    const { siteCityReferenceData, siteData } = context;
    const { loadingState, landAndRealEstateValues } = siteCityReferenceData ?? {};
    const { landWithoutBuildingsMedianPricePerSquareMeters } = landAndRealEstateValues ?? {};
    const siteSurfaceArea = siteData?.surfaceArea;

    if (
      loadingState !== "success" ||
      !siteSurfaceArea ||
      !landWithoutBuildingsMedianPricePerSquareMeters
    ) {
      return undefined;
    }

    const sitePurchaseSellingPrice = roundEstimatedValue(
      landWithoutBuildingsMedianPricePerSquareMeters * siteSurfaceArea,
    );

    return {
      sitePurchaseSellingPrice,
      sitePurchasePropertyTransferDuties: roundEstimatedValue(
        computePropertyTransferDutiesFromSellingPrice(sitePurchaseSellingPrice),
      ),
    };
  },
} satisfies AnswerStepHandler<"URBAN_PROJECT_EXPENSES_SITE_PURCHASE_AMOUNTS">;
