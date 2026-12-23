import { REFERENCE_DATA } from "@benefriches/reference-data";

import { TRANSFER_TAX_PERCENT_PER_TRANSACTION } from "../../../../financial";
import { roundToInteger, sumList } from "../../../../services";
import type { SumOnEvolutionPeriodService } from "../../../../sum-on-evolution-period/SumOnEvolutionPeriodService";
import { InfluenceAreaService } from "../../influence-area-service/InfluenceAreaService";

const FRICHE_REMOVAL_PRICE_RISES = [
  {
    radius: 100,
    ratio: 0.035,
  },
  {
    radius: 200,
    ratio: 0.03,
  },
];

const FRICHE_REMOVAL_AND_RENATURATION_PRICE_RISES = [
  {
    radius: 100,
    ratio: 0.05,
  },
  {
    radius: 200,
    ratio: 0.04,
  },
  {
    radius: 300,
    ratio: 0.03,
  },
  {
    radius: 400,
    ratio: 0.02,
  },
  {
    radius: 500,
    ratio: 0.01,
  },
];

const SOCIAL_HOUSING_SHARE = REFERENCE_DATA.PART_DES_LOGEMENT_SOCIAUX_POURCENTAGE.value / 100;
const AVERAGE_HOUSE_HOLDING_PERIOD = REFERENCE_DATA.DUREE_MOYENNE_DETENTION_LOGEMENT_ANNEES.value;

type Props = {
  siteSurfaceArea: number;
  citySurfaceArea: number;
  cityPopulation: number;
  localHousePriceEuroPerSquareMeters: number;
  sumOnEvolutionPeriodService: SumOnEvolutionPeriodService;
  isRenaturation?: boolean;
  cityIsRural: boolean;
  cityMteZonageAbc?: "A" | "B" | "C" | "B1" | "B2" | "Abis";
  cityAnnualRateOfPopulationChange?: number;
};

export const computePropertyValueImpact = ({
  siteSurfaceArea,
  citySurfaceArea,
  cityPopulation,
  localHousePriceEuroPerSquareMeters,
  sumOnEvolutionPeriodService,
  isRenaturation = false,
  cityIsRural,
  cityMteZonageAbc,
  cityAnnualRateOfPopulationChange,
}: Props) => {
  if (
    cityIsRural ||
    cityMteZonageAbc === "C" ||
    (cityAnnualRateOfPopulationChange && cityAnnualRateOfPopulationChange <= -0.51)
  ) {
    return undefined;
  }
  const source = isRenaturation
    ? FRICHE_REMOVAL_AND_RENATURATION_PRICE_RISES
    : FRICHE_REMOVAL_PRICE_RISES;

  const zones = cityMteZonageAbc === "B2" ? source.slice(0, 1) : source;

  const influenceZonesHousePriceRises = zones.map(({ radius, ratio }) => {
    const influenceAreaService = new InfluenceAreaService({
      siteSquareMetersSurfaceArea: siteSurfaceArea,
      citySquareMetersSurfaceArea: citySurfaceArea,
      cityPopulation,
      influenceRadius: radius,
    });

    const currentHousePriceInZone =
      influenceAreaService.getInfluenceAreaSquareMetersHousingSurface() *
      localHousePriceEuroPerSquareMeters;

    return currentHousePriceInZone - currentHousePriceInZone * (1 - ratio);
  }, 0);

  const totalHousePriceRise = influenceZonesHousePriceRises.reduce((total, value) => total + value);

  const propertyValueIncreaseForOneYear = (totalHousePriceRise * (1 - SOCIAL_HOUSING_SHARE)) / 5;

  const propertyTransferDutiesIncreaseForOneYear =
    (totalHousePriceRise / AVERAGE_HOUSE_HOLDING_PERIOD) *
    TRANSFER_TAX_PERCENT_PER_TRANSACTION *
    (1 - SOCIAL_HOUSING_SHARE);

  const propertyValueIncreaseDetailsByYear = sumOnEvolutionPeriodService.getWeightedYearlyValues(
    propertyValueIncreaseForOneYear,
    ["discount"],
    { startYearIndex: 1, endYearIndex: 6 },
  );
  const propertyTransferDutiesIncreaseDetailsByYear =
    sumOnEvolutionPeriodService.getWeightedYearlyValues(
      propertyTransferDutiesIncreaseForOneYear,
      ["discount"],
      { startYearIndex: 1, endYearIndex: 34 },
    );

  return {
    propertyValueIncrease: roundToInteger(sumList(propertyValueIncreaseDetailsByYear)),
    propertyValueIncreaseDetailsByYear,
    propertyTransferDutiesIncrease: roundToInteger(
      sumList(propertyTransferDutiesIncreaseDetailsByYear),
    ),
    propertyTransferDutiesIncreaseDetailsByYear,
  };
};
