import z from "zod";

import type { TExpense } from "../../financial";
import { roundEstimatedValue } from "../../services/round-numbers/roundEstimatedValue";

export const urbanProjectDevelopmentExpensePurposeSchema = z.enum([
  "technical_studies",
  "development_works",
  "other",
]);

export type UrbanProjectDevelopmentExpense = TExpense<
  z.infer<typeof urbanProjectDevelopmentExpensePurposeSchema>
>;

export type ComputedInstallationExpenses = {
  technicalStudies: number;
  developmentWorks: number;
  other: number;
};

export const URBAN_PROJECT_EURO_PER_SQUARE_METERS_FOR_TECHNICAL_STUDIES = 6;
export const URBAN_PROJECT_EURO_PER_SQUARE_METERS_FOR_DEVELOPMENT_WORKS = 54;

export const computeDefaultInstallationExpensesFromSiteSurfaceArea = (
  surfaceArea: number,
): ComputedInstallationExpenses => {
  const technicalStudies = roundEstimatedValue(surfaceArea * 6);
  const developmentWorks = roundEstimatedValue(surfaceArea * 54);
  const other = roundEstimatedValue((technicalStudies + developmentWorks) * 0.09);
  return { technicalStudies, developmentWorks, other };
};
