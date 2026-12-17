import {
  createLinearScale,
  doBoxesOverlap,
  doesCurveCrossBox,
  getCurveGeometry,
  getDivergingBars,
  getDomainIncludingZero,
  getYearTicks,
  toLinePath,
  toSignedAreaPaths,
} from "./chartScales";

describe("chartScales", () => {
  describe("createLinearScale", () => {
    it("maps a value of the domain proportionally onto the range", () => {
      const scale = createLinearScale([0, 100], [10, 210]);

      expect(scale(50)).toBe(110);
    });

    it("maps onto a decreasing range, as a vertical axis pointing down needs", () => {
      const scale = createLinearScale([0, 100], [200, 0]);

      expect(scale(25)).toBe(150);
    });

    it("maps every value to the start of the range when the domain is a single value", () => {
      const scale = createLinearScale([0, 0], [80, 0]);

      expect(scale(0)).toBe(80);
    });
  });

  describe("getDomainIncludingZero", () => {
    it("starts at zero when all values are positive", () => {
      expect(getDomainIncludingZero([5, 20])).toEqual([0, 20]);
    });

    it("ends at zero when all values are negative", () => {
      expect(getDomainIncludingZero([-5, -2])).toEqual([-5, 0]);
    });

    it("spans from the lowest to the highest value when signs are mixed", () => {
      expect(getDomainIncludingZero([-3, 8])).toEqual([-3, 8]);
    });

    it("is reduced to zero when there is no value", () => {
      expect(getDomainIncludingZero([])).toEqual([0, 0]);
    });
  });

  describe("getYearTicks", () => {
    it("labels every 10 years of a 50-year period, and its last year", () => {
      expect(getYearTicks(2029, 2078)).toEqual([2029, 2039, 2049, 2059, 2069, 2078]);
    });

    it("labels every 5 years of a 20-year period, and its last year", () => {
      expect(getYearTicks(2029, 2048)).toEqual([2029, 2034, 2039, 2044, 2048]);
    });

    it("drops a step that falls too close to the last year", () => {
      expect(getYearTicks(2029, 2071)).toEqual([2029, 2039, 2049, 2059, 2071]);
    });

    it("labels the only year of a one-year period once", () => {
      expect(getYearTicks(2030, 2030)).toEqual([2030]);
    });
  });

  describe("getCurveGeometry", () => {
    it("places a series that crosses zero around a zero line inside the plot area", () => {
      const geometry = getCurveGeometry({
        series: [
          { year: 2020, amount: -100 },
          { year: 2021, amount: 0 },
          { year: 2022, amount: 100 },
        ],
        plotArea: { left: 0, right: 100, top: 0, bottom: 200 },
      });

      expect(geometry).toEqual({
        points: [
          { x: 0, y: 200 },
          { x: 50, y: 100 },
          { x: 100, y: 0 },
        ],
        zeroY: 100,
        yearTicks: [
          { year: 2020, x: 0 },
          { year: 2021, x: 50 },
          { year: 2022, x: 100 },
        ],
        domain: [-100, 100],
      });
    });

    it("puts the zero line on top of a series that stays negative", () => {
      const geometry = getCurveGeometry({
        series: [
          { year: 2020, amount: -200 },
          { year: 2021, amount: -50 },
        ],
        plotArea: { left: 0, right: 100, top: 0, bottom: 200 },
      });

      expect(geometry).toEqual({
        points: [
          { x: 0, y: 200 },
          { x: 100, y: 50 },
        ],
        zeroY: 0,
        yearTicks: [
          { year: 2020, x: 0 },
          { year: 2021, x: 100 },
        ],
        domain: [-200, 0],
      });
    });

    it("puts the zero line under a series that stays positive", () => {
      const geometry = getCurveGeometry({
        series: [
          { year: 2020, amount: 50 },
          { year: 2021, amount: 200 },
        ],
        plotArea: { left: 0, right: 100, top: 0, bottom: 200 },
      });

      expect(geometry).toEqual({
        points: [
          { x: 0, y: 150 },
          { x: 100, y: 0 },
        ],
        zeroY: 200,
        yearTicks: [
          { year: 2020, x: 0 },
          { year: 2021, x: 100 },
        ],
        domain: [0, 200],
      });
    });

    it("puts the only point of a one-year series on the left of the plot area", () => {
      const geometry = getCurveGeometry({
        series: [{ year: 2020, amount: 80 }],
        plotArea: { left: 10, right: 100, top: 0, bottom: 200 },
      });

      expect(geometry).toEqual({
        points: [{ x: 10, y: 0 }],
        zeroY: 200,
        yearTicks: [{ year: 2020, x: 10 }],
        domain: [0, 80],
      });
    });
  });

  describe("curve paths", () => {
    it("draws the line through every point", () => {
      const path = toLinePath([
        { x: 0, y: 200 },
        { x: 50, y: 150.456 },
        { x: 100, y: 100 },
      ]);

      expect(path).toBe("M0 200 L50 150.46 L100 100");
    });
  });

  describe("toSignedAreaPaths", () => {
    it("splits a curve that rises across the zero line where it crosses it", () => {
      // zero line at y = 100: the curve crosses it halfway between its two points
      const paths = toSignedAreaPaths(
        [
          { x: 0, y: 140 },
          { x: 100, y: 60 },
        ],
        100,
      );

      expect(paths).toEqual({
        above: "M0 100 L50 100 L100 60 L100 100 L0 100 Z",
        below: "M0 140 L50 100 L100 100 L100 100 L0 100 Z",
      });
    });

    it("has only an area below zero for a curve that stays negative", () => {
      const paths = toSignedAreaPaths(
        [
          { x: 0, y: 200 },
          { x: 100, y: 150 },
        ],
        100,
      );

      expect(paths).toEqual({ below: "M0 200 L100 150 L100 100 L0 100 Z" });
    });
  });

  describe("getDivergingBars", () => {
    it("puts losses left of the zero axis and gains right of it, on one scale", () => {
      const result = getDivergingBars([-300, 100], 200);

      expect(result).toEqual({
        zeroX: 150,
        bars: [
          { x: 0, width: 150 },
          { x: 150, width: 50 },
        ],
      });
    });

    it("puts the zero axis on the left edge when there are only gains", () => {
      const result = getDivergingBars([50, 100], 100);

      expect(result).toEqual({
        zeroX: 0,
        bars: [
          { x: 0, width: 50 },
          { x: 0, width: 100 },
        ],
      });
    });

    it("puts the zero axis on the right edge when there are only losses", () => {
      const result = getDivergingBars([-50, -100], 100);

      expect(result).toEqual({
        zeroX: 100,
        bars: [
          { x: 50, width: 50 },
          { x: 0, width: 100 },
        ],
      });
    });

    it("draws no bar when every amount is zero", () => {
      const result = getDivergingBars([0, 0], 100);

      expect(result).toEqual({
        zeroX: 0,
        bars: [
          { x: 0, width: 0 },
          { x: 0, width: 0 },
        ],
      });
    });
  });

  describe("doBoxesOverlap", () => {
    it("is true for two boxes sharing an area", () => {
      const overlap = doBoxesOverlap(
        { left: 0, top: 0, width: 10, height: 10 },
        { left: 5, top: 5, width: 10, height: 10 },
      );

      expect(overlap).toBe(true);
    });

    it("is false for two boxes side by side at the same height", () => {
      const overlap = doBoxesOverlap(
        { left: 0, top: 0, width: 10, height: 10 },
        { left: 20, top: 0, width: 10, height: 10 },
      );

      expect(overlap).toBe(false);
    });
  });

  describe("doesCurveCrossBox", () => {
    const risingCurve = [
      { x: 0, y: 200 },
      { x: 100, y: 100 },
      { x: 200, y: 0 },
    ];

    it("is true for a box the curve passes over between two points", () => {
      const crosses = doesCurveCrossBox(risingCurve, { left: 40, top: 140, width: 20, height: 20 });

      expect(crosses).toBe(true);
    });

    it("is false for a box above the part of the curve it spans", () => {
      const crosses = doesCurveCrossBox(risingCurve, { left: 10, top: 20, width: 80, height: 20 });

      expect(crosses).toBe(false);
    });

    it("is true for a box holding the only point of a one-year series", () => {
      const crosses = doesCurveCrossBox([{ x: 50, y: 50 }], {
        left: 40,
        top: 40,
        width: 20,
        height: 20,
      });

      expect(crosses).toBe(true);
    });
  });
});
