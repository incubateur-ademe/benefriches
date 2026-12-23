import { REFERENCE_DATA } from "@benefriches/reference-data";
import z from "zod";

import { computeEstimatedPropertyTaxesAmount } from "../financial/propertyTaxes";
import { roundEstimatedValue } from "../services";

const siteManagementYearlyExpensePurpose = z.enum([
  "rent",
  "propertyTaxes",
  "operationsTaxes",
  // utilisé pour les exploitations agricoles, car on n'a
  // qu'une valeur estimée pour la totalité des taxes et impôts
  // et pas de calculs séparés pour la taxe foncière et les charges
  // fiscales d'exploitation
  "taxes",
  "maintenance",
  "otherOperationsCosts",
  "otherManagementCosts",
]);

export type SiteManagementYearlyExpensePurpose = z.infer<typeof siteManagementYearlyExpensePurpose>;

const siteSecurityYearlyExpensePurpose = z.enum([
  "security",
  "illegalDumpingCost",
  "accidentsCost",
  "otherSecuringCosts",
]);

export type SiteSecurityYearlyExpensePurpose = z.infer<typeof siteSecurityYearlyExpensePurpose>;
export type SiteYearlyExpensePurpose =
  SiteManagementYearlyExpensePurpose | SiteSecurityYearlyExpensePurpose;

export const siteYearlyExpenseSchema = z.object({
  purpose: z.union([siteManagementYearlyExpensePurpose, siteSecurityYearlyExpensePurpose]),
  amount: z.number().nonnegative(),
  bearer: z.enum(["owner", "tenant"]),
});

export type SiteYearlyExpense = z.infer<typeof siteYearlyExpenseSchema>;

export const SECURITY_COST_BY_HECTARE_PER_YEAR =
  REFERENCE_DATA.COUT_DE_SECURISATION_EUR_PAR_HA_PAR_AN.value;
export const MAINTENANCE_COST_BY_BUILDING_SQUARE_METER_PER_YEAR =
  REFERENCE_DATA.COUT_DENTRETIEN_DES_BATIMENTS_EUR_PAR_M2_PAR_AN.value;
export const ILLEGAL_DUMPING_COST_PER_TON =
  REFERENCE_DATA.COUT_DEBARRAS_SAUVAGE_EUR_PAR_TONNE.value;
export const ILLEGAL_DUMPING_TON_PER_INHABITANT_PER_YEAR =
  REFERENCE_DATA.DEBARRAS_SAUVAGE_PAR_HABITANT_PAR_AN_TONNE.value;
export const ILLEGAL_DUMPING_ESTIMATED_RATIO =
  REFERENCE_DATA.DEBARRAS_SAUVAGE_RATIO_ESTIME_POURCENTAGE.value / 100;

export const computeIllegalDumpingDefaultCost = (population: number) => {
  return roundEstimatedValue(
    ILLEGAL_DUMPING_TON_PER_INHABITANT_PER_YEAR *
      population *
      ILLEGAL_DUMPING_ESTIMATED_RATIO *
      ILLEGAL_DUMPING_COST_PER_TON,
  );
};

export const computeMaintenanceDefaultCost = (buildingsSurface: number) => {
  return roundEstimatedValue(MAINTENANCE_COST_BY_BUILDING_SQUARE_METER_PER_YEAR * buildingsSurface);
};

export const computeSecurityDefaultCost = (surfaceArea: number) => {
  return roundEstimatedValue(SECURITY_COST_BY_HECTARE_PER_YEAR * (surfaceArea / 10000));
};

export const computeFricheDefaultYearlyExpenses = (input: {
  surfaceArea: number;
  cityPopulation: number;
  buildingsSurface?: number;
  isCityInRuralZone: boolean;
}): SiteYearlyExpense[] => {
  const { surfaceArea, cityPopulation, buildingsSurface, isCityInRuralZone } = input;

  const expenses: SiteYearlyExpense[] = [
    {
      amount: computeIllegalDumpingDefaultCost(cityPopulation),
      purpose: "illegalDumpingCost",
      bearer: "owner",
    },
  ];

  if (!isCityInRuralZone) {
    expenses.push({
      amount: computeSecurityDefaultCost(surfaceArea),
      purpose: "security",
      bearer: "owner",
    });
  }

  if (buildingsSurface) {
    expenses.push(
      {
        amount: computeMaintenanceDefaultCost(buildingsSurface),
        purpose: "maintenance",
        bearer: "owner",
      },
      {
        amount: computeEstimatedPropertyTaxesAmount(buildingsSurface),
        purpose: "propertyTaxes",
        bearer: "owner",
      },
    );
  }

  return expenses;
};
