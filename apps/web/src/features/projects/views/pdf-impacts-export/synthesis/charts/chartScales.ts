// Geometry of the synthesis charts, computed from the data. Lengths are in PDF points; the vertical
// axis points down, as in SVG.

export type ChartPoint = { x: number; y: number };

type Interval = [number, number];

// A domain reduced to a single value maps every value to the start of the range.
export const createLinearScale =
  ([domainStart, domainEnd]: Interval, [rangeStart, rangeEnd]: Interval) =>
  (value: number): number => {
    if (domainEnd === domainStart) return rangeStart;
    return (
      rangeStart + ((value - domainStart) / (domainEnd - domainStart)) * (rangeEnd - rangeStart)
    );
  };

// Bars, columns and areas start from the zero line, so the value axis always contains it.
export const getDomainIncludingZero = (values: number[]): Interval => [
  Math.min(0, ...values),
  Math.max(0, ...values),
];

const YEAR_TICK_STEPS = [1, 2, 5, 10, 20, 25, 50, 100];
const MAX_YEAR_INTERVALS = 5;

// First and last years are always labelled; in between, round steps from the first year. A step
// landing too close to the last year is dropped so the two labels cannot overlap.
export const getYearTicks = (firstYear: number, lastYear: number): number[] => {
  if (lastYear <= firstYear) return [firstYear];

  const span = lastYear - firstYear;
  const step = YEAR_TICK_STEPS.find((candidate) => span / candidate <= MAX_YEAR_INTERVALS) ?? span;

  const ticks: number[] = [];
  for (let year = firstYear; lastYear - year >= step / 2; year += step) {
    ticks.push(year);
  }
  return [...ticks, lastYear];
};

type PlotArea = { left: number; right: number; top: number; bottom: number };

type CurveGeometry = {
  points: ChartPoint[];
  zeroY: number;
  yearTicks: { year: number; x: number }[];
  // lowest and highest amounts of the vertical axis
  domain: Interval;
};

// A yearly series against a zero line: all above it, all below it, or crossing it.
export const getCurveGeometry = ({
  series,
  plotArea,
}: {
  series: { year: number; amount: number }[];
  plotArea: PlotArea;
}): CurveGeometry | undefined => {
  const first = series[0];
  const last = series.at(-1);
  if (!first || !last) return undefined;

  const domain = getDomainIncludingZero(series.map(({ amount }) => amount));
  const x = createLinearScale([first.year, last.year], [plotArea.left, plotArea.right]);
  const y = createLinearScale(domain, [plotArea.bottom, plotArea.top]);

  return {
    points: series.map(({ year, amount }) => ({ x: x(year), y: y(amount) })),
    zeroY: y(0),
    yearTicks: getYearTicks(first.year, last.year).map((year) => ({ year, x: x(year) })),
    domain,
  };
};

export type ChartBox = { left: number; top: number; width: number; height: number };

const doRangesOverlap = (startA: number, endA: number, startB: number, endB: number): boolean =>
  startA <= endB && startB <= endA;

export const doBoxesOverlap = (a: ChartBox, b: ChartBox): boolean =>
  doRangesOverlap(a.left, a.left + a.width, b.left, b.left + b.width) &&
  doRangesOverlap(a.top, a.top + a.height, b.top, b.top + b.height);

// Whether a curve drawn through the points passes over the box, to keep labels off the curve.
// Each segment is tested by its bounding rectangle: exact for the short, nearly straight steps
// of a yearly series, and never optimistic.
export const doesCurveCrossBox = (points: ChartPoint[], box: ChartBox): boolean =>
  points.some((point, index) => {
    const previous = points[index - 1] ?? point;
    return doBoxesOverlap(box, {
      left: Math.min(previous.x, point.x),
      top: Math.min(previous.y, point.y),
      width: Math.abs(point.x - previous.x),
      height: Math.abs(point.y - previous.y),
    });
  });

const round = (value: number): number => Math.round(value * 100) / 100;

export const toLinePath = (points: ChartPoint[]): string =>
  points.map(({ x, y }, index) => `${index === 0 ? "M" : "L"}${round(x)} ${round(y)}`).join(" ");

// Closes the curve on the zero line.
const toAreaPath = (points: ChartPoint[], zeroY: number): string => {
  const first = points[0];
  const last = points.at(-1);
  if (!first || !last) return "";
  return `${toLinePath(points)} L${round(last.x)} ${round(zeroY)} L${round(first.x)} ${round(zeroY)} Z`;
};

// The curve with a point added where it crosses the zero line between two years.
const withZeroCrossings = (points: ChartPoint[], zeroY: number): ChartPoint[] =>
  points.flatMap((point, index) => {
    const previous = points[index - 1];
    if (!previous || (previous.y - zeroY) * (point.y - zeroY) >= 0) return [point];
    const share = (zeroY - previous.y) / (point.y - previous.y);
    return [{ x: previous.x + share * (point.x - previous.x), y: zeroY }, point];
  });

// The area between the curve and the zero line, in two parts: above zero and below it (the
// vertical axis points down). A part is left out when the curve never goes to its side.
export const toSignedAreaPaths = (
  points: ChartPoint[],
  zeroY: number,
): { above?: string; below?: string } => {
  const curve = withZeroCrossings(points, zeroY);
  const above = curve.map(({ x, y }) => ({ x, y: Math.min(y, zeroY) }));
  const below = curve.map(({ x, y }) => ({ x, y: Math.max(y, zeroY) }));
  return {
    ...(points.some(({ y }) => y < zeroY) && { above: toAreaPath(above, zeroY) }),
    ...(points.some(({ y }) => y > zeroY) && { below: toAreaPath(below, zeroY) }),
  };
};

// Horizontal bars on both sides of a shared zero axis, all on the same scale.
export const getDivergingBars = (
  amounts: number[],
  trackWidth: number,
): { zeroX: number; bars: { x: number; width: number }[] } => {
  const x = createLinearScale(getDomainIncludingZero(amounts), [0, trackWidth]);
  const zeroX = x(0);
  return {
    zeroX,
    bars: amounts.map((amount) => ({
      x: Math.min(x(amount), zeroX),
      width: Math.abs(x(amount) - zeroX),
    })),
  };
};
