import { REFERENCE_DATA } from "@benefriches/reference-data";

import { computeEstimatedPropertyTaxesAmount } from "../../../../financial";
import type { BuildingsUseDistribution } from "../../../../reconversion-projects";
import { sumList } from "../../../../services";
import type { SumOnEvolutionPeriodService } from "../../../../sum-on-evolution-period/SumOnEvolutionPeriodService";
import { computeCumulativeByYear } from "../../../../sum-on-evolution-period/computeCumulativeByYear";
import type {
  ProjectIndirectEconomicImpactName,
  ProjectIndirectImpactItemView,
} from "../../../projectImpacts.types";

type Props = {
  buildingsFloorAreaDistribution: BuildingsUseDistribution;
  operationsFullTimeJobs?: {
    fullTimeJobsByUsage: Partial<Record<keyof BuildingsUseDistribution, number | undefined>>;
    total: number;
  };

  sumOnEvolutionPeriodService: SumOnEvolutionPeriodService;
};

const PRIVATE_SECTOR_USAGES: (keyof BuildingsUseDistribution)[] = [
  "LOCAL_STORE",
  "ARTISANAL_OR_INDUSTRIAL_OR_SHIPPING_PREMISES",
  "OFFICES",
  "CINEMA",
  "RECREATIONAL_FACILITY",
];

export const getNewUsagesTaxesIncomeImpact = ({
  buildingsFloorAreaDistribution,
  operationsFullTimeJobs,
  sumOnEvolutionPeriodService,
}: Props): ProjectIndirectImpactItemView<ProjectIndirectEconomicImpactName>[] => {
  const impacts: ProjectIndirectImpactItemView<ProjectIndirectEconomicImpactName>[] = [];

  const newHousesSurfaceArea = buildingsFloorAreaDistribution.RESIDENTIAL ?? 0;

  if (newHousesSurfaceArea > 0) {
    const detailsByYear = sumOnEvolutionPeriodService.getWeightedYearlyValues(
      computeEstimatedPropertyTaxesAmount(newHousesSurfaceArea),
      ["gdp_evolution", "discount"],
    );
    impacts.push({
      detailsByYear,
      total: sumList(detailsByYear),
      cumulativeByYear: computeCumulativeByYear(detailsByYear),
      name: "projectNewHousesTaxesIncome",
    });
  }

  if (operationsFullTimeJobs && operationsFullTimeJobs.total > 0) {
    const newPrivateSectorsJobs = PRIVATE_SECTOR_USAGES.reduce(
      (result, usage) =>
        operationsFullTimeJobs.fullTimeJobsByUsage[usage]
          ? result + operationsFullTimeJobs.fullTimeJobsByUsage[usage]
          : result,
      0,
    );

    if (newPrivateSectorsJobs === 0) {
      return impacts;
    }

    const detailsByYear = sumOnEvolutionPeriodService.getWeightedYearlyValues(
      REFERENCE_DATA.FISCALITE_LOCALE_PAR_SALARIE_DU_SECTEUR_PRIVE_EUR.value *
        newPrivateSectorsJobs,
      ["gdp_evolution", "discount"],
    );
    impacts.push({
      detailsByYear,
      cumulativeByYear: computeCumulativeByYear(detailsByYear),
      total: sumList(detailsByYear),
      name: "projectNewCompanyTaxationIncome",
    });
  }

  return impacts;
};
