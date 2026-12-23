import { REFERENCE_DATA as rd } from "@benefriches/reference-data";

import { roundEstimatedValue } from "../../services";
import { convertSquareMetersToHectares } from "../../surface-area";
import type { SiteYearlyExpense } from "../yearlyExpenses";
import type { AgriculturalOperationActivity } from "./operationActivity";

export const EXPENSES_EURO_PER_HECTARE_PER_YEAR = {
  CATTLE_FARMING: {
    rent: rd.DEPENSES_EXPLOITATION_AGRICOLE_ELEVAGE_BOVIN_LOYER_EUR_PAR_HA_PAR_AN.value,
    taxes: rd.DEPENSES_EXPLOITATION_AGRICOLE_ELEVAGE_BOVIN_IMPOTS_ET_TAXES_EUR_PAR_HA_PAR_AN.value,
    otherOperationsCosts:
      rd.DEPENSES_EXPLOITATION_AGRICOLE_ELEVAGE_BOVIN_AUTRES_EUR_PAR_HA_PAR_AN.value,
  },
  CEREALS_AND_OILSEEDS_CULTIVATION: {
    rent: rd.DEPENSES_EXPLOITATION_AGRICOLE_CEREALES_ET_OLEAGINEUX_LOYER_EUR_PAR_HA_PAR_AN.value,
    taxes:
      rd.DEPENSES_EXPLOITATION_AGRICOLE_CEREALES_ET_OLEAGINEUX_TAXES_ET_IMPOTS_EUR_PAR_HA_PAR_AN
        .value,
    otherOperationsCosts:
      rd.DEPENSES_EXPLOITATION_AGRICOLE_CEREALES_ET_OLEAGINEUX_AUTRES_EUR_PAR_HA_PAR_AN.value,
  },
  LARGE_VEGETABLE_CULTIVATION: {
    rent: rd.DEPENSES_EXPLOITATION_AGRICOLE_GRANDES_CULTURES_LEGUMIERES_LOYER_EUR_PAR_HA_PAR_AN
      .value,
    taxes:
      rd
        .DEPENSES_EXPLOITATION_AGRICOLE_GRANDES_CULTURES_LEGUMIERES_TAXES_ET_IMPOTS_EUR_PAR_HA_PAR_AN
        .value,
    otherOperationsCosts:
      rd.DEPENSES_EXPLOITATION_AGRICOLE_GRANDES_CULTURES_LEGUMIERES_AUTRES_EUR_PAR_HA_PAR_AN.value,
  },
  MARKET_GARDENING: {
    rent: rd.DEPENSES_EXPLOITATION_AGRICOLE_MARAICHAGE_LOYER_EUR_PAR_HA_PAR_AN.value,
    taxes: rd.DEPENSES_EXPLOITATION_AGRICOLE_MARAICHAGE_TAXES_ET_IMPOTS_EUR_PAR_HA_PAR_AN.value,
    otherOperationsCosts:
      rd.DEPENSES_EXPLOITATION_AGRICOLE_MARAICHAGE_AUTRES_EUR_PAR_HA_PAR_AN.value,
  },
  FLOWERS_AND_HORTICULTURE: {
    rent: rd.DEPENSES_EXPLOITATION_AGRICOLE_HORTICULTURE_LOYER_EUR_PAR_HA_PAR_AN.value,
    taxes: rd.DEPENSES_EXPLOITATION_AGRICOLE_HORTICULTURE_TAXES_ET_IMPOTS_EUR_PAR_HA_PAR_AN.value,
    otherOperationsCosts:
      rd.DEPENSES_EXPLOITATION_AGRICOLE_HORTICULTURE_AUTRES_EUR_PAR_HA_PAR_AN.value,
  },
  VITICULTURE: {
    rent: rd.DEPENSES_EXPLOITATION_AGRICOLE_VITICULTURE_LOYER_EUR_PAR_HA_PAR_AN.value,
    taxes: rd.DEPENSES_EXPLOITATION_AGRICOLE_VITICULTURE_TAXES_ET_IMPOTS_EUR_PAR_HA_PAR_AN.value,
    otherOperationsCosts:
      rd.DEPENSES_EXPLOITATION_AGRICOLE_VITICULTURE_AUTRES_EUR_PAR_HA_PAR_AN.value,
  },
  FRUITS_AND_OTHER_PERMANENT_CROPS: {
    rent: rd
      .DEPENSES_EXPLOITATION_AGRICOLE_FRUITS_ET_AUTRES_CULTURES_PERMANENTES_LOYER_EUR_PAR_HA_PAR_AN
      .value,
    taxes:
      rd
        .DEPENSES_EXPLOITATION_AGRICOLE_FRUITS_ET_AUTRES_CULTURES_PERMANENTES_TAXES_ET_IMPOTS_EUR_PAR_HA_PAR_AN
        .value,
    otherOperationsCosts:
      rd
        .DEPENSES_EXPLOITATION_AGRICOLE_FRUITS_ET_AUTRES_CULTURES_PERMANENTES_AUTRES_EUR_PAR_HA_PAR_AN
        .value,
  },
  PIG_FARMING: {
    rent: rd.DEPENSES_EXPLOITATION_AGRICOLE_ELEVAGE_PORCIN_LOYER_EUR_PAR_HA_PAR_AN.value,
    taxes: rd.DEPENSES_EXPLOITATION_AGRICOLE_ELEVAGE_PORCIN_TAXES_ET_IMPOTS_EUR_PAR_HA_PAR_AN.value,
    otherOperationsCosts:
      rd.DEPENSES_EXPLOITATION_AGRICOLE_ELEVAGE_PORCIN_AUTRES_EUR_PAR_HA_PAR_AN.value,
  },
  POULTRY_FARMING: {
    rent: rd
      .DEPENSES_EXPLOITATION_AGRICOLE_ELEVAGE_DE_VOLAILLES_ET_GRANIVORES_LOYER_EUR_PAR_HA_PAR_AN
      .value,
    taxes:
      rd
        .DEPENSES_EXPLOITATION_AGRICOLE_ELEVAGE_DE_VOLAILLES_ET_GRANIVORES_TAXES_ET_IMPOTS_EUR_PAR_HA_PAR_AN
        .value,
    otherOperationsCosts:
      rd.DEPENSES_EXPLOITATION_AGRICOLE_ELEVAGE_DE_VOLAILLES_ET_GRANIVORES_AUTRES_EUR_PAR_HA_PAR_AN
        .value,
  },
  SHEEP_AND_GOAT_FARMING: {
    rent: rd.DEPENSES_EXPLOITATION_AGRICOLE_ELEVAGE_OVIN_ET_CAPRIN_LOYER_EUR_PAR_HA_PAR_AN.value,
    taxes:
      rd.DEPENSES_EXPLOITATION_AGRICOLE_ELEVAGE_OVIN_ET_CAPRIN_TAXES_ET_IMPOTS_EUR_PAR_HA_PAR_AN
        .value,
    otherOperationsCosts:
      rd.DEPENSES_EXPLOITATION_AGRICOLE_ELEVAGE_OVIN_ET_CAPRIN_AUTRES_EUR_PAR_HA_PAR_AN.value,
  },
  POLYCULTURE_AND_LIVESTOCK: {
    rent: rd.DEPENSES_EXPLOITATION_AGRICOLE_POLYCULTURE_POLYELEVAGE_LOYER_EUR_PAR_HA_PAR_AN.value,
    taxes:
      rd.DEPENSES_EXPLOITATION_AGRICOLE_POLYCULTURE_POLYELEVAGE_TAXES_ET_IMPOTS_EUR_PAR_HA_PAR_AN
        .value,
    otherOperationsCosts:
      rd.DEPENSES_EXPLOITATION_AGRICOLE_POLYCULTURE_POLYELEVAGE_AUTRES_EUR_PAR_HA_PAR_AN.value,
  },
};

export const computeAgriculturalOperationYearlyExpenses = (
  operationActivity: AgriculturalOperationActivity,
  surfaceArea: number,
  bearer: "owner" | "tenant",
): SiteYearlyExpense[] => {
  const surfaceInHectare = convertSquareMetersToHectares(surfaceArea);
  return [
    {
      bearer,
      purpose: "rent",
      amount: roundEstimatedValue(
        EXPENSES_EURO_PER_HECTARE_PER_YEAR[operationActivity].rent * surfaceInHectare,
      ),
    },
    {
      bearer,
      purpose: "taxes",
      amount: roundEstimatedValue(
        EXPENSES_EURO_PER_HECTARE_PER_YEAR[operationActivity].taxes * surfaceInHectare,
      ),
    },
    {
      bearer,
      purpose: "otherOperationsCosts",
      amount: roundEstimatedValue(
        EXPENSES_EURO_PER_HECTARE_PER_YEAR[operationActivity].otherOperationsCosts *
          surfaceInHectare,
      ),
    },
  ];
};
