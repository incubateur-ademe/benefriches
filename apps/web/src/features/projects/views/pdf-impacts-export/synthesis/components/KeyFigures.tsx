import { View } from "@react-pdf/renderer";
import type { SiteNature } from "shared";

import type { SynthesisKeyFigure } from "@/features/projects/core/impacts-synthesis/impactsSynthesis.types";

import { getKeyFigureContent, getKeyFiguresTitle } from "../synthesisCopy";
import { COLORS, font, getAmountColor, px } from "../theme";
import SectionTitle from "./SectionTitle";
import SynthesisText from "./SynthesisText";

type Props = {
  keyFigures: SynthesisKeyFigure[];
  siteNature: SiteNature;
};

const COLUMNS = 3;
const COLUMNS_GAP = px(12);

export default function KeyFigures({ keyFigures, siteNature }: Props) {
  if (keyFigures.length === 0) return null;

  return (
    <View style={{ gap: px(8) }}>
      <SectionTitle>{getKeyFiguresTitle(keyFigures.length)}</SectionTitle>
      <View style={{ flexDirection: "row", gap: COLUMNS_GAP }}>
        {keyFigures.map((keyFigure) => {
          const { amount, figure, title, sentence } = getKeyFigureContent(keyFigure, siteNature);
          return (
            <View
              key={keyFigure.kind}
              style={{
                flex: 1,
                backgroundColor: COLORS.greyBackground,
                borderRadius: px(8),
                paddingVertical: px(12),
                paddingHorizontal: px(16),
                gap: px(4),
              }}
            >
              <SynthesisText
                style={{
                  ...font(28, 1.1),
                  fontWeight: "bold",
                  color: getAmountColor(amount),
                }}
              >
                {figure}
              </SynthesisText>
              <SynthesisText style={{ fontWeight: "bold" }}>{title}</SynthesisText>
              {sentence && (
                <SynthesisText style={{ ...font(12), color: COLORS.textMuted }}>
                  {sentence}
                </SynthesisText>
              )}
            </View>
          );
        })}
        {/* keeps each card a third of the width when there are fewer than three figures */}
        {Array.from({ length: COLUMNS - keyFigures.length }, (_, index) => (
          <View key={index} style={{ flex: 1 }} />
        ))}
      </View>
    </View>
  );
}
