import { View } from "@react-pdf/renderer";

import type { ImpactsSynthesis } from "@/features/projects/core/impacts-synthesis/impactsSynthesis.types";

import { formatThousandEuros } from "../format";
import {
  ECONOMIC_BALANCE_CAPTION,
  getBreakEvenCaption,
  getSocioEconomicImpactsCaption,
} from "../synthesisCopy";
import { COLORS, fontInPoints, getThousandsAmountColor } from "../theme";
import SynthesisText from "./SynthesisText";

const LABEL_FONT = fontInPoints(10);
const AMOUNT_FONT = fontInPoints(21, 1.2);
const CAPTION_FONT = fontInPoints(9);
const OPERATOR_FONT_SIZE = 20;
const OPERATOR_WIDTH = 24;

type TermProps = {
  label: string;
  amount: number;
  caption?: string;
};

const Term = ({ label, amount, caption }: TermProps) => (
  <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 0 }}>
    <SynthesisText style={{ ...LABEL_FONT, color: COLORS.textMuted }}>{label}</SynthesisText>
    <SynthesisText
      style={{ ...AMOUNT_FONT, fontWeight: "bold", color: getThousandsAmountColor(amount) }}
    >
      {formatThousandEuros(amount)}
    </SynthesisText>
    {caption && (
      <SynthesisText style={{ ...CAPTION_FONT, color: COLORS.textLight }}>{caption}</SynthesisText>
    )}
  </View>
);

// "+" and "=" sit on the line of the amounts: under a space as tall as the labels, on a line as
// tall as the amounts'.
const Operator = ({ children }: { children: string }) => (
  <View style={{ width: OPERATOR_WIDTH, paddingTop: LABEL_FONT.fontSize * LABEL_FONT.lineHeight }}>
    <SynthesisText
      style={{
        ...fontInPoints(
          OPERATOR_FONT_SIZE,
          (AMOUNT_FONT.fontSize * AMOUNT_FONT.lineHeight) / OPERATOR_FONT_SIZE,
        ),
        color: COLORS.textLight,
        textAlign: "center",
      }}
    >
      {children}
    </SynthesisText>
  </View>
);

type Props = {
  costBenefit: ImpactsSynthesis["costBenefit"];
  byBearer: ImpactsSynthesis["byBearer"];
};

// The cost-benefit total as the sum the app makes of it: the developer's economic balance plus
// the socio-economic impacts of the other bearers.
export default function CostBenefitEquation({ costBenefit, byBearer }: Props) {
  return (
    <View
      style={{
        flexDirection: "row",
        // the block heading above draws the top rule
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
        paddingBottom: 10,
      }}
    >
      <Term
        label="Bilan de l'opération"
        amount={costBenefit.economicBalanceTotal}
        caption={ECONOMIC_BALANCE_CAPTION}
      />
      <Operator>+</Operator>
      <Term
        label="Impacts socio-économiques"
        amount={costBenefit.socioEconomicImpactsTotal}
        caption={getSocioEconomicImpactsCaption(byBearer)}
      />
      <Operator>=</Operator>
      <Term
        label="Total coût-bénéfices"
        amount={costBenefit.total}
        caption={getBreakEvenCaption(costBenefit.breakEven)}
      />
    </View>
  );
}
