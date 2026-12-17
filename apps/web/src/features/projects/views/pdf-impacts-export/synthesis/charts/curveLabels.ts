// Where the annotations of the cost-benefit curve go, so that none sits on the curve, on the
// zero line or on another one, whatever the shape of the curve.
import { doBoxesOverlap, doesCurveCrossBox, type ChartBox, type ChartPoint } from "./chartScales";

type PlacedLabel = ChartBox & {
  // the side of the box the text is anchored to: label widths are estimates
  align: "left" | "right";
};

type Props = {
  points: ChartPoint[];
  zeroY: number;
  plotArea: { left: number; right: number; bottom: number };
  labelHeight: number;
  // the label of the last point of the curve
  endLabelWidth: number;
  // a point of the curve to annotate (the break-even point), when there is one
  marker?: { point: ChartPoint; labelWidth: number };
  // distance kept between a label and the point it annotates
  gap: number;
  // clear space kept around a label
  clearance: number;
};

const withClearance = (box: ChartBox, clearance: number): ChartBox => ({
  left: box.left - clearance,
  top: box.top - clearance,
  width: box.width + 2 * clearance,
  height: box.height + 2 * clearance,
});

export const placeCurveLabels = ({
  points,
  zeroY,
  plotArea,
  labelHeight,
  endLabelWidth,
  marker,
  gap,
  clearance,
}: Props): { endLabel: PlacedLabel | undefined; markerLabel: PlacedLabel | undefined } => {
  const lastPoint = points.at(-1);
  if (!lastPoint) return { endLabel: undefined, markerLabel: undefined };

  const isInDrawingArea = (box: ChartBox) =>
    box.top >= 0 &&
    box.top + box.height <= plotArea.bottom - clearance &&
    box.left >= plotArea.left &&
    box.left + box.width <= plotArea.right;
  const isOffTheCurve = (box: ChartBox) =>
    !doesCurveCrossBox(points, withClearance(box, clearance));
  const isOffTheZeroLine = (box: ChartBox) =>
    zeroY < box.top - clearance || zeroY > box.top + box.height + clearance;
  const isFree = (box: ChartBox) =>
    isInDrawingArea(box) && isOffTheCurve(box) && isOffTheZeroLine(box);

  // The end label reads leftwards from the last point: just above it, else just below, else
  // clear of the whole stretch of curve it spans.
  const endLabelLeft = lastPoint.x - gap - endLabelWidth;
  const endLabelAt = (top: number): PlacedLabel => ({
    left: endLabelLeft,
    top,
    width: endLabelWidth,
    height: labelHeight,
    align: "right",
  });
  // the stretch of curve the label spans, from the point just before its left edge
  const firstPointUnderLabel = points.findIndex(({ x }) => x >= endLabelLeft - clearance);
  const curveUnderEndLabel = points.slice(Math.max(0, firstPointUnderLabel - 1));
  const highestCurveY = Math.min(...curveUnderEndLabel.map(({ y }) => y));
  const lowestCurveY = Math.max(...curveUnderEndLabel.map(({ y }) => y));
  const endLabelCandidates = [
    endLabelAt(lastPoint.y - gap - labelHeight),
    endLabelAt(lastPoint.y + gap),
    endLabelAt(highestCurveY - gap - labelHeight),
    endLabelAt(lowestCurveY + gap),
  ];
  const endLabel = endLabelCandidates.find(isFree) ?? endLabelCandidates[0];

  if (!marker) return { endLabel, markerLabel: undefined };

  // The marker label sits in a corner of its point: a rising curve leaves the upper left and
  // the lower right free, a falling one the other two.
  const { point, labelWidth } = marker;
  const leftOfPoint = { left: point.x - gap - labelWidth, align: "right" as const };
  const rightOfPoint = { left: point.x + gap, align: "left" as const };
  const above = point.y - gap - labelHeight;
  const below = point.y + gap;
  const markerLabelCandidates: PlacedLabel[] = [
    { ...leftOfPoint, top: above },
    { ...rightOfPoint, top: below },
    { ...rightOfPoint, top: above },
    { ...leftOfPoint, top: below },
    // a break-even in the last years: next to the end label rather than on it
    ...(endLabel
      ? [{ left: endLabel.left - gap - labelWidth, align: "right" as const, top: above }]
      : []),
  ].map((position) => ({ ...position, width: labelWidth, height: labelHeight }));
  const markerLabel =
    markerLabelCandidates.find(
      (box) =>
        isFree(box) && (!endLabel || !doBoxesOverlap(withClearance(box, clearance), endLabel)),
    ) ?? markerLabelCandidates[0];

  return { endLabel, markerLabel };
};
