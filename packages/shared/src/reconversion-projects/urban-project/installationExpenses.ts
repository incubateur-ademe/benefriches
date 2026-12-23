import { REFERENCE_DATA } from "@benefriches/reference-data";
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

export const URBAN_PROJECT_EURO_PER_SQUARE_METERS_FOR_TECHNICAL_STUDIES =
  REFERENCE_DATA.COUT_DINSTALLATION_PROJET_URBAIN_ETUDES_EUR_PAR_M2.value;
export const URBAN_PROJECT_EURO_PER_SQUARE_METERS_FOR_DEVELOPMENT_WORKS =
  REFERENCE_DATA.COUT_DINSTALLATION_PROJET_URBAIN_DEVELOPPEMENT_EUR_PAR_M2.value;

export const computeDefaultInstallationExpensesFromSiteSurfaceArea = (
  surfaceArea: number,
): ComputedInstallationExpenses => {
  const technicalStudies = roundEstimatedValue(
    surfaceArea * URBAN_PROJECT_EURO_PER_SQUARE_METERS_FOR_TECHNICAL_STUDIES,
  );
  const developmentWorks = roundEstimatedValue(
    surfaceArea * URBAN_PROJECT_EURO_PER_SQUARE_METERS_FOR_DEVELOPMENT_WORKS,
  );
  const other = roundEstimatedValue((technicalStudies + developmentWorks) * 0.09);
  return { technicalStudies, developmentWorks, other };
};
