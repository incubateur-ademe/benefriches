// Sentences of the PDF synthesis that state a fact about the evaluation: each one is derived from
// the figures, so it stays true whatever the project.
import type { SiteNature } from "shared";

import type {
  ImpactsSynthesis,
  SynthesisKeyFigure,
  SynthesisLocalAuthorityImpactName,
} from "@/features/projects/core/impacts-synthesis/impactsSynthesis.types";

import { getEconomicBalanceImpactLabel } from "../../shared/getImpactLabel";
import { LOCAL_AUTHORITY_IMPACTS_CATEGORIES } from "../../shared/impacts/impactGroupCategory";
import {
  formatCo2Tons,
  formatEuros,
  formatFullTimeJobs,
  formatSurfaceArea,
  formatSurfaceAreaImpact,
  formatThousandEuros,
  lowerFirst,
  withoutLeadingEmoji,
} from "./format";
import { isVisibleInThousands } from "./theme";

const formatYears = (years: number): string => `${years} ${years > 1 ? "ans" : "an"}`;

export const getSummarySubtitle = ({
  siteName,
  siteAddress,
  evaluationPeriodInYears,
  firstYearOfOperation,
}: {
  siteName: string;
  siteAddress: string;
  evaluationPeriodInYears: number;
  firstYearOfOperation?: number;
}): string => {
  const site = siteAddress
    ? `Reconversion du site « ${siteName} » (${siteAddress}).`
    : `Reconversion du site « ${siteName} ».`;
  const period = firstYearOfOperation
    ? `Impacts calculés sur ${formatYears(evaluationPeriodInYears)} à partir de la mise en service (${firstYearOfOperation}).`
    : `Impacts calculés sur ${formatYears(evaluationPeriodInYears)}.`;
  return `${site} ${period}`;
};

// Named as the app's tab: "Analyse coût-bénéfices".
export const getCostBenefitPageTitle = (evaluationPeriodInYears: number): string =>
  `Analyse coût-bénéfices sur ${formatYears(evaluationPeriodInYears)}`;

export const getCostBenefitPageSubtitle = ({
  evaluationPeriodInYears,
  firstYearOfOperation,
}: {
  evaluationPeriodInYears: number;
  firstYearOfOperation?: number;
}): string =>
  firstYearOfOperation
    ? `Tous les montants sont cumulés sur ${formatYears(evaluationPeriodInYears)} à partir de la mise en service (${firstYearOfOperation}), arrondis au millier d'euros.`
    : `Tous les montants sont cumulés sur ${formatYears(evaluationPeriodInYears)} et arrondis au millier d'euros.`;

// Where to find the full evaluation, and what the watermark of a demo evaluation means in words;
// the scope and the nature of the figures are in the subtitle and the footer.
export const getReadingNote = ({ isDemo }: { isDemo: boolean }): string =>
  [
    isDemo ? "Évaluation générée à partir de valeurs par défaut." : undefined,
    "L'évaluation complète, ses hypothèses et le détail des calculs sont dans Bénéfriches.",
  ]
    .filter(Boolean)
    .join(" ");

export const getKeyFiguresTitle = (count: number): string => {
  switch (count) {
    case 1:
      return "Un chiffre à retenir";
    case 2:
      return "Deux chiffres à retenir";
    case 3:
      return "Trois chiffres à retenir";
    default:
      return "Chiffres à retenir";
  }
};

type KeyFigureContent = {
  // the signed amount, for the colour of the figure
  amount: number;
  figure: string;
  title: string;
  sentence?: string;
};

// figures are printed with one decimal at most: compare them as printed
const toOneDecimal = (value: number): number => Math.round(value * 10) / 10;

const getFullTimeJobsSentence = (
  keyFigure: Extract<SynthesisKeyFigure, { kind: "fullTimeJobs" }>,
): string | undefined => {
  const { value, operationsFullTimeJobs = 0, siteStatuQuoFullTimeJobs = 0 } = keyFigure;
  const operations = formatFullTimeJobs(operationsFullTimeJobs, { withSign: false });
  const statuQuo = formatFullTimeJobs(siteStatuQuoFullTimeJobs, { withSign: false });
  const hasJobsWithoutProject = toOneDecimal(siteStatuQuoFullTimeJobs) > 0;
  // "dont" names a part of the jobs gained: never for a loss, never more than the whole
  const operationsArePartOfTheGain =
    toOneDecimal(operationsFullTimeJobs) > 0 &&
    toOneDecimal(operationsFullTimeJobs) <= toOneDecimal(value);

  if (operationsArePartOfTheGain) {
    return hasJobsWithoutProject
      ? `Dont ${operations} pour l'exploitation du site, contre ${statuQuo} sans le projet.`
      : `Dont ${operations} pour l'exploitation du site.`;
  }
  return hasJobsWithoutProject ? `Le site compte ${statuQuo} ETP aujourd'hui.` : undefined;
};

const getGreenSoilsSentence = (
  keyFigure: Extract<SynthesisKeyFigure, { kind: "greenSoilsSurface" }>,
  siteNature: SiteNature,
): string | undefined => {
  const site = siteNature === "FRICHE" ? "de la friche" : "du site";
  const decontaminated = keyFigure.decontaminatedSurfaceArea
    ? formatSurfaceArea(keyFigure.decontaminatedSurfaceArea)
    : undefined;
  const siteSurface = keyFigure.siteSurfaceArea
    ? formatSurfaceArea(keyFigure.siteSurfaceArea)
    : undefined;

  // "Et …" adds to a gain; after a loss the decontamination stands on its own
  const and = keyFigure.value > 0 ? "Et " : "";
  if (decontaminated && siteSurface) {
    return `${and}${decontaminated} de sols dépollués sur les ${siteSurface} ${site}.`;
  }
  if (decontaminated) return `${and}${decontaminated} de sols dépollués.`;
  if (siteSurface) return `Sur les ${siteSurface} ${site}.`;
  return undefined;
};

// The names the app gives these impacts in its avoided-costs analysis, after "de".
const LOCAL_AUTHORITY_IMPACT_LABELS: Record<SynthesisLocalAuthorityImpactName, string> = {
  taxesIncome: "recettes fiscales",
  municipalityExpenses: "dépenses communales",
  rentalIncome: "revenus locatifs",
  operatingEconomicBalance: "bénéfice d'exploitation",
  fricheCosts: "dépenses liées à la friche",
};

// Relates the net total to the Aperçu card, which shows the main impact alone: "Dont +246 909 €
// de recettes fiscales et -175 786 € d'autres impacts". The two parts add up to the figure.
const getLocalAuthorityFinancesSentence = (
  keyFigure: Extract<SynthesisKeyFigure, { kind: "localAuthorityFinances" }>,
): string | undefined => {
  const { mainImpact, value } = keyFigure;
  if (!mainImpact) return undefined;

  const label = LOCAL_AUTHORITY_IMPACT_LABELS[mainImpact.name];
  const otherImpacts = value - mainImpact.amount;
  if (Math.round(otherImpacts) === 0) return `Il s'agit uniquement de ${label}.`;
  return `Dont ${formatEuros(mainImpact.amount)} de ${label} et ${formatEuros(otherImpacts)} d'autres impacts.`;
};

export const getKeyFigureContent = (
  keyFigure: SynthesisKeyFigure,
  siteNature: SiteNature,
): KeyFigureContent => {
  switch (keyFigure.kind) {
    case "fullTimeJobs":
      return {
        amount: keyFigure.value,
        figure: `${formatFullTimeJobs(keyFigure.value)} ETP`,
        title: keyFigure.value < 0 ? "Emplois en moins" : "Emplois mobilisés",
        sentence: getFullTimeJobsSentence(keyFigure),
      };
    case "greenSoilsSurface":
      return {
        amount: keyFigure.value,
        figure: formatSurfaceAreaImpact(keyFigure.value),
        title: keyFigure.value < 0 ? "De sols végétalisés en moins" : "De sols végétalisés",
        sentence: getGreenSoilsSentence(keyFigure, siteNature),
      };
    case "co2eq":
      return {
        amount: keyFigure.value,
        figure: formatCo2Tons(keyFigure.value),
        title: keyFigure.value < 0 ? "De CO2-eq émis ou déstocké" : "De CO2-eq stocké ou évité",
      };
    case "localAuthorityFinances":
      return {
        amount: keyFigure.value,
        figure: formatEuros(keyFigure.value),
        title: "Pour la collectivité locale",
        sentence: getLocalAuthorityFinancesSentence(keyFigure),
      };
  }
};

type CostBenefit = ImpactsSynthesis["costBenefit"];

export const getBreakEvenPointLabel = (year: number): string => `Coût compensé en ${year}`;

// "-206 k€ en 2078": the sub-heading of the curve says what the amount is.
export const getFinalBalanceLabel = ({ year, amount }: { year: number; amount: number }): string =>
  `${formatThousandEuros(amount)} en ${year}`;

type BearerKey = keyof ImpactsSynthesis["byBearer"];

const BEARERS: Record<BearerKey, { label: string; inSentence: string; shortLabel: string }> = {
  developer: { label: "Aménageur", inSentence: "l'aménageur", shortLabel: "aménageur" },
  localAuthority: {
    label: "Collectivité locale",
    inSentence: "la collectivité locale",
    shortLabel: "collectivité",
  },
  localPeopleOrCompany: {
    label: "Riverains",
    inSentence: "les riverains",
    shortLabel: "riverains",
  },
  humanity: {
    label: "Société française et mondiale",
    inSentence: "la société française et mondiale",
    shortLabel: "société",
  },
};

// The captions of the cost-benefit equation: "Bilan de l'opération + Impacts socio-économiques =
// Total coût-bénéfices".

// The economic balance is the developer's, as the app's cost-benefit tab says ("Pour l'aménageur.").
export const ECONOMIC_BALANCE_CAPTION = `pour ${BEARERS.developer.inSentence}`;

const SOCIO_ECONOMIC_BEARERS = ["localAuthority", "localPeopleOrCompany", "humanity"] as const;

// "collectivité, riverains, société": those whose total prints as something other than 0 k€, in
// the app's order.
export const getSocioEconomicImpactsCaption = (
  byBearer: ImpactsSynthesis["byBearer"],
): string | undefined => {
  const names = SOCIO_ECONOMIC_BEARERS.filter((key) => isVisibleInThousands(byBearer[key])).map(
    (key) => BEARERS[key].shortLabel,
  );
  return names.length > 0 ? names.join(", ") : undefined;
};

// The break-even card of the Synthèse tab in a few words, from the year and the headline it
// carries: "coût compensé en 2042, en 15 ans", "positif dès 2026", "coût non compensé sur 50 ans".
export const getBreakEvenCaption = ({
  status,
  year,
  headline,
}: CostBenefit["breakEven"]): string => {
  switch (status) {
    case "compensated":
      return year === undefined
        ? `coût compensé ${lowerFirst(headline)}`
        : `coût compensé en ${year}, ${lowerFirst(headline)}`;
    case "positiveFromFirstYear":
      return year === undefined ? `positif ${lowerFirst(headline)}` : `positif dès ${year}`;
    case "notCompensatedWithinPeriod":
      return `coût non compensé ${lowerFirst(headline)}`;
  }
};

export type ActorChartRow = {
  label: string;
  amount: number;
  // an actor's total, or one of the lines that make it up
  level: "total" | "detail";
};

// The lines behind a total, even a single one: it names what the total is made of.
const detailRows = (lines: { label: string; amount: number }[]): ActorChartRow[] =>
  lines.map((line) => ({ ...line, level: "detail" }));

// The rows of the "Répartition des coûts et bénéfices par acteur" chart: each actor's total, in
// the order of the app's cost-benefit tab, the developer's and the local authority's followed by
// the bars of their charts in that tab, with the same labels.
export const getActorChartRows = ({
  byBearer,
  detailsByBearer,
}: Pick<ImpactsSynthesis, "byBearer" | "detailsByBearer">): ActorChartRow[][] => [
  [
    {
      label: `${BEARERS.developer.label} · bilan de l'opération`,
      amount: byBearer.developer.amount,
      level: "total",
    },
    ...detailRows(
      detailsByBearer.developer.map(({ name, amount }) => ({
        label: withoutLeadingEmoji(getEconomicBalanceImpactLabel(name)),
        amount,
      })),
    ),
  ],
  [
    {
      label: BEARERS.localAuthority.label,
      amount: byBearer.localAuthority,
      level: "total",
    },
    ...detailRows(
      detailsByBearer.localAuthority.map(({ name, amount }) => ({
        label: withoutLeadingEmoji(LOCAL_AUTHORITY_IMPACTS_CATEGORIES[name].label),
        amount,
      })),
    ),
  ],
  [
    {
      label: BEARERS.localPeopleOrCompany.label,
      amount: byBearer.localPeopleOrCompany,
      level: "total",
    },
  ],
  [{ label: BEARERS.humanity.label, amount: byBearer.humanity, level: "total" }],
];
