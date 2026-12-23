import { computeDefaultOperationsFullTimeJobsFromBuildingsAreaDistribution } from "../../../reconversion-projects";
import { sumList, sumListWithKey } from "../../../services";
import type { SumOnEvolutionPeriodService } from "../../../sum-on-evolution-period/SumOnEvolutionPeriodService";
import { computeCumulativeByYear } from "../../../sum-on-evolution-period/computeCumulativeByYear";
import type {
  ProjectIndirectEconomicImpactName,
  ProjectIndirectImpactItemView,
  ProjectOnSiteImpactMetric,
} from "../../projectImpacts.types";
import type { DevelopmentPlanFeatures } from "../../projectImpactsDataView.types";
import type { InputReconversionProjectData, InputSiteData } from "../projectIndirectImpacts";
import {
  getFricheRoadsAndUtilitiesExpensesImpact,
  getLocalPropertyIncreaseWithFricheRemovalImpacts,
} from "../site-reconversion/siteReconversionRelatedEconomicImpacts";
import { getNewUsagesTaxesIncomeImpact } from "./taxes-income/urbanProjectTaxesIncomes";
import { YearlyTravelRelatedImpacts } from "./travel-related-impacts-service/YearlyTravelRelatedImpacts";
import { YearlyUrbanFreshnessRelatedImpacts } from "./urban-freshness-related-impacts-service/YearlyUrbanFreshnessRelatedImpacts";

type UrbanProjectImpactsProps = {
  reconversionProject: InputReconversionProjectData & {
    developmentPlan: Extract<DevelopmentPlanFeatures, { type: "URBAN_PROJECT" }>;
  };
  relatedSite: InputSiteData;
  siteCityData: {
    citySquareMetersSurfaceArea: number;
    cityPopulation: number;
    cityPropertyValuePerSquareMeter: number;
    cityMteZonageAbc: "A" | "B" | "C" | "B1" | "B2" | "Abis" | undefined;
    cityIsRural: boolean;
    cityShareOfWorkTripsByPublicTransport?: number;
    cityAnnualRateOfPopulationChange?: number;
  };
  sumOnEvolutionPeriodService: SumOnEvolutionPeriodService;
};

/**
 * Calcule l'ensemble des impacts indirects spécifiques aux projets urbains :
 * fraîcheur urbaine, mobilité/déplacements et taxes liées aux nouveaux usages.
 */
export const getUrbanProjectImpacts = ({
  reconversionProject,
  relatedSite,
  siteCityData,
  sumOnEvolutionPeriodService,
}: UrbanProjectImpactsProps): {
  economicImpacts: ProjectIndirectImpactItemView<ProjectIndirectEconomicImpactName>[];
  impactMetrics: ProjectOnSiteImpactMetric[];
} => {
  const economicImpacts: ProjectIndirectImpactItemView<ProjectIndirectEconomicImpactName>[] = [];
  const impactsMetrics: ProjectOnSiteImpactMetric[] = [];

  const pushEconomicImpact = (
    name: ProjectIndirectEconomicImpactName,
    yearlyValue: number | undefined,
    weights: ("discount" | "gdp_evolution" | "co2_value" | "co2_emitted_per_vehicule")[],
  ) => {
    if (!yearlyValue) return;
    const detailsByYear = sumOnEvolutionPeriodService.getWeightedYearlyValues(yearlyValue, weights);
    economicImpacts.push({
      name,
      total: sumList(detailsByYear),
      detailsByYear,
      cumulativeByYear: computeCumulativeByYear(detailsByYear),
    });
  };

  const pushImpactMetrics = (
    name: ProjectOnSiteImpactMetric["name"],
    yearlyValue: number | undefined,
    weights: ("co2_value" | "co2_emitted_per_vehicule")[],
  ) => {
    if (!yearlyValue || name === "soilsDistribution") return;
    const detailsByYear = sumOnEvolutionPeriodService.getWeightedYearlyValues(yearlyValue, weights);
    impactsMetrics.push({
      name,
      total: sumList(detailsByYear),
      detailsByYear,
    });
  };

  // ETP
  const operationsFullTimeJobs = computeDefaultOperationsFullTimeJobsFromBuildingsAreaDistribution(
    reconversionProject.developmentPlan.features.buildingsFloorAreaDistribution,
  );
  if (operationsFullTimeJobs) {
    impactsMetrics.push({
      name: "operationsFullTimeJobs",
      total: operationsFullTimeJobs.total,
    });
  }

  // --- Taxes liées aux nouveaux usages ---
  economicImpacts.push(
    ...getNewUsagesTaxesIncomeImpact({
      buildingsFloorAreaDistribution:
        reconversionProject.developmentPlan.features.buildingsFloorAreaDistribution,
      operationsFullTimeJobs,
      sumOnEvolutionPeriodService,
    }),
  );

  if (relatedSite.nature === "FRICHE") {
    economicImpacts.push(
      getFricheRoadsAndUtilitiesExpensesImpact({
        siteSurfaceArea: relatedSite.surfaceArea,
        sumOnEvolutionPeriodService,
      }),
    );

    economicImpacts.push(
      ...getLocalPropertyIncreaseWithFricheRemovalImpacts({
        siteSurfaceArea: relatedSite.surfaceArea,
        siteCityData,
        sumOnEvolutionPeriodService,
      }),
    );

    // --- Fraîcheur urbaine ---
    const urbanFreshnessImpactsService = new YearlyUrbanFreshnessRelatedImpacts({
      buildingsFloorAreaDistribution:
        reconversionProject.developmentPlan.features.buildingsFloorAreaDistribution,
      projectPublicGreenSpaceSurface: sumListWithKey(
        reconversionProject.soilsDistribution.filter(
          ({ spaceCategory }) => spaceCategory === "PUBLIC_GREEN_SPACE",
        ),
        "surfaceArea",
      ),
      siteSquareMetersSurfaceArea: relatedSite.surfaceArea,
      citySquareMetersSurfaceArea: siteCityData.citySquareMetersSurfaceArea,
      cityPopulation: siteCityData.cityPopulation,
    });

    pushEconomicImpact(
      "avoidedAirConditioningCo2eqEmissions",
      urbanFreshnessImpactsService.getAvoidedAirConditioningCo2EmissionsInTonsPerYear(),
      ["discount", "co2_value"],
    );

    pushImpactMetrics(
      "avoidedAirConditioningCo2eqEmissions",
      urbanFreshnessImpactsService.getAvoidedAirConditioningCo2EmissionsInTonsPerYear(),
      [],
    );

    pushEconomicImpact(
      "avoidedAirConditioningExpenses",
      urbanFreshnessImpactsService.getAvoidedAirConditioningExpensesPerYear(),
      ["discount"],
    );

    // --- Impacts liés aux déplacements ---
    if (
      !siteCityData.cityIsRural &&
      siteCityData.cityShareOfWorkTripsByPublicTransport &&
      siteCityData.cityShareOfWorkTripsByPublicTransport >= 4.2
    ) {
      const travelRelatedImpactsService = new YearlyTravelRelatedImpacts({
        buildingsFloorAreaDistribution:
          reconversionProject.developmentPlan.features.buildingsFloorAreaDistribution,
        siteSquareMetersSurfaceArea: relatedSite.surfaceArea,
        citySquareMetersSurfaceArea: siteCityData.citySquareMetersSurfaceArea,
        cityPopulation: siteCityData.cityPopulation,
      });

      pushImpactMetrics(
        "avoidedVehiculeKilometers",
        travelRelatedImpactsService.getAvoidedKilometersPerVehiculePerYear(),
        [],
      );

      pushImpactMetrics(
        "timeTravelSavedInHours",
        travelRelatedImpactsService.getTravelTimeSavedPerTravelerPerYear(),
        [],
      );

      pushEconomicImpact(
        "avoidedCarRelatedExpenses",
        travelRelatedImpactsService.getAvoidedCarRelatedExpensesPerYear(),
        ["discount", "gdp_evolution"],
      );
      pushEconomicImpact(
        "travelTimeSavedPerTravelerExpenses",
        travelRelatedImpactsService.getTravelTimeSavedPerTravelerExpensesPerYear(),
        ["discount", "gdp_evolution"],
      );

      pushImpactMetrics(
        "avoidedTrafficCo2EqEmissions",
        travelRelatedImpactsService.getAvoidedKilometersPerVehiculePerYear(),
        ["co2_emitted_per_vehicule"],
      );

      pushEconomicImpact(
        "avoidedTrafficCo2EqEmissions",
        travelRelatedImpactsService.getAvoidedKilometersPerVehiculePerYear(),
        ["co2_emitted_per_vehicule", "co2_value", "discount"],
      );
      pushEconomicImpact(
        "avoidedAirPollutionHealthExpenses",
        travelRelatedImpactsService.getAvoidedAirPollutionHealthExpensesPerYear(),
        ["discount", "gdp_evolution"],
      );

      pushImpactMetrics(
        "avoidedTrafficAccidentsSevereInjuries",
        travelRelatedImpactsService.getTrafficAccidentsPerYear().severe,
        [],
      );

      pushImpactMetrics(
        "avoidedTrafficAccidentsMinorInjuries",
        travelRelatedImpactsService.getTrafficAccidentsPerYear().minor,
        [],
      );

      pushImpactMetrics(
        "avoidedTrafficAccidentsDeaths",
        travelRelatedImpactsService.getTrafficAccidentsPerYear().deaths,
        [],
      );

      pushEconomicImpact(
        "avoidedPropertyDamageExpenses",
        travelRelatedImpactsService.getAvoidedPropertyDamageExpensesPerYear(),
        ["discount", "gdp_evolution"],
      );

      pushEconomicImpact(
        "avoidedAccidentsMinorInjuriesExpenses",
        travelRelatedImpactsService.getAvoidedAccidentsMinorInjuriesExpensesPerYear(),
        ["discount", "gdp_evolution"],
      );
      pushEconomicImpact(
        "avoidedAccidentsSevereInjuriesExpenses",
        travelRelatedImpactsService.getAvoidedAccidentsSevereInjuriesExpensesPerYear(),
        ["discount", "gdp_evolution"],
      );
      pushEconomicImpact(
        "avoidedAccidentsDeathsExpenses",
        travelRelatedImpactsService.getAvoidedAccidentsDeathsExpensesPerYear(),
        ["discount", "gdp_evolution"],
      );
    }
  }

  return {
    economicImpacts: economicImpacts,
    impactMetrics: impactsMetrics,
  };
};
