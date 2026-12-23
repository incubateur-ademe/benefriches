import { REFERENCE_DATA } from "@benefriches/reference-data";

type NatureAndRelatedWellnessProps = {
  prairieSurfaceArea?: number;
  forestSurfaceArea?: number;
  wetLandSurfaceArea?: number;
};
export const computeNatureRelatedWellnessAndLeisureMonetaryValue = ({
  prairieSurfaceArea = 0,
  forestSurfaceArea = 0,
  wetLandSurfaceArea = 0,
}: NatureAndRelatedWellnessProps) => {
  const prairieEnvironmentalAmenities =
    prairieSurfaceArea *
    REFERENCE_DATA.BIENETRE_ET_LOISIRS_LIES_A_LA_NATURE_PRAIRIE_EUR_PAR_AN.value;
  const forestEnvironmentalAmenities =
    forestSurfaceArea * REFERENCE_DATA.BIENETRE_ET_LOISIRS_LIES_A_LA_NATURE_FORET_EUR_PAR_AN.value;

  const environmentalAmenities = prairieEnvironmentalAmenities + forestEnvironmentalAmenities;
  const wetLandEcosystemServices =
    wetLandSurfaceArea *
    REFERENCE_DATA.BIENETRE_ET_LOISIRS_LIES_A_LA_NATURE_ZONE_HUMIDE_EUR_PAR_AN.value;

  return environmentalAmenities + wetLandEcosystemServices;
};

export const computeWaterCycleMonetaryValue = (
  surfaceWithPermanentVegetation: number,
  permeableSurfaceWithoutPermanentVegetation: number,
) => {
  const permanentVegetation =
    surfaceWithPermanentVegetation *
    REFERENCE_DATA.CYCLE_DE_LEAU_VEGETATION_PERMANENTE_EUR_PAR_AN.value;
  const other =
    permeableSurfaceWithoutPermanentVegetation *
    REFERENCE_DATA.CYCLE_DE_LEAU_VEGETATION_NON_PERMANENTE_EUR_PAR_AN.value;

  return permanentVegetation + other;
};

type WaterRegulationProps = {
  prairieSurfaceArea?: number;
  wetLandSurfaceArea?: number;
  forestSurfaceArea?: number;
  decontaminatedSurfaceArea?: number;
};

export const computeWaterRegulationMonetaryValue = ({
  prairieSurfaceArea = 0,
  wetLandSurfaceArea = 0,
  forestSurfaceArea = 0,
  decontaminatedSurfaceArea = 0,
}: WaterRegulationProps) => {
  return (
    (forestSurfaceArea + prairieSurfaceArea + decontaminatedSurfaceArea) *
      REFERENCE_DATA.REGULATION_DE_LEAU_PRAIRIE_ET_DEPOLLUTION_EUR_PAR_AN.value +
    wetLandSurfaceArea * REFERENCE_DATA.REGULATION_DE_LEAU_ZONE_HUMIDE_EUR_PAR_AN.value
  );
};

export const computePollinisationMonetaryValue = (surfaceWithEcosystemBenefits: number) => {
  return surfaceWithEcosystemBenefits * REFERENCE_DATA.SERVICE_DE_POLLINISATION_EUR_PAR_AN.value;
};

export const computeForestRelatedProductMonetaryValue = (forestSurfaceArea: number) => {
  return forestSurfaceArea * REFERENCE_DATA.PRODUITS_ISSUS_DE_LA_FORET_EUR_PAR_AN.value;
};

type NitrogenCycleProps = { prairieSurfaceArea?: number; wetLandSurfaceArea?: number };
export const computeNitrogenCycleMonetaryValue = ({
  prairieSurfaceArea = 0,
  wetLandSurfaceArea = 0,
}: NitrogenCycleProps) => {
  const prairie = prairieSurfaceArea * REFERENCE_DATA.CYCLE_DE_LAZOTE_PRAIRIE_EUR_PAR_AN.value;
  const wetLand = wetLandSurfaceArea * REFERENCE_DATA.CYCLE_DE_LAZOTE_ZONE_HUMIDE_EUR_PAR_AN.value;

  return prairie + wetLand;
};

export const computeSoilErosionMonetaryValue = (surfaceWithEcosystemBenefits: number) => {
  return surfaceWithEcosystemBenefits * REFERENCE_DATA.EROSION_DES_SOLS_EUR_PAR_AN.value;
};

export const computeInvasiveSpeciesRegulationMonetaryValue = (
  surfaceWithEcosystemBenefits: number,
) => {
  return (
    surfaceWithEcosystemBenefits * REFERENCE_DATA.REGULATION_DES_ESPECES_INVASIVES_EUR_PAR_AN.value
  );
};
