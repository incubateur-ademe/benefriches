import { getBreakEvenCardContent, type BreakEvenHorizon } from "shared";

import type { ImpactsSynthesis } from "@/features/projects/core/impacts-synthesis/impactsSynthesis.types";

import { impactsSynthesisPdfFixtures } from "./impactsSynthesisPdf.fixture";

type YearlyAmounts = ImpactsSynthesis["costBenefit"]["cumulativeBalanceByYear"];

const sum = (amounts: number[]): number => amounts.reduce((total, amount) => total + amount, 0);

// the status the app gives a series, from the first year its cumulated total is not negative
const getStatusOfSeries = (series: YearlyAmounts): BreakEvenHorizon["status"] => {
  const firstNonNegativeIndex = series.findIndex(({ amount }) => amount >= 0);
  if (firstNonNegativeIndex === -1) return "notCompensatedWithinPeriod";
  return firstNonNegativeIndex === 0 ? "positiveFromFirstYear" : "compensated";
};

// the input of the app's break-even card, rebuilt from what the synthesis carries
const toBreakEvenHorizon = (
  { status, year, body }: ImpactsSynthesis["costBenefit"]["breakEven"],
  series: YearlyAmounts,
): BreakEvenHorizon => {
  if (status === "notCompensatedWithinPeriod") {
    // a break-even after the period is only known by the year its sentence names
    return { status, breakEvenYear: /\d{4}/.exec(body)?.[0] };
  }
  if (status === "compensated") {
    return {
      status,
      breakEvenYear: String(year),
      yearsToBreakEven: series.findIndex((point) => point.year === year),
    };
  }
  return { status, breakEvenYear: String(year) };
};

// The synthesis fixtures are written by hand. These are the relations the builder guarantees
// between the fields of an ImpactsSynthesis: a fixture that breaks one describes an evaluation
// that cannot exist, and the copy tested on it proves nothing.
describe("PDF synthesis fixtures are internally consistent", () => {
  for (const [name, { synthesis }] of Object.entries(impactsSynthesisPdfFixtures)) {
    describe(`fixture ${name}`, () => {
      const { costBenefit, byBearer, detailsByBearer, keyFigures, evaluationPeriodInYears } =
        synthesis;
      const series = costBenefit.cumulativeBalanceByYear;

      it("has a cost-benefit total equal to the economic balance plus the socio-economic impacts", () => {
        expect(costBenefit.total).toBe(
          costBenefit.economicBalanceTotal + costBenefit.socioEconomicImpactsTotal,
        );
      });

      it("ends its cumulated series on the cost-benefit total, one point per year of the period", () => {
        expect({ points: series.length, lastAmount: series.at(-1)?.amount }).toEqual({
          points: evaluationPeriodInYears,
          lastAmount: costBenefit.total,
        });
      });

      it("details the developer's and the local authority's totals with lines that add up to them", () => {
        expect({
          developer: sum(detailsByBearer.developer.map(({ amount }) => amount)),
          localAuthority: sum(detailsByBearer.localAuthority.map(({ amount }) => amount)),
        }).toEqual({
          developer: byBearer.developer.amount,
          localAuthority: byBearer.localAuthority,
        });
      });

      it("splits the cost-benefit total between the developer and the three bearers", () => {
        expect({
          developer: byBearer.developer.amount,
          threeBearers: byBearer.localAuthority + byBearer.localPeopleOrCompany + byBearer.humanity,
        }).toEqual({
          developer: costBenefit.economicBalanceTotal,
          threeBearers: costBenefit.socioEconomicImpactsTotal,
        });
      });

      it("sets the break-even year to the first year whose cumulated total is not negative, when there is one", () => {
        const firstNonNegativeYear = series.find(({ amount }) => amount >= 0)?.year;

        expect(costBenefit.breakEven.year).toBe(firstNonNegativeYear);
      });

      it("has the break-even status of a series that reaches zero where its own does", () => {
        expect(costBenefit.breakEven.status).toBe(getStatusOfSeries(series));
      });

      it("carries the break-even card copy of the app for its status and year", () => {
        const { headline, title, body } = costBenefit.breakEven;

        const appCard = getBreakEvenCardContent(
          toBreakEvenHorizon(costBenefit.breakEven, series),
          evaluationPeriodInYears,
        );

        expect({ headline, title, body }).toEqual(appCard);
      });

      it("names no break-even year within the period when the cost is not compensated in it", () => {
        const lastYear = series.at(-1)?.year ?? 0;
        const horizon = toBreakEvenHorizon(costBenefit.breakEven, series);
        const yearsNamedWithinPeriod =
          horizon.status === "notCompensatedWithinPeriod" &&
          horizon.breakEvenYear !== undefined &&
          Number(horizon.breakEvenYear) <= lastYear
            ? [horizon.breakEvenYear]
            : [];

        expect(yearsNamedWithinPeriod).toEqual([]);
      });

      it("marks the avoided-costs card positive exactly when its amount is a gain", () => {
        const { headline, isPositive } = synthesis.avoidedCosts;

        expect(headline.charAt(0)).toBe(isPositive ? "+" : "-");
      });

      it("lists at most three key figures, none of which prints as zero", () => {
        const printedValues = keyFigures.map(({ kind, value }) =>
          kind === "fullTimeJobs" ? Math.round(value * 10) / 10 : Math.round(value),
        );

        expect({
          count: keyFigures.length <= 3,
          zeroValues: printedValues.filter((value) => value === 0),
        }).toEqual({ count: true, zeroValues: [] });
      });

      it("gives the local authority figure the same total as its bearer row", () => {
        const figures = keyFigures
          .filter((keyFigure) => keyFigure.kind === "localAuthorityFinances")
          .map(({ value }) => value);

        expect(figures).toEqual(figures.map(() => byBearer.localAuthority));
      });

      it("names as the local authority's main impact its largest line", () => {
        const largestLine = detailsByBearer.localAuthority.toSorted(
          (a, b) => Math.abs(b.amount) - Math.abs(a.amount),
        )[0];
        const mainImpacts = keyFigures.flatMap((keyFigure) =>
          keyFigure.kind === "localAuthorityFinances" && keyFigure.mainImpact
            ? [keyFigure.mainImpact]
            : [],
        );

        expect(mainImpacts).toEqual(
          mainImpacts.map(() => ({ name: largestLine?.name, amount: largestLine?.amount })),
        );
      });
    });
  }
});
