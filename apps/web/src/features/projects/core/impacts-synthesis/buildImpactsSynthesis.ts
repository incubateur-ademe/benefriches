import type {
  AvoidedCostsAnalysisData,
  GetReconversionProjectImpactsResultDto,
  ProjectDevelopmentScore,
} from "shared";
import {
  getAvoidedCostsAnalysisCardContent,
  getAvoidedCostsAnalysisData,
  getBreakEvenCardContent,
  getBreakEvenHorizon,
  getDevelopmentScoreCardContent,
  isAvoidedCostsAnalysisPositive,
  groupIndirectEconomicImpactsByBearerAndCategory,
  sumListWithKey,
  toDevelopmentScoreCardInput,
  typedObjectEntries,
} from "shared";

import { DEVELOPMENT_SCORE_FAMILY_KEYS } from "../developmentScoreFamilies";
import { findTotalByName } from "../group-impacts/findTotalByName";
import { buildEconomicBalanceListView } from "../projectImpactsEconomicBalance";
import { groupEnvironmentalMetricsByListViewCategory } from "../projectImpactsEnvironmental";
import { groupSocialMetricsByListViewCategory } from "../projectImpactsSocial";
import { getSocioEconomicProjectImpactsGroupedByCategory } from "../projectImpactsSocioEconomic";
import type {
  ImpactsSynthesis,
  SynthesisKeyFigure,
  SynthesisLocalAuthorityLine,
} from "./impactsSynthesis.types";

type Impacts = GetReconversionProjectImpactsResultDto["impacts"];
type ContextData = GetReconversionProjectImpactsResultDto["contextData"];

type BuildImpactsSynthesisProps = {
  // already cropped to the evaluation period
  impacts: Impacts;
  contextData: ContextData;
  developmentScore: ProjectDevelopmentScore;
  evaluationPeriodInYears: number;
};

const buildScore = (developmentScore: ProjectDevelopmentScore): ImpactsSynthesis["score"] => {
  const { score, details } = developmentScore;

  const { title, body } = getDevelopmentScoreCardContent(
    toDevelopmentScoreCardInput(developmentScore),
  );

  return {
    letterGrade: score.letterGrade,
    letterGradeWithModifiers: score.letterGradeWithModifiers,
    title,
    body,
    families: DEVELOPMENT_SCORE_FAMILY_KEYS.map((key) => ({
      key,
      letterGrade: details[key].score.letterGrade,
      letterGradeWithModifiers: details[key].score.letterGradeWithModifiers,
    })),
  };
};

// A key figure is printed with a fixed number of decimals (jobs with one, the others with
// none): it is left out when what would be printed is zero.
const isDisplayedAsZero = (value: number, fractionDigits = 0) =>
  Math.round(Math.abs(value) * 10 ** fractionDigits) === 0;

const buildFullTimeJobsKeyFigure = (
  impacts: Impacts,
  contextData: ContextData,
): SynthesisKeyFigure | undefined => {
  const { jobs } = groupSocialMetricsByListViewCategory(
    impacts.aggregatedReconversionImpacts.impactsMetrics,
    contextData.projectDevelopmentPlan.type,
  );
  const value = sumListWithKey(jobs, "total");

  if (isDisplayedAsZero(value, 1)) {
    return undefined;
  }

  return {
    kind: "fullTimeJobs",
    value,
    operationsFullTimeJobs: findTotalByName(
      impacts.aggregatedReconversionImpacts.impactsMetrics,
      "operationsFullTimeJobs",
    ),
    siteStatuQuoFullTimeJobs: findTotalByName(
      impacts.reconversionImpactsBreakdown.siteStatuQuoImpactMetrics,
      "operationsFullTimeJobs",
    ),
  };
};

const buildEnvironmentKeyFigure = (
  impacts: Impacts,
  contextData: ContextData,
): SynthesisKeyFigure | undefined => {
  const greenSoilsSurface = findTotalByName(
    impacts.aggregatedReconversionImpacts.impactsMetrics,
    "newPermeableGreenSurface",
  );

  if (
    contextData.projectDevelopmentPlan.type === "URBAN_PROJECT" &&
    !isDisplayedAsZero(greenSoilsSurface)
  ) {
    const decontaminatedSurfaceArea = findTotalByName(
      impacts.reconversionImpactsBreakdown.projectIndirectImpactMetrics,
      "decontaminatedSurface",
    );
    return {
      kind: "greenSoilsSurface",
      value: greenSoilsSurface,
      ...(!isDisplayedAsZero(decontaminatedSurfaceArea) && { decontaminatedSurfaceArea }),
      siteSurfaceArea: contextData.siteSurfaceArea,
    };
  }

  const { co2eq } = groupEnvironmentalMetricsByListViewCategory(
    impacts,
    contextData.siteSurfaceArea,
  );
  const co2eqTotal = sumListWithKey(co2eq, "total");

  return isDisplayedAsZero(co2eqTotal) ? undefined : { kind: "co2eq", value: co2eqTotal };
};

// The main impact is the amount the Aperçu's "Gains pour la collectivité" card shows, so the page
// can tell how that card relates to the net total.
const buildLocalAuthorityFinancesKeyFigure = (
  localAuthorityTotal: number,
  mainImpact: AvoidedCostsAnalysisData["localAuthorityMainIndirectEconomicImpact"],
): SynthesisKeyFigure | undefined => {
  if (isDisplayedAsZero(localAuthorityTotal)) {
    return undefined;
  }

  return {
    kind: "localAuthorityFinances",
    value: localAuthorityTotal,
    ...(mainImpact && { mainImpact: { name: mainImpact.name, amount: mainImpact.total } }),
  };
};

const buildBreakEven = (
  impacts: Impacts,
  evaluationPeriodInYears: number,
): ImpactsSynthesis["costBenefit"]["breakEven"] => {
  const breakEvenHorizon = getBreakEvenHorizon({
    breakEvenYear: impacts.aggregatedReconversionImpacts.breakEvenYear,
    projectionYears: impacts.projectionYears,
  });
  const { headline, title, body } = getBreakEvenCardContent(
    breakEvenHorizon,
    evaluationPeriodInYears,
  );

  return {
    status: breakEvenHorizon.status,
    // a break-even year after the evaluation period is told by the card content only
    ...(breakEvenHorizon.status !== "notCompensatedWithinPeriod" && {
      year: Number(breakEvenHorizon.breakEvenYear),
    }),
    headline,
    title,
    body,
  };
};

// The bars of the app's chart of the local authority's impacts: one per category, from the same
// grouping (LocalAuthorityIndirectEconomicImpactsCharts).
const buildLocalAuthorityLines = (impacts: Impacts): SynthesisLocalAuthorityLine[] => {
  const { indirectEconomicImpacts } = impacts.aggregatedReconversionImpacts;
  const { total: _, ...categories } = groupIndirectEconomicImpactsByBearerAndCategory({
    indirectEconomicImpacts: indirectEconomicImpacts.details,
    indirectEconomicImpactsTotal: indirectEconomicImpacts.total,
    stakeholders: impacts.stakeholders,
  }).localAuthority;

  return typedObjectEntries(categories)
    .map(([name, items = []]) => ({ name, amount: sumListWithKey(items, "total") }))
    .filter(({ amount }) => amount !== 0);
};

// The Aperçu tab's card, from the same shared functions and with the same colour rule as the
// app's ProjectSummaryComparisonCard.
const buildAvoidedCosts = (
  avoidedCostsAnalysisData: AvoidedCostsAnalysisData,
): ImpactsSynthesis["avoidedCosts"] => {
  const { headline, title, body } = getAvoidedCostsAnalysisCardContent(avoidedCostsAnalysisData);

  return {
    headline,
    title,
    body,
    isPositive: isAvoidedCostsAnalysisPositive(avoidedCostsAnalysisData),
  };
};

export const buildImpactsSynthesis = ({
  impacts,
  contextData,
  developmentScore,
  evaluationPeriodInYears,
}: BuildImpactsSynthesisProps): ImpactsSynthesis => {
  const { projectionYears, aggregatedReconversionImpacts } = impacts;

  const economicBalance = buildEconomicBalanceListView(
    contextData.projectDevelopmentPlan.type,
    impacts,
  );
  const socioEconomicImpacts = getSocioEconomicProjectImpactsGroupedByCategory(
    aggregatedReconversionImpacts.indirectEconomicImpacts,
    impacts.stakeholders,
  );
  const { localAuthority, localPeopleOrCompany, humanity } = socioEconomicImpacts;
  const avoidedCostsAnalysisData = getAvoidedCostsAnalysisData(impacts);

  return {
    evaluationPeriodInYears,
    score: buildScore(developmentScore),
    keyFigures: [
      buildFullTimeJobsKeyFigure(impacts, contextData),
      buildEnvironmentKeyFigure(impacts, contextData),
      buildLocalAuthorityFinancesKeyFigure(
        localAuthority.total,
        avoidedCostsAnalysisData.localAuthorityMainIndirectEconomicImpact,
      ),
    ].filter((keyFigure) => keyFigure !== undefined),
    costBenefit: {
      economicBalanceTotal: economicBalance.total,
      socioEconomicImpactsTotal: socioEconomicImpacts.total,
      total: economicBalance.total + socioEconomicImpacts.total,
      breakEven: buildBreakEven(impacts, evaluationPeriodInYears),
      // the series of the app's "Évolution de la balance coût-bénéfices" chart, as computed by
      // the API for each projection year: never interpolated
      cumulativeBalanceByYear: aggregatedReconversionImpacts.cumulativeBalanceByYear.flatMap(
        (amount, index) => {
          const year = projectionYears[index];
          return year === undefined ? [] : [{ year: Number(year), amount }];
        },
      ),
    },
    byBearer: {
      developer: { name: economicBalance.bearerName, amount: economicBalance.total },
      localAuthority: localAuthority.total,
      localPeopleOrCompany: localPeopleOrCompany.total,
      humanity: humanity.total,
    },
    detailsByBearer: {
      // the bars of the app's "Bilan de l'opération" chart
      developer: economicBalance.economicBalance
        .map(({ keyName, total }) => ({ name: keyName, amount: total }))
        .filter(({ amount }) => amount !== 0),
      localAuthority: buildLocalAuthorityLines(impacts),
    },
    avoidedCosts: buildAvoidedCosts(avoidedCostsAnalysisData),
  };
};
