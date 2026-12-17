import type { ReactElement } from "react";

import type { SynthesisKeyFigure } from "@/features/projects/core/impacts-synthesis/impactsSynthesis.types";

import ImpactsSynthesisPdfDocument from "./ImpactsSynthesisPdfDocument";
import {
  impactsSynthesisPdfFixtures,
  photovoltaicProjectOnFarmland,
  photovoltaicProjectOnIndustrialFriche,
  sparseEvaluation,
  urbanProjectOnRailwayFriche,
} from "./__tests__/impactsSynthesisPdf.fixture";
import {
  getPdfDocumentProps,
  getPdfPagesImages,
  getPdfPagesLinks,
  getPdfPagesProps,
  getPdfPagesShapes,
  getPdfPagesTexts,
  getPdfTextBackgrounds,
  getPdfTextColors,
  getPdfTexts,
} from "./__tests__/pdfTree";

const FOOTER =
  "Chiffres estimatifs, calculés par Bénéfriches à partir des données saisies et de ratios nationaux.";
const READING_NOTE =
  "L'évaluation complète, ses hypothèses et le détail des calculs sont dans Bénéfriches.";
const DEFAULT_TEXT_COLOR = "#161616";
const GREEN = "#18753c";
const RED = "#ce0500";
const WHITE = "#ffffff";
// the app's DSFR icons, and the colours of the summary cards of its Aperçu tab
const WARNING_ICON =
  "m12.866 3 9.526 16.5a1 1 0 0 1-.866 1.5H2.474a1 1 0 0 1-.866-1.5L11.134 3a1 1 0 0 1 1.732 0ZM11 16v2h2v-2h-2Zm0-7v5h2V9h-2Z";
const CHECK_ICON =
  "M12 22C6.477 22 2 17.523 2 12S6.477 2 12 2s10 4.477 10 10-4.477 10-10 10zm-.997-6 7.07-7.071-1.414-1.414-5.656 5.657-2.829-2.829-1.414 1.414L11.003 16z";
const ICON_BLUE = "#22afe5";
const BREAK_EVEN_BADGE_BLUE = "#daf2fb";
const GAIN_BADGE_GREEN = "#b8fec9";
const LOSS_BADGE_RED = "#ffe9e9";
const ADEME_LOGO = "/img/logos/logo-ademe.png";
const BENEFRICHES_LOGO = "/img/logos/logo-benefriches.png";
const SITE_MAP = {
  imageDataUrl: "data:image/png;base64,iVBORw0KGgo=",
  attribution: "© OpenStreetMap",
  attributionUrl: "https://www.openstreetmap.org/copyright",
};

// The texts from `first` up to, not including, `next`.
const between = (texts: string[], first: string, next: string): string[] =>
  texts.slice(texts.indexOf(first), texts.indexOf(next));

// The texts of the equation strip, from the economic balance's label to the curve's sub-heading.
const getEquationTexts = (document: ReactElement): string[] => {
  const [, costBenefitPage = []] = getPdfPagesTexts(document);
  return between(costBenefitPage, "Bilan de l'opération", "Évolution de la balance coût-bénéfices");
};

// The texts of the per-actor chart, from its heading to the reading note.
const getActorChartTexts = (document: ReactElement): string[] => {
  const [, costBenefitPage = []] = getPdfPagesTexts(document);
  return between(costBenefitPage, "Répartition des coûts et bénéfices par acteur", READING_NOTE);
};

describe("ImpactsSynthesisPdfDocument", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 8));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("document", () => {
    it("is made of exactly two A4 pages that never wrap onto another one", () => {
      const document = <ImpactsSynthesisPdfDocument {...urbanProjectOnRailwayFriche} />;

      const pages = getPdfPagesProps(document).map(({ size, wrap }) => ({ size, wrap }));

      expect(pages).toEqual([
        { size: "A4", wrap: false },
        { size: "A4", wrap: false },
      ]);
    });

    it("is titled after the project with the export date in French day/month order", () => {
      vi.setSystemTime(new Date(2027, 0, 5));
      const document = <ImpactsSynthesisPdfDocument {...urbanProjectOnRailwayFriche} />;

      const { title, author, language } = getPdfDocumentProps(document) ?? {};

      expect({ title, author, language }).toEqual({
        title: "Synthèse Bénéfriches - Projet Quartier de la gare - 05/01/2027",
        author: "Bénéfriches - ADEME",
        language: "fr",
      });
    });

    it("prints the export date in French day/month order on the first page", () => {
      vi.setSystemTime(new Date(2027, 0, 5));
      const document = <ImpactsSynthesisPdfDocument {...urbanProjectOnRailwayFriche} />;

      const texts = getPdfTexts(document);

      expect(texts).toContain("Synthèse de l'évaluation · exportée le 05/01/2027");
    });
  });

  describe("urban project on a friche whose cost is not compensated", () => {
    it("prints the summary page with exact euro amounts", () => {
      const document = <ImpactsSynthesisPdfDocument {...urbanProjectOnRailwayFriche} />;

      const [summaryPage] = getPdfPagesTexts(document);

      expect(summaryPage).toEqual([
        "République",
        "Française",
        "Synthèse de l'évaluation · exportée le 08/12/2026",
        "Évaluation des impacts du projet",
        "Quartier de la gare",
        "Reconversion du site « Friche ferroviaire de Segré » (Segré-en-Anjou Bleu). Impacts calculés sur 50 ans à partir de la mise en service (2029).",
        "Score d'impact",
        "B",
        "Projet à impact positif",
        "Notamment sur l'emploi, la qualité de vie des riverains et l'environnement.",
        "A",
        "B",
        "C",
        "D",
        "E",
        "Finances de la collectivité locale",
        "Le projet a un impact économique neutre pour la collectivité",
        "C",
        "Emploi",
        "Le projet crée des emplois",
        "B",
        "Qualité de vie des riverains",
        "Le projet améliore le quotidien de nombreuses personnes",
        "A",
        "Environnement",
        "Le projet préserve ou améliore l'environnement",
        "B-",
        "Sur 50 ans",
        "Coût de l'opération non compensé",
        "Les impacts socio-économiques ne compenseront pas le coût de l'opération.",
        "+246 909 €",
        "Gains pour la collectivité",
        "grâce aux recettes fiscales supplémentaires",
        "Trois chiffres à retenir",
        "+22,1 ETP",
        "Emplois mobilisés",
        "Dont 22 pour l'exploitation du site.",
        "+6 000 m²",
        "De sols végétalisés",
        "Et 3 000 m² de sols dépollués sur les 10 000 m² de la friche.",
        "+71 123 €",
        "Pour la collectivité locale",
        "Dont +246 909 € de recettes fiscales et -175 786 € d'autres impacts.",
        "Fiche d'identité",
        "Le site aujourd'hui",
        "Nature",
        "Friche ferroviaire",
        "Superficie",
        "10 000 m²",
        "Bâtiments",
        "5 000 m²",
        "Sols perméables minéraux",
        "5 000 m²",
        "Pollution",
        "Non déclarée",
        "Le projet",
        "Type",
        "Projet urbain",
        "Logements",
        "3 000 m²",
        "Commerce de proximité",
        "500 m²",
        "Espaces verts publics",
        "6 000 m²",
        "Travaux",
        "2025 à 2029",
        FOOTER,
        "Page 1/2",
      ]);
    });

    it("prints the cost-benefit page with amounts rounded to the thousand", () => {
      const document = <ImpactsSynthesisPdfDocument {...urbanProjectOnRailwayFriche} />;

      const [, costBenefitPage] = getPdfPagesTexts(document);

      expect(costBenefitPage).toEqual([
        "Projet « Quartier de la gare » · Friche ferroviaire de Segré",
        "Synthèse de l'évaluation",
        "Analyse coût-bénéfices sur 50 ans",
        "Tous les montants sont cumulés sur 50 ans à partir de la mise en service (2029), arrondis au millier d'euros.",
        "Balance coût-bénéfices",
        "Bilan de l'opération",
        "-352 k€",
        "pour l'aménageur",
        "+",
        "Impacts socio-économiques",
        "+146 k€",
        "collectivité, riverains, société",
        "=",
        "Total coût-bénéfices",
        "-206 k€",
        "coût non compensé sur 50 ans",
        "Évolution de la balance coût-bénéfices",
        "· total cumulé",
        "-206 k€ en 2078",
        "0 €",
        "-346 k€",
        "2029",
        "2039",
        "2049",
        "2059",
        "2069",
        "2078",
        "Répartition des coûts et bénéfices par acteur",
        "Aménageur · bilan de l'opération",
        "-352 k€",
        "Transaction foncière",
        "-162 k€",
        "Aménagement du site",
        "-190 k€",
        "Collectivité locale",
        "+71 k€",
        "Recettes fiscales",
        "+247 k€",
        "Dépenses communales",
        "-176 k€",
        "Riverains",
        "+53 k€",
        "Société française et mondiale",
        "+22 k€",
        READING_NOTE,
        FOOTER,
        "Page 2/2",
      ]);
    });
  });

  describe("demo watermark", () => {
    const watermarkCases = [
      { case: "an express site", isExpressSite: true, isExpress: false, expected: 2 },
      { case: "an express project", isExpressSite: false, isExpress: true, expected: 2 },
      {
        case: "a custom project on a custom site",
        isExpressSite: false,
        isExpress: false,
        expected: 0,
      },
    ];

    for (const { case: name, isExpressSite, isExpress, expected } of watermarkCases) {
      it(`marks ${expected} pages as a demo evaluation for ${name}`, () => {
        const document = (
          <ImpactsSynthesisPdfDocument
            synthesis={urbanProjectOnRailwayFriche.synthesis}
            siteFeatures={{ ...urbanProjectOnRailwayFriche.siteFeatures, isExpressSite }}
            projectFeatures={{ ...urbanProjectOnRailwayFriche.projectFeatures, isExpress }}
          />
        );

        const watermarks = getPdfTexts(document).filter((text) => text === "Évaluation démo");

        expect(watermarks).toHaveLength(expected);
      });
    }
  });

  describe("introduction", () => {
    it("leaves out the address and the first year of operation when they are unknown", () => {
      const document = (
        <ImpactsSynthesisPdfDocument
          synthesis={{ ...sparseEvaluation.synthesis, evaluationPeriodInYears: 20 }}
          siteFeatures={{
            ...sparseEvaluation.siteFeatures,
            name: "Ancienne zone d'activités des Trois Rivières",
            address: "",
          }}
          projectFeatures={{ ...sparseEvaluation.projectFeatures, firstYearOfOperation: undefined }}
        />
      );

      const texts = getPdfTexts(document);

      expect(texts).toContain(
        "Reconversion du site « Ancienne zone d'activités des Trois Rivières ». Impacts calculés sur 20 ans.",
      );
      expect(texts).toContain(
        "Tous les montants sont cumulés sur 20 ans et arrondis au millier d'euros.",
      );
    });
  });

  describe("key figures", () => {
    const keyFigureCases: { case: string; keyFigure: SynthesisKeyFigure; expected: string[] }[] = [
      {
        case: "jobs gained, with operations jobs and jobs on the site today",
        keyFigure: {
          kind: "fullTimeJobs",
          value: 5,
          operationsFullTimeJobs: 4,
          siteStatuQuoFullTimeJobs: 1.5,
        },
        expected: [
          "+5 ETP",
          "Emplois mobilisés",
          "Dont 4 pour l'exploitation du site, contre 1,5 sans le projet.",
        ],
      },
      {
        case: "jobs gained, with operations jobs and no job on the site today",
        keyFigure: {
          kind: "fullTimeJobs",
          value: 22.1,
          operationsFullTimeJobs: 22,
          siteStatuQuoFullTimeJobs: 0,
        },
        expected: ["+22,1 ETP", "Emplois mobilisés", "Dont 22 pour l'exploitation du site."],
      },
      {
        case: "jobs gained that are fewer than the operations jobs",
        keyFigure: {
          kind: "fullTimeJobs",
          value: 1.2,
          operationsFullTimeJobs: 5,
          siteStatuQuoFullTimeJobs: 4,
        },
        expected: ["+1,2 ETP", "Emplois mobilisés", "Le site compte 4 ETP aujourd'hui."],
      },
      {
        case: "jobs gained without details",
        keyFigure: { kind: "fullTimeJobs", value: 3 },
        expected: ["+3 ETP", "Emplois mobilisés"],
      },
      {
        case: "jobs lost",
        keyFigure: {
          kind: "fullTimeJobs",
          value: -1.3,
          operationsFullTimeJobs: 0.7,
          siteStatuQuoFullTimeJobs: 2,
        },
        expected: ["-1,3 ETP", "Emplois en moins", "Le site compte 2 ETP aujourd'hui."],
      },
      {
        case: "CO2-eq stored or avoided",
        keyFigure: { kind: "co2eq", value: 12345.6 },
        expected: ["+12 346 t", "De CO2-eq stocké ou évité"],
      },
      {
        case: "CO2-eq emitted",
        keyFigure: { kind: "co2eq", value: -830.4 },
        expected: ["-830 t", "De CO2-eq émis ou déstocké"],
      },
      {
        case: "green soils gained on a site that is not a friche",
        keyFigure: {
          kind: "greenSoilsSurface",
          value: 6000,
          decontaminatedSurfaceArea: 3000,
          siteSurfaceArea: 82000,
        },
        expected: [
          "+6 000 m²",
          "De sols végétalisés",
          "Et 3 000 m² de sols dépollués sur les 82 000 m² du site.",
        ],
      },
      {
        case: "green soils lost, with decontamination",
        keyFigure: { kind: "greenSoilsSurface", value: -1500, decontaminatedSurfaceArea: 4000 },
        expected: ["-1 500 m²", "De sols végétalisés en moins", "4 000 m² de sols dépollués."],
      },
      {
        case: "green soils lost, with the site surface only",
        keyFigure: { kind: "greenSoilsSurface", value: -1500, siteSurfaceArea: 82000 },
        expected: ["-1 500 m²", "De sols végétalisés en moins", "Sur les 82 000 m² du site."],
      },
      {
        case: "green soils without details",
        keyFigure: { kind: "greenSoilsSurface", value: 25000 },
        expected: ["+25 000 m²", "De sols végétalisés"],
      },
      {
        case: "a main local authority impact and other impacts",
        keyFigure: {
          kind: "localAuthorityFinances",
          value: -12000,
          mainImpact: { name: "municipalityExpenses", amount: -42000 },
        },
        expected: [
          "-12 000 €",
          "Pour la collectivité locale",
          "Dont -42 000 € de dépenses communales et +30 000 € d'autres impacts.",
        ],
      },
      {
        case: "a main local authority impact that is the whole total",
        keyFigure: {
          kind: "localAuthorityFinances",
          value: 820400,
          mainImpact: { name: "taxesIncome", amount: 820400 },
        },
        expected: [
          "+820 400 €",
          "Pour la collectivité locale",
          "Il s'agit uniquement de recettes fiscales.",
        ],
      },
    ];

    for (const { case: name, keyFigure, expected } of keyFigureCases) {
      it(`words ${name}`, () => {
        const document = (
          <ImpactsSynthesisPdfDocument
            {...photovoltaicProjectOnFarmland}
            synthesis={{ ...photovoltaicProjectOnFarmland.synthesis, keyFigures: [keyFigure] }}
          />
        );

        const [summaryPage = []] = getPdfPagesTexts(document);
        const keyFigures = between(summaryPage, "Un chiffre à retenir", "Fiche d'identité");

        expect(keyFigures).toEqual(["Un chiffre à retenir", ...expected]);
      });
    }

    it("says the decontaminated soils are those of the friche on a friche", () => {
      const document = (
        <ImpactsSynthesisPdfDocument
          {...photovoltaicProjectOnIndustrialFriche}
          synthesis={{
            ...photovoltaicProjectOnIndustrialFriche.synthesis,
            keyFigures: [
              {
                kind: "greenSoilsSurface",
                value: -1500,
                decontaminatedSurfaceArea: 4000,
                siteSurfaceArea: 30000,
              },
            ],
          }}
        />
      );

      const texts = getPdfTexts(document);

      expect(texts).toContain("4 000 m² de sols dépollués sur les 30 000 m² de la friche.");
    });

    it("titles the block after two figures", () => {
      const document = (
        <ImpactsSynthesisPdfDocument
          {...urbanProjectOnRailwayFriche}
          synthesis={{
            ...urbanProjectOnRailwayFriche.synthesis,
            keyFigures: [
              { kind: "fullTimeJobs", value: 22.1 },
              { kind: "co2eq", value: 3 },
            ],
          }}
        />
      );

      const texts = getPdfTexts(document);

      expect(texts).toContain("Deux chiffres à retenir");
    });

    it("leaves the block out when no figure is worth printing", () => {
      const document = (
        <ImpactsSynthesisPdfDocument
          {...urbanProjectOnRailwayFriche}
          synthesis={{ ...urbanProjectOnRailwayFriche.synthesis, keyFigures: [] }}
        />
      );

      const titles = getPdfTexts(document).filter((text) => text.endsWith("à retenir"));

      expect(titles).toEqual([]);
    });
  });

  describe("cost-benefit statement", () => {
    // Both pages word it with the break-even card of the app, so they cannot disagree; the curve
    // marks the break-even year when it falls within the period.
    const statementCases = [
      {
        case: "a cost that is never compensated",
        fixture: urbanProjectOnRailwayFriche,
        summaryCard: [
          "Sur 50 ans",
          "Coût de l'opération non compensé",
          "Les impacts socio-économiques ne compenseront pas le coût de l'opération.",
        ],
        total: ["Total coût-bénéfices", "-206 k€", "coût non compensé sur 50 ans"],
        curve: [
          "-206 k€ en 2078",
          "0 €",
          "-346 k€",
          "2029",
          "2039",
          "2049",
          "2059",
          "2069",
          "2078",
        ],
      },
      {
        case: "a cost compensated within the period",
        fixture: photovoltaicProjectOnFarmland,
        summaryCard: [
          "En 15 ans",
          "Coût de l'opération compensé",
          "Les impacts socio-économiques compenseront le coût de l'opération en 2042.",
        ],
        total: ["Total coût-bénéfices", "+1 750 k€", "coût compensé en 2042, en 15 ans"],
        curve: [
          "+1 750 k€ en 2056",
          "Coût compensé en 2042",
          "0 €",
          "+1 750 k€",
          "-2 857 k€",
          "2027",
          "2037",
          "2047",
          "2056",
        ],
      },
      {
        case: "a cost compensated after the period",
        fixture: photovoltaicProjectOnIndustrialFriche,
        summaryCard: [
          "Sur 20 ans",
          "Coût de l'opération non compensé",
          "Les impacts socio-économiques compenseront le coût de l'opération en 2061.",
        ],
        total: ["Total coût-bénéfices", "-590 k€", "coût non compensé sur 20 ans"],
        curve: ["-590 k€ en 2047", "0 €", "-1 907 k€", "2028", "2033", "2038", "2043", "2047"],
      },
      {
        case: "a total that is positive from the first year",
        fixture: sparseEvaluation,
        summaryCard: [
          "En 2026",
          "Bilan de l'opération positif",
          "La somme du bilan économique et des impacts socio-économiques est positive dès 2026.",
        ],
        total: ["Total coût-bénéfices", "+65 k€", "positif dès 2026"],
        curve: ["+65 k€ en 2045", "0 €", "+65 k€", "2026", "2031", "2036", "2041", "2045"],
      },
    ];

    for (const { case: name, fixture, summaryCard, total, curve } of statementCases) {
      it(`says the same on both pages for ${name}`, () => {
        const document = <ImpactsSynthesisPdfDocument {...fixture} />;

        const [summaryPage = [], costBenefitPage = []] = getPdfPagesTexts(document);
        const breakEvenCardStart = summaryPage.indexOf(summaryCard[0] ?? "");
        const curveStart = costBenefitPage.indexOf("· total cumulé") + 1;

        expect({
          summaryCard: summaryPage.slice(breakEvenCardStart, breakEvenCardStart + 3),
          total: getEquationTexts(document).slice(-3),
          curve: costBenefitPage.slice(
            curveStart,
            costBenefitPage.indexOf("Répartition des coûts et bénéfices par acteur"),
          ),
        }).toEqual({ summaryCard, total, curve });
      });
    }

    const bearersCaptionCases = [
      {
        case: "all three bearers have a total",
        byBearer: { localAuthority: 71123, localPeopleOrCompany: 53411, humanity: 21689 },
        expected: ["collectivité, riverains, société"],
      },
      {
        case: "one total rounds to 0 k€",
        byBearer: { localAuthority: 71123, localPeopleOrCompany: 499, humanity: 21689 },
        expected: ["collectivité, société"],
      },
      {
        case: "one total is negative",
        byBearer: { localAuthority: -12000, localPeopleOrCompany: 53411, humanity: 21689 },
        expected: ["collectivité, riverains, société"],
      },
      {
        case: "no total shows as other than 0 k€",
        byBearer: { localAuthority: 0, localPeopleOrCompany: -400, humanity: 300 },
        expected: [],
      },
    ];

    for (const { case: name, byBearer, expected } of bearersCaptionCases) {
      it(`lists who the socio-economic impacts go to when ${name}`, () => {
        const document = (
          <ImpactsSynthesisPdfDocument
            {...urbanProjectOnRailwayFriche}
            synthesis={{
              ...urbanProjectOnRailwayFriche.synthesis,
              byBearer: {
                ...urbanProjectOnRailwayFriche.synthesis.byBearer,
                ...byBearer,
              },
            }}
          />
        );

        const socioEconomicTerm = between(getEquationTexts(document), "+146 k€", "=").slice(1);

        expect(socioEconomicTerm).toEqual(expected);
      });
    }

    it("captions the economic balance as the developer's", () => {
      const document = <ImpactsSynthesisPdfDocument {...sparseEvaluation} />;

      const economicBalanceTerm = between(getEquationTexts(document), "Bilan de l'opération", "+");

      expect(economicBalanceTerm).toEqual(["Bilan de l'opération", "+40 k€", "pour l'aménageur"]);
    });
  });

  describe("costs and benefits by actor", () => {
    it("follows the developer's and the local authority's totals with their lines, under the app's labels", () => {
      const document = (
        <ImpactsSynthesisPdfDocument {...impactsSynthesisPdfFixtures.longestCostBenefitPage} />
      );

      expect(getActorChartTexts(document)).toEqual([
        "Répartition des coûts et bénéfices par acteur",
        "Aménageur · bilan de l'opération",
        "-352 k€",
        "Transaction foncière",
        "-162 k€",
        "Remise en état de la friche",
        "-250 k€",
        "Aménagement du site",
        "-190 k€",
        "Construction et réhabilitation des bâtiments",
        "-1 200 k€",
        "Aides financières",
        "+300 k€",
        "Charges d'exploitation",
        "-60 k€",
        "Recettes d'exploitation",
        "+1 210 k€",
        "Collectivité locale",
        "+71 k€",
        "Recettes fiscales",
        "+247 k€",
        "Économies réalisées grâce à la suppression de la friche",
        "+12 k€",
        "Revenus locatifs communaux",
        "+6 k€",
        "Bénéfices d'exploitation",
        "+2 k€",
        "Dépenses communales",
        "-196 k€",
        "Riverains",
        "+53 k€",
        "Société française et mondiale",
        "+22 k€",
      ]);
    });

    it("colours an actor's total by its sign and prints the amounts of its lines in the default colour", () => {
      const document = <ImpactsSynthesisPdfDocument {...urbanProjectOnRailwayFriche} />;

      const colors = Object.fromEntries(
        ["+71 k€", "-352 k€", "+247 k€", "-176 k€"].map((amount) => [
          amount,
          getPdfTextColors(document, amount),
        ]),
      );

      expect(colors).toEqual({
        // the local authority's total
        "+71 k€": [GREEN],
        // the economic balance, in the equation then as the developer's total
        "-352 k€": [RED, RED],
        "+247 k€": [DEFAULT_TEXT_COLOR],
        "-176 k€": [DEFAULT_TEXT_COLOR],
      });
    });

    it("prints an actor's total under 500 € as a neutral 0 k€, with no line under an actor that has none", () => {
      const document = <ImpactsSynthesisPdfDocument {...sparseEvaluation} />;

      expect({
        rows: getActorChartTexts(document),
        zeroColors: getPdfTextColors(document, "0 k€"),
      }).toEqual({
        rows: [
          "Répartition des coûts et bénéfices par acteur",
          "Aménageur · bilan de l'opération",
          "+40 k€",
          "Aides financières",
          "+40 k€",
          "Collectivité locale",
          "0 k€",
          "Riverains",
          "+25 k€",
          "Société française et mondiale",
          "0 k€",
        ],
        zeroColors: [DEFAULT_TEXT_COLOR, DEFAULT_TEXT_COLOR],
      });
    });
  });

  describe("reading note", () => {
    const readingNoteCases = [
      { case: "a custom evaluation", fixture: urbanProjectOnRailwayFriche, expected: READING_NOTE },
      {
        case: "a demo evaluation",
        fixture: photovoltaicProjectOnFarmland,
        expected: `Évaluation générée à partir de valeurs par défaut. ${READING_NOTE}`,
      },
    ];

    for (const { case: name, fixture, expected } of readingNoteCases) {
      it(`ends the cost-benefit page, above the footer, for ${name}`, () => {
        const document = <ImpactsSynthesisPdfDocument {...fixture} />;

        const [, costBenefitPage = []] = getPdfPagesTexts(document);

        expect(costBenefitPage[costBenefitPage.indexOf(FOOTER) - 1]).toBe(expected);
      });
    }
  });

  describe("identity card", () => {
    it("describes a photovoltaic project on farmland, without pollution row", () => {
      const document = <ImpactsSynthesisPdfDocument {...photovoltaicProjectOnFarmland} />;

      const [summaryPage = []] = getPdfPagesTexts(document);
      const identityCard = between(summaryPage, "Fiche d'identité", FOOTER);

      expect(identityCard).toEqual([
        "Fiche d'identité",
        "Le site aujourd'hui",
        "Nature",
        "Exploitation agricole",
        "Superficie",
        "82 000 m²",
        "Culture",
        "70 000 m²",
        "Prairie herbacée",
        "9 000 m²",
        "Sols perméables minéraux",
        "1 800 m²",
        "Le projet",
        "Type",
        "Centrale photovoltaïque",
        "Puissance d'installation",
        "4 500 kWc",
        "Superficie occupée par les panneaux",
        "45 000 m²",
        "Production annuelle attendue",
        "5 400 MWh / an",
        "Travaux",
        "2026",
      ]);
    });

    it("describes a polluted friche and spans the works from the reinstatement to the installation", () => {
      const document = <ImpactsSynthesisPdfDocument {...photovoltaicProjectOnIndustrialFriche} />;

      const [summaryPage = []] = getPdfPagesTexts(document);
      const identityCard = between(summaryPage, "Fiche d'identité", FOOTER);

      expect(identityCard).toEqual([
        "Fiche d'identité",
        "Le site aujourd'hui",
        "Nature",
        "Friche industrielle",
        "Superficie",
        "30 000 m²",
        "Sols imperméabilisés",
        "18 000 m²",
        "Bâtiments",
        "6 000 m²",
        "Pollution",
        "4 000 m²",
        "Le projet",
        "Type",
        "Centrale photovoltaïque",
        "Puissance d'installation",
        "2 000 kWc",
        "Superficie occupée par les panneaux",
        "20 000 m²",
        "Production annuelle attendue",
        "2 400 MWh / an",
        "Travaux",
        "2026 à 2027",
      ]);
    });

    it("describes a project without buildings or schedule on an urban zone of a known type", () => {
      const document = (
        <ImpactsSynthesisPdfDocument
          synthesis={sparseEvaluation.synthesis}
          siteFeatures={{
            id: "d3f6a8b0-4c57-4e91-8a24-8f6c3d5e7a05",
            nature: "URBAN_ZONE",
            urbanZoneType: "ECONOMIC_ACTIVITY_ZONE",
            isExpressSite: false,
            name: "Ancienne zone d'activités des Trois Rivières",
            address: "",
            ownerName: "Communauté d'agglomération",
            surfaceArea: 25000,
            soilsDistribution: { IMPERMEABLE_SOILS: 20000, BUILDINGS: 4000, MINERAL_SOIL: 1000 },
            expenses: [],
            incomes: [],
          }}
          projectFeatures={{
            id: "e5a7b9c1-6d68-4fa2-9b35-9a7d4e6f8b06",
            name: "Parc des Trois Rivières",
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
                surfaceArea: 22000,
              },
              { soilType: "MINERAL_SOIL", spaceCategory: "PUBLIC_SPACE", surfaceArea: 3000 },
            ],
            yearlyProjectedExpenses: [],
            yearlyProjectedRevenues: [],
          }}
        />
      );

      const [summaryPage = []] = getPdfPagesTexts(document);
      const identityCard = between(summaryPage, "Fiche d'identité", FOOTER);

      expect(identityCard).toEqual([
        "Fiche d'identité",
        "Le site aujourd'hui",
        "Nature",
        "Zone d'activités économiques",
        "Superficie",
        "25 000 m²",
        "Sols imperméabilisés",
        "20 000 m²",
        "Bâtiments",
        "4 000 m²",
        "Pollution",
        "Non déclarée",
        "Le projet",
        "Type",
        "Projet urbain",
        "Espaces verts publics",
        "22 000 m²",
        "Espaces publics",
        "3 000 m²",
      ]);
    });
  });

  describe("letterhead", () => {
    it("puts the French State block, with its flag and motto, before the ADEME and Bénéfriches logos", () => {
      const document = <ImpactsSynthesisPdfDocument {...urbanProjectOnRailwayFriche} />;

      const [summaryTexts = []] = getPdfPagesTexts(document);
      const [summaryShapes = []] = getPdfPagesShapes(document);
      const [summaryImages = []] = getPdfPagesImages(document);

      expect({
        firstTexts: summaryTexts.slice(0, 2),
        // filled rectangles: the flag's halves
        flag: summaryShapes
          .filter(({ shape, fill }) => shape === "rect" && fill !== undefined)
          .map(({ fill }) => fill),
        mottoGlyphs: summaryShapes.filter(({ fill }) => fill === "#000").length,
        images: summaryImages,
      }).toEqual({
        firstTexts: ["République", "Française"],
        flag: ["#000091", "#e1000f"],
        mottoGlyphs: 27,
        images: [ADEME_LOGO, BENEFRICHES_LOGO],
      });
    });
  });

  describe("score colours", () => {
    it("colours the grades as the app does: white on A and B, the scale's other letters in the default text colour", () => {
      const document = <ImpactsSynthesisPdfDocument {...urbanProjectOnRailwayFriche} />;

      const colors = {
        // score badge, highlighted scale letter, family badge
        B: getPdfTextColors(document, "B"),
        // scale letter, family badge
        A: getPdfTextColors(document, "A"),
        "B-": getPdfTextColors(document, "B-"),
        // scale letter, family badge
        C: getPdfTextColors(document, "C"),
      };

      expect(colors).toEqual({
        B: [WHITE, WHITE, WHITE],
        A: [DEFAULT_TEXT_COLOR, WHITE],
        "B-": [WHITE],
        C: [DEFAULT_TEXT_COLOR, DEFAULT_TEXT_COLOR],
      });
    });

    it("writes white on D and E", () => {
      const document = <ImpactsSynthesisPdfDocument {...photovoltaicProjectOnFarmland} />;

      const colors = { "D+": getPdfTextColors(document, "D+"), D: getPdfTextColors(document, "D") };

      expect(colors).toEqual({ "D+": [WHITE], D: [DEFAULT_TEXT_COLOR, WHITE] });
    });
  });

  describe("summary cards", () => {
    const iconCases = [
      {
        case: "a cost not compensated within the period",
        fixture: urbanProjectOnRailwayFriche,
        headline: "Sur 50 ans",
        icon: WARNING_ICON,
      },
      {
        case: "a cost compensated within the period",
        fixture: photovoltaicProjectOnFarmland,
        headline: "En 15 ans",
        icon: CHECK_ICON,
      },
      {
        case: "a total positive from the first year",
        fixture: sparseEvaluation,
        headline: "En 2026",
        icon: CHECK_ICON,
      },
    ];

    for (const { case: name, fixture, headline, icon } of iconCases) {
      it(`marks the break-even badge of ${name} with the app's icon, on the app's blue`, () => {
        const document = <ImpactsSynthesisPdfDocument {...fixture} />;

        const [summaryShapes = []] = getPdfPagesShapes(document);

        expect({
          icons: summaryShapes.filter(({ fill }) => fill === ICON_BLUE).map(({ d }) => d),
          badge: getPdfTextBackgrounds(document, headline),
        }).toEqual({ icons: [icon], badge: [BREAK_EVEN_BADGE_BLUE] });
      });
    }

    it("shows a gain for the local authority on a green badge", () => {
      const document = <ImpactsSynthesisPdfDocument {...urbanProjectOnRailwayFriche} />;

      const badge = getPdfTextBackgrounds(document, "+246 909 €");

      expect(badge).toEqual([GAIN_BADGE_GREEN]);
    });

    it("shows a loss for the local authority on a red badge, in the app's words", () => {
      const document = <ImpactsSynthesisPdfDocument {...photovoltaicProjectOnIndustrialFriche} />;

      const [summaryPage = []] = getPdfPagesTexts(document);

      expect({
        card: between(summaryPage, "-42 000 €", "Trois chiffres à retenir"),
        badge: getPdfTextBackgrounds(document, "-42 000 €"),
      }).toEqual({
        card: [
          "-42 000 €",
          "Pertes pour la collectivité",
          "à cause de dépenses municipales supplémentaires",
        ],
        badge: [LOSS_BADGE_RED],
      });
    });

    it("prints the app's ready-made copy with narrow no-break spaces as spaces the font can draw", () => {
      const NARROW_NO_BREAK_SPACE = " ";
      const document = (
        <ImpactsSynthesisPdfDocument
          {...urbanProjectOnRailwayFriche}
          synthesis={{
            ...urbanProjectOnRailwayFriche.synthesis,
            avoidedCosts: {
              headline: `+1${NARROW_NO_BREAK_SPACE}234${NARROW_NO_BREAK_SPACE}567 €`,
              title: "Gains pour la collectivité",
              body: "grâce aux recettes fiscales supplémentaires",
              isPositive: true,
            },
          }}
        />
      );

      const [summaryPage = []] = getPdfPagesTexts(document);

      expect(between(summaryPage, "+1 234 567 €", "Trois chiffres à retenir")).toEqual([
        "+1 234 567 €",
        "Gains pour la collectivité",
        "grâce aux recettes fiscales supplémentaires",
      ]);
    });
  });

  describe("site map", () => {
    it("shows the map of the site at the head of the identity card, its credit linking to the terms of its provider", () => {
      const document = (
        <ImpactsSynthesisPdfDocument {...urbanProjectOnRailwayFriche} siteMap={SITE_MAP} />
      );

      const [summaryPage = []] = getPdfPagesTexts(document);
      const [summaryImages = []] = getPdfPagesImages(document);
      const [summaryLinks = []] = getPdfPagesLinks(document);

      expect({
        images: summaryImages,
        identityCardHead: between(summaryPage, "Fiche d'identité", "Nature"),
        links: summaryLinks,
      }).toEqual({
        images: [ADEME_LOGO, BENEFRICHES_LOGO, SITE_MAP.imageDataUrl],
        identityCardHead: ["Fiche d'identité", "© OpenStreetMap", "Le site aujourd'hui"],
        // the credit leads to the terms of the map's tile provider
        links: [{ src: "https://www.openstreetmap.org/copyright", text: "© OpenStreetMap" }],
      });
    });

    it("shows no map without a map image", () => {
      const document = <ImpactsSynthesisPdfDocument {...urbanProjectOnRailwayFriche} />;

      const [summaryPage = []] = getPdfPagesTexts(document);
      const [summaryImages = []] = getPdfPagesImages(document);

      expect({
        images: summaryImages,
        identityCardHead: between(summaryPage, "Fiche d'identité", "Nature"),
      }).toEqual({
        images: [ADEME_LOGO, BENEFRICHES_LOGO],
        identityCardHead: ["Fiche d'identité", "Le site aujourd'hui"],
      });
    });
  });

  describe("score", () => {
    it("starts the score sentence with a capital when it is written to follow the title", () => {
      const document = (
        <ImpactsSynthesisPdfDocument
          {...sparseEvaluation}
          synthesis={{
            ...sparseEvaluation.synthesis,
            score: {
              letterGrade: "C",
              letterGradeWithModifiers: "C+",
              title: "Projet à impact neutre",
              body: "sur différents critères.",
              families: [
                {
                  key: "localAuthorityEconomicScore",
                  letterGrade: "E",
                  letterGradeWithModifiers: "E+",
                },
              ],
            },
          }}
        />
      );

      const [summaryPage = []] = getPdfPagesTexts(document);
      const scoreBlock = between(summaryPage, "Score d'impact", "En 2026");

      expect(scoreBlock).toEqual([
        "Score d'impact",
        "C+",
        "Projet à impact neutre",
        "Sur différents critères.",
        "A",
        "B",
        "C",
        "D",
        "E",
        "Finances de la collectivité locale",
        "Le projet a un impact économique négatif pour la collectivité",
        "E+",
      ]);
    });
  });
});
