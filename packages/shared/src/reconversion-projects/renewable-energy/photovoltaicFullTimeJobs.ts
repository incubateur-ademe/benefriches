import { REFERENCE_DATA } from "@benefriches/reference-data";

import { roundTo1Digit } from "../../services";

export const computeDefaultPhotovoltaicOperationsFullTimeJobs = (electricalPowerKWc: number) => {
  return roundTo1Digit(
    electricalPowerKWc * REFERENCE_DATA.EMPLOI_EXPLOITATION_CENTRALE_PV_EMPLOIS_PAR_KWC.value,
  );
};

export const computeDefaultPhotovoltaicConversionFullTimeJobs = (electricalPowerKWc: number) => {
  return electricalPowerKWc * REFERENCE_DATA.EMPLOI_INSTALLATION_CENTRALE_PV_EMPLOIS_PAR_KWC.value;
};
