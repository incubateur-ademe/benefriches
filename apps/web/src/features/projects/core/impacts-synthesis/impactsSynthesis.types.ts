import type {
  AvoidedCostsAnalysisData,
  BreakEvenHorizon,
  LetterGrade,
  LetterGradeWithModifier,
} from "shared";

import type { DevelopmentScoreFamilyKey } from "../developmentScoreFamilies";
import type { EconomicBalanceMainImpactKeyName } from "../projectImpactsEconomicBalance";

// Impact figures shown in the two-page PDF synthesis ("Synthèse de l'évaluation").
// Amounts are in euros, cumulated over the evaluation period. Impact labels and number
// formatting belong to the view; the only copy carried here is the score, break-even and avoided-costs
// card content, taken as is from the shared card builders so the PDF says what the app says.

export type SynthesisLocalAuthorityImpactName = NonNullable<
  AvoidedCostsAnalysisData["localAuthorityMainIndirectEconomicImpact"]
>["name"];

type SynthesisScoreFamily = {
  key: DevelopmentScoreFamilyKey;
  letterGrade: LetterGrade;
  letterGradeWithModifiers: LetterGradeWithModifier;
};

// One figure per quantified score family. A figure whose displayed value would round to zero
// is not part of the list. Optional fields feed the sentence under the figure; the view leaves
// out what is missing.
export type SynthesisKeyFigure =
  | {
      kind: "fullTimeJobs";
      // full-time equivalent jobs, project compared with the site left as is (can be negative)
      value: number;
      operationsFullTimeJobs?: number;
      siteStatuQuoFullTimeJobs?: number;
    }
  | {
      kind: "greenSoilsSurface";
      // square meters of vegetated permeable soils gained or lost
      value: number;
      decontaminatedSurfaceArea?: number;
      siteSurfaceArea?: number;
    }
  | {
      kind: "co2eq";
      // tonnes of CO2-eq stored or avoided (negative: emitted or released)
      value: number;
    }
  | {
      kind: "localAuthorityFinances";
      // socio-economic impacts total for the local authority
      value: number;
      // the local authority's largest impact by category, the one the Aperçu's avoided-costs
      // card shows ("Gains pour la collectivité"); the rest of the total is the other impacts
      mainImpact?: { name: SynthesisLocalAuthorityImpactName; amount: number };
    };

// A bar of the app's "Bilan de l'opération" chart: a main line of the economic balance.
type SynthesisEconomicBalanceLine = {
  name: EconomicBalanceMainImpactKeyName;
  amount: number;
};

// A bar of the app's chart of the local authority's impacts: the total of one category.
export type SynthesisLocalAuthorityLine = {
  name: SynthesisLocalAuthorityImpactName;
  amount: number;
};

export type ImpactsSynthesis = {
  evaluationPeriodInYears: number;
  score: {
    letterGrade: LetterGrade;
    letterGradeWithModifiers: LetterGradeWithModifier;
    // from getDevelopmentScoreCardContent
    title: string;
    body: string;
    // in DEVELOPMENT_SCORE_FAMILY_KEYS order, not sorted by grade
    families: SynthesisScoreFamily[];
  };
  // at most 3
  keyFigures: SynthesisKeyFigure[];
  costBenefit: {
    economicBalanceTotal: number;
    socioEconomicImpactsTotal: number;
    // economicBalanceTotal + socioEconomicImpactsTotal
    total: number;
    breakEven: {
      status: BreakEvenHorizon["status"];
      // first projection year whose cumulated total is positive, when within the period
      year?: number;
      // from getBreakEvenCardContent
      headline: string;
      title?: string;
      body: string;
    };
    // cumulated total (economic balance + socio-economic impacts) at each projection year, in
    // chronological order; the last point equals `total`. Same series as the app's
    // cost-benefit curve, on which the break-even year is read.
    cumulativeBalanceByYear: { year: number; amount: number }[];
  };
  byBearer: {
    // economic balance, borne by the project developer
    developer: { name?: string; amount: number };
    localAuthority: number;
    localPeopleOrCompany: number;
    humanity: number;
  };
  // The lines behind two of those totals, as the app's cost-benefit tab charts them, in its
  // order; a line that amounts to nothing is left out. Each list adds up to its total.
  detailsByBearer: {
    developer: SynthesisEconomicBalanceLine[];
    localAuthority: SynthesisLocalAuthorityLine[];
  };
  // Content of the Aperçu tab's avoided-costs card, from getAvoidedCostsAnalysisCardContent.
  avoidedCosts: {
    headline: string;
    title: string;
    body: string;
    // green badge in the app when true, red when false
    isPositive: boolean;
  };
};
