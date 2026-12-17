import { Path, Svg, View } from "@react-pdf/renderer";
import type { ReactNode } from "react";

import type { ImpactsSynthesis } from "@/features/projects/core/impacts-synthesis/impactsSynthesis.types";

import { keepOnOneLine } from "../format";
import { COLORS, font, px } from "../theme";
import SynthesisText from "./SynthesisText";

// The DSFR icons the app puts in the break-even badge, in their 24 × 24 box.
const WARNING_ICON =
  "m12.866 3 9.526 16.5a1 1 0 0 1-.866 1.5H2.474a1 1 0 0 1-.866-1.5L11.134 3a1 1 0 0 1 1.732 0ZM11 16v2h2v-2h-2Zm0-7v5h2V9h-2Z";
const CHECK_ICON =
  "M12 22C6.477 22 2 17.523 2 12S6.477 2 12 2s10 4.477 10 10-4.477 10-10 10zm-.997-6 7.07-7.071-1.414-1.414-5.656 5.657-2.829-2.829-1.414 1.414L11.003 16z";

const CARDS_GAP = px(16);

const Badge = ({
  backgroundColor,
  children,
  icon,
}: {
  backgroundColor: string;
  children: string;
  icon?: string;
}) => (
  // a badge as wide as its text, on one line, as on the web page
  <View
    style={{
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "flex-start",
      gap: px(8),
      backgroundColor,
      borderRadius: px(8),
      paddingVertical: px(4),
      paddingHorizontal: px(10),
      marginBottom: px(6),
    }}
  >
    <SynthesisText style={{ ...font(20, 1.25), fontWeight: "bold" }}>
      {keepOnOneLine(children)}
    </SynthesisText>
    {icon && (
      <Svg width={px(22)} height={px(22)} viewBox="0 0 24 24">
        <Path fill={COLORS.breakEvenIcon} d={icon} />
      </Svg>
    )}
  </View>
);

const SummaryCard = ({ children }: { children: ReactNode }) => (
  <View
    style={{
      flex: 1,
      borderWidth: px(1),
      borderColor: COLORS.border,
      borderRadius: px(24),
      paddingTop: px(12),
      paddingHorizontal: px(20),
      paddingBottom: px(12),
    }}
  >
    {children}
  </View>
);

const CardText = ({ title, body }: { title?: string; body: string }) => (
  <>
    {title && (
      <SynthesisText style={{ ...font(17, 1.2), fontWeight: "bold", marginBottom: px(4) }}>
        {title}
      </SynthesisText>
    )}
    <SynthesisText>{body}</SynthesisText>
  </>
);

type Props = {
  breakEven: ImpactsSynthesis["costBenefit"]["breakEven"];
  avoidedCosts: ImpactsSynthesis["avoidedCosts"];
};

// The break-even and avoided-costs cards of the app's Aperçu tab, side by side, with its copy.
export default function SummaryCards({ breakEven, avoidedCosts }: Props) {
  return (
    <View style={{ flexDirection: "row", gap: CARDS_GAP }}>
      <SummaryCard>
        <Badge
          backgroundColor={COLORS.breakEvenBadge}
          icon={breakEven.status === "notCompensatedWithinPeriod" ? WARNING_ICON : CHECK_ICON}
        >
          {breakEven.headline}
        </Badge>
        <CardText title={breakEven.title} body={breakEven.body} />
      </SummaryCard>
      <SummaryCard>
        <Badge backgroundColor={avoidedCosts.isPositive ? COLORS.gainBadge : COLORS.lossBadge}>
          {avoidedCosts.headline}
        </Badge>
        <CardText title={avoidedCosts.title} body={avoidedCosts.body} />
      </SummaryCard>
    </View>
  );
}
