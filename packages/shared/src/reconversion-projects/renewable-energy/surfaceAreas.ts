import { REFERENCE_DATA } from "@benefriches/reference-data";

// 10 000 m² pour 1000 kWc
export const PHOTOVOLTAIC_RATIO_M2_PER_KWC =
  REFERENCE_DATA.SURFACE_CENTRALE_PHOTOVOLTAIQUE_M2_PAR_KWC.value;

export const AVERAGE_PHOTOVOLTAIC_CONTRACT_DURATION_IN_YEARS =
  REFERENCE_DATA.DUREE_MOYENNE_CONTRAT_DE_REVENTE_CENTRALE_PV.value;

export const getRecommendedPowerKWcFromPhotovoltaicPanelsSurfaceArea = (
  photovoltaicPanelsSurfaceArea: number,
): number => {
  return photovoltaicPanelsSurfaceArea / PHOTOVOLTAIC_RATIO_M2_PER_KWC;
};

export const getRecommendedPhotovoltaicPanelsSurfaceAreaFromElectricalPower = (
  electricalPowerKWc: number,
): number => {
  return electricalPowerKWc * PHOTOVOLTAIC_RATIO_M2_PER_KWC;
};

export const getRecommendedPhotovoltaicPanelsAccessPathSurfaceArea = (
  photovoltaicInstallationElectricalPowerKWc: number,
) => {
  return (
    photovoltaicInstallationElectricalPowerKWc *
    REFERENCE_DATA.SURFACE_RECOMMANDEE_POUR_LES_ACCES_AUX_PANNEAUX_M2_PAR_KWC.value
  );
};

export const getRecommendedPhotovoltaicPanelsFoundationsSurfaceArea = (
  photovoltaicInstallationElectricalPowerKWc: number,
) => {
  return (
    photovoltaicInstallationElectricalPowerKWc *
    REFERENCE_DATA.SURFACE_RECOMMANDEE_POUR_LES_FONDATIONS_DES_PANNEAUX_M2_PAR_KWC.value
  );
};
