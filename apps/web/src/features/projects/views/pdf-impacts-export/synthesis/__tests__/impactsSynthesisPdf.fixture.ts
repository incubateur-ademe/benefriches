import { getAvoidedCostsAnalysisCardContent, type AvoidedCostsAnalysisData } from "shared";

import type { ImpactsSynthesis } from "@/features/projects/core/impacts-synthesis/impactsSynthesis.types";
import type { ProjectFeatures } from "@/features/projects/core/projects.types";
import type { SiteFeatures } from "@/features/sites/core/site.types";

// Inputs of the PDF synthesis document for four evaluations that between them exercise every
// block and copy variant. Used by the component specs and by the visual preview.
// Each synthesis is internally consistent, as the builder's output is: the invariants are
// checked over every fixture in impactsSynthesisPdf.fixture.spec.ts.

export type ImpactsSynthesisPdfFixture = {
  synthesis: ImpactsSynthesis;
  siteFeatures: SiteFeatures;
  projectFeatures: ProjectFeatures;
};

// The cumulated cost-benefit total year after year: from the amount spent before the first year
// up to `total`, growing a little slower each year as discounted amounts do.
const cumulateOverYears = ({
  firstYear,
  yearsCount,
  spentBeforeFirstYear,
  total,
}: {
  firstYear: number;
  yearsCount: number;
  spentBeforeFirstYear: number;
  total: number;
}): { year: number; amount: number }[] => {
  const yearlyDecline = 0.97;
  const fullPeriodShare = 1 - yearlyDecline ** yearsCount;
  return Array.from({ length: yearsCount }, (_, index) => ({
    year: firstYear + index,
    amount: Math.round(
      spentBeforeFirstYear +
        ((total - spentBeforeFirstYear) * (1 - yearlyDecline ** (index + 1))) / fullPeriodShare,
    ),
  }));
};

// The avoided-costs card of the app for the given analysis data, as the synthesis carries it.
const avoidedCostsCard = (
  data: AvoidedCostsAnalysisData,
): NonNullable<ImpactsSynthesis["avoidedCosts"]> => ({
  ...getAvoidedCostsAnalysisCardContent(data),
  isPositive:
    (data.localAuthorityMainIndirectEconomicImpact?.total ?? data.indirectEconomicImpactsTotal) > 0,
});

// Urban project "Quartier de la gare" on a railway friche, figures of a real evaluation over 50
// years. The cumulated total stays negative: the cost is not compensated, and nothing says when
// it would be.
export const urbanProjectOnRailwayFriche: ImpactsSynthesisPdfFixture = {
  synthesis: {
    evaluationPeriodInYears: 50,
    score: {
      letterGrade: "B",
      letterGradeWithModifiers: "B",
      title: "Projet à impact positif",
      body: "Notamment sur l'emploi, la qualité de vie des riverains et l'environnement.",
      families: [
        { key: "localAuthorityEconomicScore", letterGrade: "C", letterGradeWithModifiers: "C" },
        { key: "fullTimeJobsScore", letterGrade: "B", letterGradeWithModifiers: "B" },
        { key: "localPeopleQualityOfLifeScore", letterGrade: "A", letterGradeWithModifiers: "A" },
        { key: "environmentScore", letterGrade: "B", letterGradeWithModifiers: "B-" },
      ],
    },
    keyFigures: [
      {
        kind: "fullTimeJobs",
        value: 22.1,
        operationsFullTimeJobs: 22,
        siteStatuQuoFullTimeJobs: 0,
      },
      {
        kind: "greenSoilsSurface",
        value: 6000,
        decontaminatedSurfaceArea: 3000,
        siteSurfaceArea: 10000,
      },
      {
        kind: "localAuthorityFinances",
        value: 71123,
        mainImpact: { name: "taxesIncome", amount: 246909 },
      },
    ],
    costBenefit: {
      economicBalanceTotal: -351999,
      socioEconomicImpactsTotal: 146223,
      total: -205776,
      breakEven: {
        status: "notCompensatedWithinPeriod",
        headline: "Sur 50 ans",
        title: "Coût de l'opération non compensé",
        body: "Les impacts socio-économiques ne compenseront pas le coût de l'opération.",
      },
      cumulativeBalanceByYear: cumulateOverYears({
        firstYear: 2029,
        yearsCount: 50,
        spentBeforeFirstYear: -351999,
        total: -205776,
      }),
    },
    byBearer: {
      developer: { name: "Segré Aménagement", amount: -351999 },
      localAuthority: 71123,
      localPeopleOrCompany: 53411,
      humanity: 21689,
    },
    detailsByBearer: {
      developer: [
        { name: "realEstateAcquisition", amount: -162000 },
        { name: "urbanProjectInstallation", amount: -189999 },
      ],
      // the taxes on the new houses and companies, the roads and utilities maintenance
      localAuthority: [
        { name: "taxesIncome", amount: 246909 },
        { name: "municipalityExpenses", amount: -175786 },
      ],
    },
    // the local authority's largest line: the taxes on the new houses and companies
    avoidedCosts: avoidedCostsCard({
      localAuthorityMainIndirectEconomicImpact: { name: "taxesIncome", total: 246909 },
      indirectEconomicImpactsTotal: 146223,
    }),
  },
  siteFeatures: {
    id: "8f4a3c1e-6b0d-4f6a-9d57-2f1f7c1c7a01",
    nature: "FRICHE",
    fricheActivity: "RAILWAY",
    isExpressSite: false,
    name: "Friche ferroviaire de Segré",
    address: "Segré-en-Anjou Bleu",
    ownerName: "SNCF Réseau",
    surfaceArea: 10000,
    soilsDistribution: { BUILDINGS: 5000, MINERAL_SOIL: 5000 },
    accidents: {},
    expenses: [],
    incomes: [],
  },
  projectFeatures: {
    id: "3d2b8a47-91c5-4e0b-8a6f-5c2d9e7b1f02",
    name: "Quartier de la gare",
    isExpress: false,
    developmentPlan: {
      type: "URBAN_PROJECT",
      developerName: "Segré Aménagement",
      buildingsFloorAreaDistribution: { RESIDENTIAL: 3000, LOCAL_STORE: 500 },
      installationCosts: [{ purpose: "development_works", amount: 150000 }],
      installationSchedule: { startDate: "2025-03-01", endDate: "2029-01-31" },
    },
    soilsDistribution: [
      { soilType: "BUILDINGS", spaceCategory: "LIVING_AND_ACTIVITY_SPACE", surfaceArea: 2500 },
      {
        soilType: "IMPERMEABLE_SOILS",
        spaceCategory: "LIVING_AND_ACTIVITY_SPACE",
        surfaceArea: 500,
      },
      { soilType: "IMPERMEABLE_SOILS", spaceCategory: "PUBLIC_SPACE", surfaceArea: 1000 },
      {
        soilType: "ARTIFICIAL_GRASS_OR_BUSHES_FILLED",
        spaceCategory: "PUBLIC_GREEN_SPACE",
        surfaceArea: 4000,
      },
      {
        soilType: "ARTIFICIAL_TREE_FILLED",
        spaceCategory: "PUBLIC_GREEN_SPACE",
        surfaceArea: 2000,
      },
    ],
    yearlyProjectedExpenses: [],
    yearlyProjectedRevenues: [],
    firstYearOfOperation: 2029,
    sitePurchaseTotalAmount: 162000,
    decontaminatedSoilSurface: 3000,
  },
};

// Express photovoltaic power plant on farmland over 30 years. The cumulated total starts well
// below zero (the installation) and crosses it in 2042, the 16th year: cost compensated in 15
// years. Jobs are lost and local people lose out.
export const photovoltaicProjectOnFarmland: ImpactsSynthesisPdfFixture = {
  synthesis: {
    evaluationPeriodInYears: 30,
    score: {
      letterGrade: "A",
      letterGradeWithModifiers: "A-",
      title: "Projet à impact très positif",
      body: "Notamment sur les finances publiques et l'environnement.",
      families: [
        { key: "localAuthorityEconomicScore", letterGrade: "A", letterGradeWithModifiers: "A-" },
        { key: "fullTimeJobsScore", letterGrade: "D", letterGradeWithModifiers: "D+" },
        { key: "localPeopleQualityOfLifeScore", letterGrade: "D", letterGradeWithModifiers: "D" },
        { key: "environmentScore", letterGrade: "A", letterGradeWithModifiers: "A+" },
      ],
    },
    keyFigures: [
      { kind: "co2eq", value: 12345.6 },
      {
        kind: "localAuthorityFinances",
        value: 820400,
        mainImpact: { name: "taxesIncome", amount: 820400 },
      },
      {
        kind: "fullTimeJobs",
        value: -1.3,
        operationsFullTimeJobs: 0.7,
        siteStatuQuoFullTimeJobs: 2,
      },
    ],
    costBenefit: {
      economicBalanceTotal: -1200000,
      socioEconomicImpactsTotal: 2950000,
      total: 1750000,
      breakEven: {
        status: "compensated",
        year: 2042,
        headline: "En 15 ans",
        title: "Coût de l'opération compensé",
        body: "Les impacts socio-économiques compenseront le coût de l'opération en 2042.",
      },
      cumulativeBalanceByYear: cumulateOverYears({
        firstYear: 2027,
        yearsCount: 30,
        spentBeforeFirstYear: -3100000,
        total: 1750000,
      }),
    },
    byBearer: {
      developer: { amount: -1200000 },
      localAuthority: 820400,
      localPeopleOrCompany: -150400,
      humanity: 2280000,
    },
    detailsByBearer: {
      developer: [
        { name: "photovoltaicProjectInstallation", amount: -3100000 },
        { name: "projectOperatingExpenses", amount: -1400000 },
        { name: "projectOperatingRevenues", amount: 3300000 },
      ],
      localAuthority: [{ name: "taxesIncome", amount: 820400 }],
    },
    avoidedCosts: avoidedCostsCard({
      localAuthorityMainIndirectEconomicImpact: { name: "taxesIncome", total: 820400 },
      indirectEconomicImpactsTotal: 2950000,
    }),
  },
  siteFeatures: {
    id: "b7c9d2e4-0a13-4c58-8e2f-6d4a1b3c5e03",
    nature: "AGRICULTURAL_OPERATION",
    agriculturalOperationActivity: "CEREALS_AND_OILSEEDS_CULTIVATION",
    isExpressSite: true,
    name: "Exploitation agricole des Grands Champs",
    address: "Chemin des Grands Champs, 36100 Issoudun",
    ownerName: "Commune d'Issoudun",
    surfaceArea: 82000,
    soilsDistribution: {
      CULTIVATION: 70000,
      PRAIRIE_GRASS: 9000,
      BUILDINGS: 1200,
      MINERAL_SOIL: 1800,
    },
    expenses: [],
    incomes: [],
  },
  projectFeatures: {
    id: "c1e5f7a9-2b46-4d80-9f13-7e5b2c4d6f04",
    name: "Centrale photovoltaïque",
    isExpress: true,
    developmentPlan: {
      type: "PHOTOVOLTAIC_POWER_PLANT",
      electricalPowerKWc: 4500,
      surfaceArea: 45000,
      expectedAnnualProduction: 5400,
      contractDuration: 20,
      installationCosts: [{ purpose: "installation_works", amount: 2700000 }],
      installationSchedule: { startDate: "2026-02-01", endDate: "2026-11-30" },
    },
    soilsDistribution: [
      { soilType: "MINERAL_SOIL", surfaceArea: 3000 },
      { soilType: "PRAIRIE_GRASS", surfaceArea: 79000 },
    ],
    yearlyProjectedExpenses: [],
    yearlyProjectedRevenues: [],
    firstYearOfOperation: 2027,
  },
};

// Photovoltaic power plant on a polluted industrial friche over 20 years. The cumulated total
// rises but stays negative: the cost would only be compensated after the period (2061). One
// bearer's total prints as "0 k€", green soils are lost and the local authority loses out.
export const photovoltaicProjectOnIndustrialFriche: ImpactsSynthesisPdfFixture = {
  synthesis: {
    evaluationPeriodInYears: 20,
    score: {
      letterGrade: "C",
      letterGradeWithModifiers: "C+",
      title: "Projet à impact neutre",
      body: "sur différents critères.",
      families: [
        { key: "localAuthorityEconomicScore", letterGrade: "D", letterGradeWithModifiers: "D" },
        { key: "fullTimeJobsScore", letterGrade: "C", letterGradeWithModifiers: "C" },
        { key: "localPeopleQualityOfLifeScore", letterGrade: "C", letterGradeWithModifiers: "C-" },
        { key: "environmentScore", letterGrade: "B", letterGradeWithModifiers: "B" },
      ],
    },
    keyFigures: [
      { kind: "co2eq", value: 4199.5 },
      {
        kind: "greenSoilsSurface",
        value: -1500,
        decontaminatedSurfaceArea: 4000,
        siteSurfaceArea: 30000,
      },
      {
        kind: "localAuthorityFinances",
        value: -12000,
        mainImpact: { name: "municipalityExpenses", amount: -42000 },
      },
    ],
    costBenefit: {
      economicBalanceTotal: -900000,
      socioEconomicImpactsTotal: 310000,
      total: -590000,
      breakEven: {
        status: "notCompensatedWithinPeriod",
        headline: "Sur 20 ans",
        title: "Coût de l'opération non compensé",
        body: "Les impacts socio-économiques compenseront le coût de l'opération en 2061.",
      },
      cumulativeBalanceByYear: cumulateOverYears({
        firstYear: 2028,
        yearsCount: 20,
        spentBeforeFirstYear: -2000000,
        total: -590000,
      }),
    },
    byBearer: {
      developer: { name: "Solaire du Berry", amount: -900000 },
      localAuthority: -12000,
      localPeopleOrCompany: 300,
      humanity: 321700,
    },
    detailsByBearer: {
      developer: [
        { name: "siteReinstatement", amount: -300000 },
        { name: "photovoltaicProjectInstallation", amount: -1700000 },
        { name: "projectOperatingExpenses", amount: -500000 },
        { name: "projectOperatingRevenues", amount: 1600000 },
      ],
      localAuthority: [
        { name: "taxesIncome", amount: 30000 },
        { name: "municipalityExpenses", amount: -42000 },
      ],
    },
    // the local authority's largest line is a loss
    avoidedCosts: avoidedCostsCard({
      localAuthorityMainIndirectEconomicImpact: { name: "municipalityExpenses", total: -42000 },
      indirectEconomicImpactsTotal: 310000,
    }),
  },
  siteFeatures: {
    id: "f2a4c6e8-1b35-4d79-8c02-4e6a8c0e2a07",
    nature: "FRICHE",
    fricheActivity: "INDUSTRY",
    isExpressSite: false,
    name: "Friche industrielle des Forges",
    address: "Rue des Forges, 18100 Vierzon",
    ownerName: "Commune de Vierzon",
    surfaceArea: 30000,
    soilsDistribution: {
      IMPERMEABLE_SOILS: 18000,
      BUILDINGS: 6000,
      ARTIFICIAL_GRASS_OR_BUSHES_FILLED: 4000,
      MINERAL_SOIL: 2000,
    },
    contaminatedSurfaceArea: 4000,
    accidents: {},
    expenses: [],
    incomes: [],
  },
  projectFeatures: {
    id: "a9c1e3f5-7b24-4c68-9d03-5f7b9d1f3b08",
    name: "Centrale solaire des Forges",
    isExpress: false,
    developmentPlan: {
      type: "PHOTOVOLTAIC_POWER_PLANT",
      developerName: "Solaire du Berry",
      electricalPowerKWc: 2000,
      surfaceArea: 20000,
      expectedAnnualProduction: 2400,
      contractDuration: 20,
      installationCosts: [{ purpose: "installation_works", amount: 1700000 }],
      installationSchedule: { startDate: "2027-04-01", endDate: "2027-12-15" },
    },
    soilsDistribution: [
      { soilType: "MINERAL_SOIL", surfaceArea: 27500 },
      { soilType: "ARTIFICIAL_GRASS_OR_BUSHES_FILLED", surfaceArea: 2500 },
    ],
    yearlyProjectedExpenses: [],
    yearlyProjectedRevenues: [],
    reinstatementSchedule: { startDate: "2026-09-01", endDate: "2027-03-31" },
    firstYearOfOperation: 2028,
    decontaminatedSoilSurface: 4000,
  },
};

// The least a synthesis holds: a single key figure without its details, two benefits and no
// negative impact, no works schedule, no first year of operation, and a long project name on a
// site whose nature has no further detail. The total is positive from the first year.
export const sparseEvaluation: ImpactsSynthesisPdfFixture = {
  synthesis: {
    evaluationPeriodInYears: 20,
    score: {
      letterGrade: "C",
      letterGradeWithModifiers: "C",
      title: "Projet à impact neutre",
      body: "sur différents critères.",
      families: [
        { key: "localAuthorityEconomicScore", letterGrade: "C", letterGradeWithModifiers: "C-" },
        { key: "fullTimeJobsScore", letterGrade: "C", letterGradeWithModifiers: "C" },
        { key: "localPeopleQualityOfLifeScore", letterGrade: "C", letterGradeWithModifiers: "C" },
        { key: "environmentScore", letterGrade: "C", letterGradeWithModifiers: "C+" },
      ],
    },
    keyFigures: [{ kind: "greenSoilsSurface", value: 25000 }],
    costBenefit: {
      economicBalanceTotal: 40000,
      socioEconomicImpactsTotal: 25000,
      total: 65000,
      breakEven: {
        status: "positiveFromFirstYear",
        year: 2026,
        headline: "En 2026",
        title: "Bilan de l'opération positif",
        body: "La somme du bilan économique et des impacts socio-économiques est positive dès 2026.",
      },
      cumulativeBalanceByYear: cumulateOverYears({
        firstYear: 2026,
        yearsCount: 20,
        spentBeforeFirstYear: 40000,
        total: 65000,
      }),
    },
    byBearer: {
      developer: { amount: 40000 },
      localAuthority: 0,
      localPeopleOrCompany: 25000,
      humanity: 0,
    },
    detailsByBearer: {
      developer: [{ name: "financialAssistanceRevenues", amount: 40000 }],
      localAuthority: [],
    },
    // no impact for the local authority: the app falls back on the socio-economic total
    avoidedCosts: avoidedCostsCard({
      localAuthorityMainIndirectEconomicImpact: undefined,
      indirectEconomicImpactsTotal: 25000,
    }),
  },
  siteFeatures: {
    id: "d3f6a8b0-4c57-4e91-8a24-8f6c3d5e7a05",
    nature: "URBAN_ZONE",
    isExpressSite: false,
    name: "Ancienne zone d'activités des Trois Rivières",
    address: "",
    ownerName: "Communauté d'agglomération",
    surfaceArea: 25000,
    soilsDistribution: { IMPERMEABLE_SOILS: 25000 },
    expenses: [],
    incomes: [],
  },
  projectFeatures: {
    id: "e5a7b9c1-6d68-4fa2-9b35-9a7d4e6f8b06",
    name: "Renaturation et création d'un parc urbain sur l'ancienne zone d'activités des Trois Rivières",
    isExpress: false,
    developmentPlan: {
      type: "URBAN_PROJECT",
      buildingsFloorAreaDistribution: {},
      installationCosts: [],
    },
    soilsDistribution: [
      {
        soilType: "ARTIFICIAL_GRASS_OR_BUSHES_FILLED",
        spaceCategory: "PUBLIC_GREEN_SPACE",
        surfaceArea: 25000,
      },
    ],
    yearlyProjectedExpenses: [],
    yearlyProjectedRevenues: [],
  },
};

// The most a page 1 has to hold: a 40-character project name (the longest still printed in the
// large title size), a long site name and address, three key figures each with its sentence
// (the local authority's on three lines: the cards of the row all take the height of the
// tallest), a polluted friche and a photovoltaic plant whose rows have the longest labels.
// The evaluation is the one of the Forges friche, its local authority losing more.
const forges = photovoltaicProjectOnIndustrialFriche;
const longestSummaryPage: ImpactsSynthesisPdfFixture = {
  synthesis: {
    ...forges.synthesis,
    keyFigures: [
      {
        kind: "fullTimeJobs",
        value: 6.5,
        operationsFullTimeJobs: 4.5,
        siteStatuQuoFullTimeJobs: 2.5,
      },
      {
        kind: "greenSoilsSurface",
        value: -1500,
        decontaminatedSurfaceArea: 4000,
        siteSurfaceArea: 30000,
      },
      {
        kind: "localAuthorityFinances",
        value: -112000,
        mainImpact: { name: "municipalityExpenses", amount: -242000 },
      },
    ],
    byBearer: {
      ...forges.synthesis.byBearer,
      localAuthority: -112000,
      humanity: 421700,
    },
    detailsByBearer: {
      ...forges.synthesis.detailsByBearer,
      localAuthority: [
        { name: "taxesIncome", amount: 130000 },
        { name: "municipalityExpenses", amount: -242000 },
      ],
    },
    avoidedCosts: avoidedCostsCard({
      localAuthorityMainIndirectEconomicImpact: { name: "municipalityExpenses", total: -242000 },
      indirectEconomicImpactsTotal: 310000,
    }),
  },
  siteFeatures: {
    ...forges.siteFeatures,
    name: "Ancienne friche industrielle des Forges et Aciéries du Berry",
    address: "Zone industrielle des Forges, 12 rue des Hauts-Fourneaux, 18100 Vierzon",
  },
  projectFeatures: {
    ...forges.projectFeatures,
    name: "Centrale solaire des Forges, Vierzon-Sud",
  },
};

// The most a page 2 has to hold: every line of the app's "Bilan de l'opération" chart and every
// category of the local authority's impacts, the one with the longest label included. The
// evaluation is the one of "Quartier de la gare", with the same totals.
const longestCostBenefitPage: ImpactsSynthesisPdfFixture = {
  ...urbanProjectOnRailwayFriche,
  synthesis: {
    ...urbanProjectOnRailwayFriche.synthesis,
    detailsByBearer: {
      developer: [
        { name: "realEstateAcquisition", amount: -162000 },
        { name: "siteReinstatement", amount: -250000 },
        { name: "urbanProjectInstallation", amount: -189999 },
        { name: "projectBuildingsInstallation", amount: -1200000 },
        { name: "financialAssistanceRevenues", amount: 300000 },
        { name: "projectOperatingExpenses", amount: -60000 },
        { name: "projectOperatingRevenues", amount: 1210000 },
      ],
      localAuthority: [
        { name: "taxesIncome", amount: 246909 },
        { name: "fricheCosts", amount: 12000 },
        { name: "rentalIncome", amount: 6000 },
        { name: "operatingEconomicBalance", amount: 2000 },
        { name: "municipalityExpenses", amount: -195786 },
      ],
    },
  },
};

export const impactsSynthesisPdfFixtures = {
  urbanProjectOnRailwayFriche,
  photovoltaicProjectOnFarmland,
  photovoltaicProjectOnIndustrialFriche,
  sparseEvaluation,
  longestSummaryPage,
  longestCostBenefitPage,
};
