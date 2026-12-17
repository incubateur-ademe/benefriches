import { Circle, Line, Path, Svg, View } from "@react-pdf/renderer";

import SynthesisText from "../components/SynthesisText";
import { formatThousandEuros } from "../format";
import { getBreakEvenPointLabel, getFinalBalanceLabel } from "../synthesisCopy";
import { COLORS, fontInPoints, px } from "../theme";
import { getCurveGeometry, toLinePath, toSignedAreaPaths } from "./chartScales";
import { placeCurveLabels } from "./curveLabels";

type Props = {
  // cumulated cost-benefit total at each projection year
  series: { year: number; amount: number }[];
  // year the curve reaches zero, marked on the curve when the cost is compensated in the period
  breakEvenYear?: number;
  width: number;
};

const HEIGHT = px(196);
const AXIS_FONT_SIZE = px(10);
const ANNOTATION_FONT_SIZE = px(10.5);
const Y_LABELS_MIN_DISTANCE = px(13);
const Y_LABELS_GAP = px(8);
// average width of a regular Marianne character at the axis size, rounded up
const AXIS_CHARACTER_WIDTH = AXIS_FONT_SIZE * 0.58;
// react-pdf gives no text measurement before layout: average width of a bold Marianne character,
// in em, rounded up. Only used to keep labels clear of the curve and of each other.
const ANNOTATION_CHARACTER_WIDTH = 0.52;
const estimateAnnotationWidth = (text: string): number =>
  text.length * ANNOTATION_FONT_SIZE * ANNOTATION_CHARACTER_WIDTH;
// a label is laid out in a box wider than its estimate, anchored on the side that matters
const ANNOTATION_WIDTH_ALLOWANCE = px(40);

type AxisLabel = { y: number; text: string };

// The cumulated total against a zero line, as the app's cost-benefit curve: below zero while a
// cost remains to recover (red area), above once it is compensated (green area). Shapes are drawn
// in an Svg; labels are regular text nodes laid over it, so they use the document font.
export default function CumulativeBalanceCurveChart({ series, breakEvenYear, width }: Props) {
  // the left margin holds the amounts of the vertical axis: wide enough for the longest one
  const longestAxisAmount = Math.max(
    ...series.map(({ amount }) => formatThousandEuros(amount).length),
  );
  const plotArea = {
    left: Math.max(px(60), longestAxisAmount * AXIS_CHARACTER_WIDTH + Y_LABELS_GAP),
    right: width - px(30),
    top: px(20),
    bottom: px(163),
  };
  const geometry = getCurveGeometry({ series, plotArea });
  const lastYearlyAmount = series.at(-1);
  const lastPoint = geometry?.points.at(-1);

  // one point per projection year: a synthesis always has at least one
  if (!geometry || !lastYearlyAmount || !lastPoint) return null;

  const { points, zeroY, yearTicks, domain } = geometry;
  const [lowestAmount, highestAmount] = domain;

  const yLabels: AxisLabel[] = [{ y: zeroY, text: "0 €" }];
  const addYLabelIfRoom = (label: AxisLabel) => {
    if (yLabels.every(({ y }) => Math.abs(y - label.y) >= Y_LABELS_MIN_DISTANCE)) {
      yLabels.push(label);
    }
  };
  // the ends of the vertical axis
  if (highestAmount > 0) {
    addYLabelIfRoom({ y: plotArea.top, text: formatThousandEuros(highestAmount) });
  }
  if (lowestAmount < 0) {
    addYLabelIfRoom({ y: plotArea.bottom, text: formatThousandEuros(lowestAmount) });
  }

  const breakEvenPoint =
    breakEvenYear === undefined
      ? undefined
      : points[series.findIndex(({ year }) => year === breakEvenYear)];
  const breakEvenLabelText =
    breakEvenYear === undefined ? undefined : getBreakEvenPointLabel(breakEvenYear);
  const endLabelText = getFinalBalanceLabel(lastYearlyAmount);

  const { endLabel, markerLabel } = placeCurveLabels({
    points,
    zeroY,
    plotArea,
    labelHeight: ANNOTATION_FONT_SIZE,
    endLabelWidth: estimateAnnotationWidth(endLabelText),
    marker:
      breakEvenPoint && breakEvenLabelText
        ? { point: breakEvenPoint, labelWidth: estimateAnnotationWidth(breakEvenLabelText) }
        : undefined,
    gap: px(6),
    clearance: px(2),
  });
  const annotations = [
    { label: endLabel, text: endLabelText, fontWeight: "bold" as const },
    { label: markerLabel, text: breakEvenLabelText, fontWeight: "normal" as const },
  ];
  const areas = toSignedAreaPaths(points, zeroY);

  return (
    <View style={{ width, height: HEIGHT }}>
      <Svg width={width} height={HEIGHT} viewBox={`0 0 ${width} ${HEIGHT}`}>
        {areas.above && <Path d={areas.above} fill={COLORS.positiveArea} />}
        {areas.below && <Path d={areas.below} fill={COLORS.negativeArea} />}
        <Line
          x1={plotArea.left}
          y1={zeroY}
          x2={plotArea.right}
          y2={zeroY}
          stroke={COLORS.axis}
          strokeWidth={px(1)}
        />
        {points.length > 1 && (
          <Path
            d={toLinePath(points)}
            fill="none"
            stroke={COLORS.text}
            strokeWidth={px(2)}
            strokeLinejoin="round"
          />
        )}
        {breakEvenPoint && (
          <Circle cx={breakEvenPoint.x} cy={breakEvenPoint.y} r={px(4)} fill={COLORS.text} />
        )}
        <Circle cx={lastPoint.x} cy={lastPoint.y} r={px(4)} fill={COLORS.text} />
      </Svg>

      {annotations.map(
        ({ label, text, fontWeight }) =>
          label &&
          text && (
            <SynthesisText
              key={text}
              style={{
                position: "absolute",
                left:
                  label.align === "right" ? label.left - ANNOTATION_WIDTH_ALLOWANCE : label.left,
                width: label.width + ANNOTATION_WIDTH_ALLOWANCE,
                top: label.top,
                ...fontInPoints(ANNOTATION_FONT_SIZE, 1),
                fontWeight,
                color: COLORS.text,
                textAlign: label.align,
              }}
            >
              {text}
            </SynthesisText>
          ),
      )}

      {yLabels.map(({ y, text }) => (
        <SynthesisText
          key={text}
          style={{
            position: "absolute",
            left: 0,
            width: plotArea.left - Y_LABELS_GAP,
            top: y - AXIS_FONT_SIZE / 2,
            ...fontInPoints(AXIS_FONT_SIZE, 1),
            color: COLORS.textMuted,
            textAlign: "right",
          }}
        >
          {text}
        </SynthesisText>
      ))}
      {yearTicks.map(({ year, x }) => (
        <SynthesisText
          key={year}
          style={{
            position: "absolute",
            left: x - px(30),
            width: px(60),
            top: plotArea.bottom + px(9),
            ...fontInPoints(AXIS_FONT_SIZE, 1),
            color: COLORS.textMuted,
            textAlign: "center",
          }}
        >
          {year}
        </SynthesisText>
      ))}
    </View>
  );
}
