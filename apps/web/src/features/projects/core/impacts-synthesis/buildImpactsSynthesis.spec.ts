import type { GetReconversionProjectImpactsResultDto } from "shared";
import { cropImpactsByEvaluationPeriod } from "shared";

import { photovoltaicProjectOnFricheEvaluation } from "./__tests__/photovoltaicProjectOnFriche.fixture";
import { railwayFricheUrbanProjectEvaluation } from "./__tests__/railwayFricheUrbanProject.fixture";
import { urbanProjectWithSiteResaleEvaluation } from "./__tests__/urbanProjectWithSiteResale.fixture";
import { buildImpactsSynthesis } from "./buildImpactsSynthesis";

type Impacts = GetReconversionProjectImpactsResultDto["impacts"];

// The fixtures come out of the shared impacts computation, so their amounts are not round:
// expected amounts are given to the nearest unit.
const about = (amount: number): number => expect.closeTo(amount, 0) as number;

// What the web app does: the API result, cropped to the evaluation period.
const buildSynthesisOver = (
  evaluationPeriodInYears: number,
  { impacts, contextData, developmentScore }: GetReconversionProjectImpactsResultDto,
) =>
  buildImpactsSynthesis({
    impacts: cropImpactsByEvaluationPeriod(impacts, evaluationPeriodInYears),
    contextData,
    developmentScore,
    evaluationPeriodInYears,
  });

const sumAmounts = (lines: { amount: number }[]): number =>
  lines.reduce((total, { amount }) => total + amount, 0);

const withProjectImpactsMetrics = (
  impacts: Impacts,
  projectImpactsMetrics: Impacts["reconversionImpactsBreakdown"]["projectIndirectImpactMetrics"],
): Impacts => ({
  ...impacts,
  aggregatedReconversionImpacts: {
    ...impacts.aggregatedReconversionImpacts,
    impactsMetrics: projectImpactsMetrics,
  },
  reconversionImpactsBreakdown: {
    ...impacts.reconversionImpactsBreakdown,
    projectIndirectImpactMetrics: projectImpactsMetrics,
  },
});

const withFamilyGradePoints = (gradePoints: {
  localPeopleQualityOfLifeScore: number;
  fullTimeJobsScore: number;
  environmentScore: number;
  localAuthorityEconomicScore: number;
}) => {
  const { developmentScore } = railwayFricheUrbanProjectEvaluation;
  const { details } = developmentScore;
  return {
    ...developmentScore,
    details: {
      localPeopleQualityOfLifeScore: {
        ...details.localPeopleQualityOfLifeScore,
        score: {
          ...details.localPeopleQualityOfLifeScore.score,
          gradePoints: gradePoints.localPeopleQualityOfLifeScore,
        },
      },
      fullTimeJobsScore: {
        ...details.fullTimeJobsScore,
        score: { ...details.fullTimeJobsScore.score, gradePoints: gradePoints.fullTimeJobsScore },
      },
      environmentScore: {
        ...details.environmentScore,
        score: { ...details.environmentScore.score, gradePoints: gradePoints.environmentScore },
      },
      localAuthorityEconomicScore: {
        ...details.localAuthorityEconomicScore,
        score: {
          ...details.localAuthorityEconomicScore.score,
          gradePoints: gradePoints.localAuthorityEconomicScore,
        },
      },
    },
  };
};

describe("buildImpactsSynthesis", () => {
  it("summarises the evaluation of an urban project on a railway friche over 50 years", () => {
    const synthesis = buildSynthesisOver(50, railwayFricheUrbanProjectEvaluation);

    expect(synthesis).toEqual({
      evaluationPeriodInYears: 50,
      score: {
        letterGrade: "B",
        letterGradeWithModifiers: "B+",
        title: "Projet à impact positif",
        body: "Notamment sur les finances publiques, l'emploi, la qualité de vie des riverains et l'environnement.",
        families: [
          { key: "localAuthorityEconomicScore", letterGrade: "B", letterGradeWithModifiers: "B" },
          { key: "fullTimeJobsScore", letterGrade: "B", letterGradeWithModifiers: "B" },
          { key: "localPeopleQualityOfLifeScore", letterGrade: "A", letterGradeWithModifiers: "A" },
          { key: "environmentScore", letterGrade: "B", letterGradeWithModifiers: "B" },
        ],
      },
      keyFigures: [
        {
          kind: "fullTimeJobs",
          value: 21.7,
          operationsFullTimeJobs: 21.7,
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
          value: about(1123306),
          // the tax revenue the Aperçu card shows; the roads and utilities maintenance is in the rest
          mainImpact: { name: "taxesIncome", amount: about(1299092) },
        },
      ],
      costBenefit: {
        economicBalanceTotal: -351999,
        socioEconomicImpactsTotal: about(1129153),
        total: about(777154),
        breakEven: {
          status: "compensated",
          headline: "En 8 ans",
          title: "Coût de l'opération compensé",
          body: "Les impacts socio-économiques compenseront le coût de l'opération en 2037.",
          year: 2037,
        },
        // the amounts of the curve are checked on shorter periods and by the invariants below
        cumulativeBalanceByYear: Array.from({ length: 50 }, (_, index) => ({
          year: 2029 + index,
          amount: expect.any(Number) as number,
        })),
      },
      byBearer: {
        developer: { name: "Anjou Aménagement", amount: -351999 },
        localAuthority: about(1123306),
        localPeopleOrCompany: about(4490),
        humanity: about(1357),
      },
      detailsByBearer: {
        // the site purchase, then the development works
        developer: [
          { name: "realEstateAcquisition", amount: -162000 },
          { name: "urbanProjectInstallation", amount: -189999 },
        ],
        // the taxes on the new houses and companies, the roads and utilities maintenance
        localAuthority: [
          { name: "taxesIncome", amount: about(1299092) },
          { name: "municipalityExpenses", amount: about(-175786) },
        ],
      },
      avoidedCosts: {
        headline: "+1\u202f299\u202f092\u00a0€",
        title: "Gains pour la collectivité",
        body: "grâce aux recettes fiscales supplémentaires",
        isPositive: true,
      },
    });
  });

  describe("score families", () => {
    it("keeps the families in the order of the score page, whatever their grades", () => {
      const { impacts, contextData } = railwayFricheUrbanProjectEvaluation;

      const synthesis = buildImpactsSynthesis({
        impacts,
        contextData,
        developmentScore: withFamilyGradePoints({
          localPeopleQualityOfLifeScore: 30,
          fullTimeJobsScore: 50,
          environmentScore: 90,
          localAuthorityEconomicScore: 70,
        }),
        evaluationPeriodInYears: 50,
      });

      expect(synthesis.score.families.map(({ key }) => key)).toEqual([
        "localAuthorityEconomicScore",
        "fullTimeJobsScore",
        "localPeopleQualityOfLifeScore",
        "environmentScore",
      ]);
    });
  });

  describe("key figures", () => {
    it("gives the CO2-eq figure for a photovoltaic power plant, even when green soils change", () => {
      // the plant covers 2 000 m² of green soils and avoids 45,18 t of CO2-eq a year
      const synthesis = buildSynthesisOver(30, photovoltaicProjectOnFricheEvaluation);

      expect(synthesis.keyFigures).toEqual([
        {
          kind: "fullTimeJobs",
          value: expect.closeTo(0.365, 5) as number,
          operationsFullTimeJobs: 0.3,
          siteStatuQuoFullTimeJobs: 0,
        },
        { kind: "co2eq", value: expect.closeTo(1355.4, 5) as number },
        // the municipality owns the friche and no longer pays for its security
        {
          kind: "localAuthorityFinances",
          value: about(222987),
          mainImpact: { name: "fricheCosts", amount: about(222987) },
        },
      ]);
    });

    it("counts jobs and green soils against the site left as is, and gives the main local authority impact", () => {
      // the farm employs 1 person and its 14 000 m² are green soils, 7 000 m² remain
      const synthesis = buildSynthesisOver(50, urbanProjectWithSiteResaleEvaluation);

      expect(synthesis.keyFigures).toEqual([
        {
          kind: "fullTimeJobs",
          value: 20.7,
          operationsFullTimeJobs: 21.7,
          siteStatuQuoFullTimeJobs: 1,
        },
        { kind: "greenSoilsSurface", value: -7000, siteSurfaceArea: 14000 },
        {
          kind: "localAuthorityFinances",
          value: about(1675362),
          mainImpact: { name: "taxesIncome", amount: about(1675998) },
        },
      ]);
    });

    it("falls back to the CO2-eq figure when the green soils of an urban project round to 0 m²", () => {
      const { impacts, contextData, developmentScore } = railwayFricheUrbanProjectEvaluation;

      const synthesis = buildImpactsSynthesis({
        impacts: withProjectImpactsMetrics(impacts, [
          { name: "operationsFullTimeJobs", total: 22 },
          { name: "newPermeableGreenSurface", total: 0.4 },
          { name: "avoidedAirConditioningCo2eqEmissions", total: 3 },
        ]),
        contextData,
        developmentScore,
        evaluationPeriodInYears: 50,
      });

      expect(synthesis.keyFigures[1]).toEqual({ kind: "co2eq", value: 3 });
    });

    it("leaves out the environment figure when green soils and CO2-eq both round to 0", () => {
      const { impacts, contextData, developmentScore } = railwayFricheUrbanProjectEvaluation;

      const synthesis = buildImpactsSynthesis({
        impacts: withProjectImpactsMetrics(impacts, [
          { name: "operationsFullTimeJobs", total: 22 },
          { name: "newPermeableGreenSurface", total: 0.4 },
          { name: "avoidedAirConditioningCo2eqEmissions", total: -0.4 },
        ]),
        contextData,
        developmentScore,
        evaluationPeriodInYears: 50,
      });

      expect(synthesis.keyFigures.map(({ kind }) => kind)).toEqual([
        "fullTimeJobs",
        "localAuthorityFinances",
      ]);
    });

    it("leaves out the jobs figure when it would be displayed as 0,0", () => {
      const { impacts, contextData, developmentScore } = railwayFricheUrbanProjectEvaluation;

      const synthesis = buildImpactsSynthesis({
        impacts: withProjectImpactsMetrics(impacts, [
          { name: "operationsFullTimeJobs", total: -0.04 },
          { name: "newPermeableGreenSurface", total: 6000 },
        ]),
        contextData,
        developmentScore,
        evaluationPeriodInYears: 50,
      });

      expect(synthesis.keyFigures.map(({ kind }) => kind)).toEqual([
        "greenSoilsSurface",
        "localAuthorityFinances",
      ]);
    });

    it("keeps a jobs figure displayed as 0,1", () => {
      const { impacts, contextData, developmentScore } = railwayFricheUrbanProjectEvaluation;

      const synthesis = buildImpactsSynthesis({
        impacts: withProjectImpactsMetrics(impacts, [
          { name: "operationsFullTimeJobs", total: 0.06 },
        ]),
        contextData,
        developmentScore,
        evaluationPeriodInYears: 50,
      });

      expect(synthesis.keyFigures[0]).toEqual({
        kind: "fullTimeJobs",
        value: 0.06,
        operationsFullTimeJobs: 0.06,
        siteStatuQuoFullTimeJobs: 0,
      });
    });

    it("leaves out the local authority figure when it rounds to 0 €", () => {
      const { impacts, contextData, developmentScore } = railwayFricheUrbanProjectEvaluation;

      const synthesis = buildImpactsSynthesis({
        impacts: {
          ...impacts,
          aggregatedReconversionImpacts: {
            ...impacts.aggregatedReconversionImpacts,
            indirectEconomicImpacts: {
              total: 0.4,
              details: [
                {
                  name: "waterRegulation",
                  total: 0.4,
                  detailsByYear: [0.4],
                  cumulativeByYear: [0.4],
                },
              ],
            },
          },
        },
        contextData,
        developmentScore,
        evaluationPeriodInYears: 50,
      });

      expect(synthesis.keyFigures.map(({ kind }) => kind)).toEqual([
        "fullTimeJobs",
        "greenSoilsSurface",
      ]);
    });
  });

  describe("details by bearer", () => {
    it("nets a site purchase and a site resale into the land transaction, as the app's economic balance chart does", () => {
      // bought 200 000 €, sold 1 500 000 €
      const synthesis = buildSynthesisOver(50, urbanProjectWithSiteResaleEvaluation);

      expect(synthesis.detailsByBearer.developer).toEqual([
        { name: "realEstateAcquisition", amount: 1300000 },
        // development works (810 000 €) and technical studies (90 000 €)
        { name: "urbanProjectInstallation", amount: -900000 },
      ]);
    });

    it("groups the local authority's impacts by category, as the app's local authority chart does", () => {
      // the plant ends the friche the municipality was paying to secure
      const synthesis = buildSynthesisOver(30, photovoltaicProjectOnFricheEvaluation);

      expect(synthesis.detailsByBearer.localAuthority).toEqual([
        { name: "fricheCosts", amount: about(222987) },
      ]);
    });

    it("leaves out the lines that amount to nothing", () => {
      const { impacts, contextData, developmentScore } = railwayFricheUrbanProjectEvaluation;

      const synthesis = buildImpactsSynthesis({
        impacts: {
          ...impacts,
          projectEconomicBalance: {
            total: -162000,
            details: [
              { name: "sitePurchase", total: -162000 },
              { name: "projectInstallation", details: "development_works", total: 0 },
            ],
          },
          aggregatedReconversionImpacts: {
            ...impacts.aggregatedReconversionImpacts,
            indirectEconomicImpacts: { total: 0, details: [] },
          },
        },
        contextData,
        developmentScore,
        evaluationPeriodInYears: 50,
      });

      expect(synthesis.detailsByBearer).toEqual({
        developer: [{ name: "realEstateAcquisition", amount: -162000 }],
        localAuthority: [],
      });
    });
  });

  describe("cost-benefit balance", () => {
    it("gives the cumulated total of each year, on which the break-even year is read", () => {
      // 1 000 000 € of installation, then the plant earns more than it costs every year
      const synthesis = buildSynthesisOver(10, photovoltaicProjectOnFricheEvaluation);

      expect(synthesis.costBenefit).toEqual({
        economicBalanceTotal: about(-173121),
        socioEconomicImpactsTotal: about(211736),
        total: about(38616),
        breakEven: {
          status: "compensated",
          year: 2036,
          headline: "En 9 ans",
          title: "Coût de l'opération compensé",
          body: "Les impacts socio-économiques compenseront le coût de l'opération en 2036.",
        },
        cumulativeBalanceByYear: [
          { year: 2027, amount: about(-878344) },
          { year: 2028, amount: about(-761068) },
          { year: 2029, amount: about(-647933) },
          { year: 2030, amount: about(-538706) },
          { year: 2031, amount: about(-433500) },
          { year: 2032, amount: about(-332124) },
          { year: 2033, amount: about(-234397) },
          { year: 2034, amount: about(-140142) },
          { year: 2035, amount: about(-49192) },
          { year: 2036, amount: about(38616) },
        ],
      });
    });

    it("has no break-even year when the cost is compensated after the evaluation period", () => {
      const synthesis = buildSynthesisOver(5, photovoltaicProjectOnFricheEvaluation);

      expect(synthesis.costBenefit.breakEven).toEqual({
        status: "notCompensatedWithinPeriod",
        headline: "Sur 5 ans",
        title: "Coût de l'opération non compensé",
        body: "Les impacts socio-économiques compenseront le coût de l'opération en 2036.",
      });
    });

    it("gives the first year as break-even year when the total is positive from the start", () => {
      const synthesis = buildSynthesisOver(50, urbanProjectWithSiteResaleEvaluation);

      expect(synthesis.costBenefit.breakEven).toEqual({
        status: "positiveFromFirstYear",
        year: 2027,
        headline: "En 2027",
        title: "Bilan de l'opération positif",
        body: "La somme du bilan économique et des impacts socio-économiques est positive dès 2027.",
      });
    });
  });

  describe("avoided costs card", () => {
    // The app builds the card from the impacts cropped to the evaluation period; the variants
    // below change what the cropped computed impacts say about the indirect economic impacts.
    const croppedRailwayImpacts = cropImpactsByEvaluationPeriod(
      railwayFricheUrbanProjectEvaluation.impacts,
      50,
    );
    const buildWithIndirectEconomicImpacts = (
      transform: (
        details: Impacts["aggregatedReconversionImpacts"]["indirectEconomicImpacts"]["details"],
      ) => Impacts["aggregatedReconversionImpacts"]["indirectEconomicImpacts"]["details"],
    ) => {
      const details = transform(
        croppedRailwayImpacts.aggregatedReconversionImpacts.indirectEconomicImpacts.details,
      );
      return buildImpactsSynthesis({
        impacts: {
          ...croppedRailwayImpacts,
          aggregatedReconversionImpacts: {
            ...croppedRailwayImpacts.aggregatedReconversionImpacts,
            indirectEconomicImpacts: {
              details,
              total: details.reduce((sum, { total }) => sum + total, 0),
            },
          },
        },
        contextData: railwayFricheUrbanProjectEvaluation.contextData,
        developmentScore: railwayFricheUrbanProjectEvaluation.developmentScore,
        evaluationPeriodInYears: 50,
      }).avoidedCosts;
    };
    const negated = (
      details: Parameters<Parameters<typeof buildWithIndirectEconomicImpacts>[0]>[0],
    ) => details.map((impact) => ({ ...impact, total: -impact.total }));
    // the only impact of the railway project that is not borne by the local authority
    const onlyLocalPeopleImpact = (
      details: Parameters<Parameters<typeof buildWithIndirectEconomicImpacts>[0]>[0],
    ) => details.filter(({ name }) => name === "avoidedAirConditioningExpenses");

    it("follows the evaluation period, as the app's card does", () => {
      expect(buildSynthesisOver(10, railwayFricheUrbanProjectEvaluation).avoidedCosts).toEqual({
        headline: "+455\u202f272\u00a0€",
        title: "Gains pour la collectivité",
        body: "grâce aux recettes fiscales supplémentaires",
        isPositive: true,
      });
    });

    it("tells the main local authority impact of a photovoltaic project on a friche", () => {
      expect(buildSynthesisOver(50, photovoltaicProjectOnFricheEvaluation).avoidedCosts).toEqual({
        headline: "+270\u202f532\u00a0€",
        title: "Gains pour la collectivité",
        body: "grâce à la reconversion de la friche",
        isPositive: true,
      });
    });

    it("tells a loss when the main local authority impact is negative", () => {
      expect(buildWithIndirectEconomicImpacts(negated)).toEqual({
        headline: "-1\u202f299\u202f092\u00a0€",
        title: "Pertes pour la collectivité",
        body: "à cause d'une perte de recettes fiscales",
        isPositive: false,
      });
    });

    it("falls back on the total of the socio-economic impacts without any local authority impact", () => {
      expect(buildWithIndirectEconomicImpacts(onlyLocalPeopleImpact)).toEqual({
        headline: "+4\u202f490\u00a0€",
        title: "Total des impacts socio-économiques",
        body: "pour la collectivité, les riverains ou l'humanité",
        isPositive: true,
      });
    });

    it("is not positive when the fallback total is negative", () => {
      expect(
        buildWithIndirectEconomicImpacts((details) => negated(onlyLocalPeopleImpact(details))),
      ).toMatchObject({ title: "Total des impacts socio-économiques", isPositive: false });
    });
  });

  // Figures printed side by side in the document must agree with each other, whatever the project.
  const EVALUATIONS = [
    {
      name: "an urban project on a railway friche over 50 years",
      evaluation: railwayFricheUrbanProjectEvaluation,
      evaluationPeriodInYears: 50,
      firstYear: 2029,
    },
    {
      name: "an urban project on a railway friche over 10 years",
      evaluation: railwayFricheUrbanProjectEvaluation,
      evaluationPeriodInYears: 10,
      firstYear: 2029,
    },
    {
      name: "a photovoltaic project with operating revenues over 30 years",
      evaluation: photovoltaicProjectOnFricheEvaluation,
      evaluationPeriodInYears: 30,
      firstYear: 2027,
    },
    {
      name: "a photovoltaic project with operating revenues over 5 years",
      evaluation: photovoltaicProjectOnFricheEvaluation,
      evaluationPeriodInYears: 5,
      firstYear: 2027,
    },
    {
      name: "an urban project with a site purchase and a resale over 50 years",
      evaluation: urbanProjectWithSiteResaleEvaluation,
      evaluationPeriodInYears: 50,
      firstYear: 2027,
    },
    {
      name: "an urban project with a site purchase and a resale over 20 years",
      evaluation: urbanProjectWithSiteResaleEvaluation,
      evaluationPeriodInYears: 20,
      firstYear: 2027,
    },
  ];

  for (const { name, evaluation, evaluationPeriodInYears, firstYear } of EVALUATIONS) {
    describe(`for ${name}`, () => {
      it("draws one point per year of the evaluation period", () => {
        const synthesis = buildSynthesisOver(evaluationPeriodInYears, evaluation);

        expect(synthesis.costBenefit.cumulativeBalanceByYear.map(({ year }) => year)).toEqual(
          Array.from({ length: evaluationPeriodInYears }, (_, index) => firstYear + index),
        );
      });

      it("ends the cumulated curve on the cost-benefit total", () => {
        const { costBenefit } = buildSynthesisOver(evaluationPeriodInYears, evaluation);

        expect(costBenefit.cumulativeBalanceByYear.at(-1)?.amount).toBeCloseTo(
          costBenefit.total,
          4,
        );
      });

      it("details the developer's and the local authority's totals with lines that add up to them", () => {
        const { detailsByBearer, byBearer } = buildSynthesisOver(
          evaluationPeriodInYears,
          evaluation,
        );

        expect({
          developer: sumAmounts(detailsByBearer.developer),
          localAuthority: sumAmounts(detailsByBearer.localAuthority),
        }).toEqual({
          developer: expect.closeTo(byBearer.developer.amount, 4) as number,
          localAuthority: expect.closeTo(byBearer.localAuthority, 4) as number,
        });
      });

      it("shares the cost-benefit total between the developer and the three bearers", () => {
        const { byBearer, costBenefit } = buildSynthesisOver(evaluationPeriodInYears, evaluation);

        expect(
          byBearer.developer.amount +
            byBearer.localAuthority +
            byBearer.localPeopleOrCompany +
            byBearer.humanity,
        ).toBeCloseTo(costBenefit.total, 4);
      });

      it("has for break-even year the first year of the curve at or above zero, if any", () => {
        const { breakEven, cumulativeBalanceByYear } = buildSynthesisOver(
          evaluationPeriodInYears,
          evaluation,
        ).costBenefit;

        expect(breakEven.year).toEqual(
          cumulativeBalanceByYear.find(({ amount }) => amount >= 0)?.year,
        );
      });
    });
  }
});
