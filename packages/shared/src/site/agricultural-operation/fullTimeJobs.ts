import { REFERENCE_DATA as rd } from "@benefriches/reference-data";

import { roundTo1Digit } from "../../services";
import { convertSquareMetersToHectares } from "../../surface-area";
import type { AgriculturalOperationActivity } from "./operationActivity";

export const ETP_PER_HECTARE = {
  CATTLE_FARMING: rd.EXPLOITATION_AGRICOLE_ELEVAGE_BOVIN_EMPLOI_PAR_HA.value,
  CEREALS_AND_OILSEEDS_CULTIVATION:
    rd.EXPLOITATION_AGRICOLE_CEREALES_ET_OLEAGINEUX_EMPLOI_PAR_HA.value,
  LARGE_VEGETABLE_CULTIVATION:
    rd.EXPLOITATION_AGRICOLE_GRANDES_CULTURES_LEGUMIERES_EMPLOI_PAR_HA.value,
  MARKET_GARDENING: rd.EXPLOITATION_AGRICOLE_MARAICHAGE_EMPLOI_PAR_HA.value,
  FLOWERS_AND_HORTICULTURE: rd.EXPLOITATION_AGRICOLE_HORTICULTURE_EMPLOI_PAR_HA.value,
  VITICULTURE: rd.EXPLOITATION_AGRICOLE_VITICULTURE_EMPLOI_PAR_HA.value,
  FRUITS_AND_OTHER_PERMANENT_CROPS:
    rd.EXPLOITATION_AGRICOLE_FRUITS_ET_AUTRES_CULTURES_PERMANENTES_EMPLOI_PAR_HA.value,
  PIG_FARMING: rd.EXPLOITATION_AGRICOLE_ELEVAGE_PORCIN_EMPLOI_PAR_HA.value,
  POULTRY_FARMING: rd.EXPLOITATION_AGRICOLE_ELEVAGE_DE_VOLAILLES_ET_GRANIVORES_EMPLOI_PAR_HA.value,
  SHEEP_AND_GOAT_FARMING: rd.EXPLOITATION_AGRICOLE_ELEVAGE_OVIN_ET_CAPRIN_EMPLOI_PAR_HA.value,
  POLYCULTURE_AND_LIVESTOCK: rd.EXPLOITATION_AGRICOLE_POLYCULTURE_POLYELEVAGE_EMPLOI_PAR_HA.value,
};

type Props = {
  operationActivity: AgriculturalOperationActivity;
  surfaceArea: number;
};

export const computeAgriculturalOperationEtpFromSurface = ({
  operationActivity,
  surfaceArea,
}: Props): number => {
  const surfaceInHectare = convertSquareMetersToHectares(surfaceArea);
  return roundTo1Digit(ETP_PER_HECTARE[operationActivity] * surfaceInHectare);
};
