import { View } from "@react-pdf/renderer";

import SynthesisText from "../components/SynthesisText";
import { formatThousandEuros } from "../format";
import type { ActorChartRow } from "../synthesisCopy";
import { COLORS, font, getThousandsAmountColor, isVisibleInThousands, px } from "../theme";
import { getDivergingBars } from "./chartScales";

type Props = {
  // one group per actor: its total, then the lines that make it up
  groups: ActorChartRow[][];
  width: number;
};

// the longest label the app gives a line of the cost-benefit tab ("Économies réalisées grâce à
// la suppression de la friche") fits on one line, indented
const LABEL_WIDTH = px(356);
const DETAIL_INDENT = px(14);
const AMOUNT_WIDTH = px(84);
const COLUMNS_GAP = px(12);
const AXIS_WIDTH = px(1);
const MIN_VISIBLE_WIDTH = px(2);

const ROW_STYLES = {
  total: {
    text: { ...font(14), fontWeight: "bold" },
    paddingVertical: px(4),
    barHeight: px(12),
    positiveBar: COLORS.positive,
    negativeBar: COLORS.negative,
  },
  detail: {
    text: font(13),
    paddingVertical: px(1),
    barHeight: px(9),
    positiveBar: COLORS.positiveLight,
    negativeBar: COLORS.negativeLight,
  },
} as const;

const getBarColor = (row: ActorChartRow): string =>
  row.amount < 0 ? ROW_STYLES[row.level].negativeBar : ROW_STYLES[row.level].positiveBar;

type RowProps = {
  row: ActorChartRow;
  bar: { width: number };
  zeroX: number;
  trackWidth: number;
  isGroupStart: boolean;
  isLastOfGroup: boolean;
};

const Row = ({ row, bar, zeroX, trackWidth, isGroupStart, isLastOfGroup }: RowProps) => {
  const style = ROW_STYLES[row.level];
  const isDetail = row.level === "detail";
  const barWidth = Math.max(bar.width, MIN_VISIBLE_WIDTH);
  // a group ends with a little room before the next actor's rule
  const paddingBottom = style.paddingVertical + (isDetail && isLastOfGroup ? px(4) : 0);

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: COLUMNS_GAP,
        ...(isGroupStart && { borderTopWidth: px(1), borderTopColor: COLORS.border }),
      }}
    >
      <SynthesisText
        style={{
          width: LABEL_WIDTH,
          paddingTop: style.paddingVertical,
          paddingBottom,
          ...style.text,
          ...(isDetail && { paddingLeft: DETAIL_INDENT, color: COLORS.textMuted }),
        }}
      >
        {row.label}
      </SynthesisText>
      <View
        style={{
          width: trackWidth + AXIS_WIDTH,
          alignSelf: "stretch",
          justifyContent: "center",
          paddingBottom: paddingBottom - style.paddingVertical,
        }}
      >
        <View
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: zeroX,
            width: AXIS_WIDTH,
            backgroundColor: COLORS.axis,
          }}
        />
        {isVisibleInThousands(row.amount) && (
          <View
            style={{
              marginLeft: row.amount < 0 ? zeroX - barWidth : zeroX + AXIS_WIDTH,
              width: barWidth,
              height: style.barHeight,
              backgroundColor: getBarColor(row),
            }}
          />
        )}
      </View>
      <SynthesisText
        style={{
          width: AMOUNT_WIDTH,
          paddingTop: style.paddingVertical,
          paddingBottom,
          ...style.text,
          textAlign: "right",
          color: isDetail ? COLORS.text : getThousandsAmountColor(row.amount),
        }}
      >
        {formatThousandEuros(row.amount)}
      </SynthesisText>
    </View>
  );
};

// Costs and gains of each actor on one scale shared by every bar: costs left of the zero axis,
// gains right of it. An amount that prints as "0 k€" takes no bar and no colour.
export default function ActorBarsChart({ groups, width }: Props) {
  const trackWidth = width - LABEL_WIDTH - AMOUNT_WIDTH - 2 * COLUMNS_GAP - AXIS_WIDTH;
  const rows = groups.flatMap((group) =>
    group.map((row, index) => ({
      row,
      isGroupStart: index === 0,
      isLastOfGroup: index === group.length - 1,
    })),
  );
  const { zeroX, bars } = getDivergingBars(
    rows.map(({ row }) => row.amount),
    trackWidth,
  );

  return (
    <View style={{ borderBottomWidth: px(1), borderBottomColor: COLORS.border }}>
      {rows.map(({ row, isGroupStart, isLastOfGroup }, index) => (
        <Row
          key={`${index}-${row.label}`}
          row={row}
          bar={bars[index] ?? { width: 0 }}
          zeroX={zeroX}
          trackWidth={trackWidth}
          isGroupStart={isGroupStart}
          isLastOfGroup={isLastOfGroup}
        />
      ))}
    </View>
  );
}
