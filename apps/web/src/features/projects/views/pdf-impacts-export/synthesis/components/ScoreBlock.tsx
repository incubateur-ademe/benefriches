import { View } from "@react-pdf/renderer";
import type { LetterGrade } from "shared";

import type { ImpactsSynthesis } from "@/features/projects/core/impacts-synthesis/impactsSynthesis.types";

import { FAMILY_CONFIG } from "../../../project-development-score/familyConfig";
import { upperFirst } from "../format";
import { COLORS, font, getGradeColors, px } from "../theme";
import GradeBadge from "./GradeBadge";
import SynthesisText from "./SynthesisText";

const GRADE_SCALE: LetterGrade[] = ["A", "B", "C", "D", "E"];

const STRIP_HEIGHT = px(6);
const SCALE_RADIUS = px(6);

// The A–E scale of the app's score page: a colour strip without gaps, rounded at its ends, and
// the project's grade in a cell of its colour.
const GradeScale = ({ letterGrade }: { letterGrade: LetterGrade }) => (
  <View style={{ flexDirection: "row", marginBottom: px(6) }}>
    {GRADE_SCALE.map((grade, index) => {
      const { background, text } = getGradeColors(grade);
      const isProjectGrade = grade === letterGrade;
      const isFirst = index === 0;
      const isLast = index === GRADE_SCALE.length - 1;
      return (
        <View key={grade} style={{ flex: 1 }}>
          <View
            style={{
              height: STRIP_HEIGHT,
              backgroundColor: background,
              ...(isFirst && {
                borderTopLeftRadius: SCALE_RADIUS,
                ...(!isProjectGrade && { borderBottomLeftRadius: SCALE_RADIUS }),
              }),
              ...(isLast && {
                borderTopRightRadius: SCALE_RADIUS,
                ...(!isProjectGrade && { borderBottomRightRadius: SCALE_RADIUS }),
              }),
            }}
          />
          <View
            style={{
              height: px(28),
              alignItems: "center",
              justifyContent: "center",
              ...(isProjectGrade && {
                backgroundColor: background,
                borderBottomLeftRadius: SCALE_RADIUS,
                borderBottomRightRadius: SCALE_RADIUS,
              }),
            }}
          >
            <SynthesisText
              style={{
                ...font(14, 1),
                fontWeight: "bold",
                color: isProjectGrade ? text : COLORS.text,
              }}
            >
              {grade}
            </SynthesisText>
          </View>
        </View>
      );
    })}
  </View>
);

type Props = {
  score: ImpactsSynthesis["score"];
};

export default function ScoreBlock({ score }: Props) {
  return (
    <View
      style={{
        flexDirection: "row",
        gap: px(20),
        borderWidth: px(1),
        borderColor: COLORS.border,
        borderRadius: px(12),
        paddingVertical: px(14),
        paddingHorizontal: px(18),
      }}
    >
      <View style={{ width: px(238), flexShrink: 0, gap: px(10) }}>
        <SynthesisText
          style={{
            ...font(11),
            fontWeight: "bold",
            letterSpacing: px(11) * 0.06,
            textTransform: "uppercase",
            color: COLORS.textLight,
          }}
        >
          Score d'impact
        </SynthesisText>
        <GradeBadge
          letterGrade={score.letterGrade}
          letterGradeWithModifiers={score.letterGradeWithModifiers}
          size={px(70)}
          fontSize={px(42)}
          fontSizeWithModifier={px(32)}
        />
        <SynthesisText style={{ ...font(19, 1.2), fontWeight: "bold" }}>
          {score.title}
        </SynthesisText>
        {/* the body continues the title on the web ("… sur différents critères."); here it stands alone */}
        <SynthesisText style={{ color: COLORS.textMuted }}>{upperFirst(score.body)}</SynthesisText>
      </View>

      <View style={{ flex: 1 }}>
        <GradeScale letterGrade={score.letterGrade} />
        {score.families.map((family, index) => {
          const config = FAMILY_CONFIG[family.key];
          const isLast = index === score.families.length - 1;
          return (
            <View
              key={family.key}
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                gap: px(12),
                paddingTop: px(3),
                ...(!isLast && {
                  borderBottomWidth: px(1),
                  borderBottomColor: COLORS.divider,
                  paddingBottom: px(3),
                }),
              }}
            >
              <View style={{ flex: 1 }}>
                <SynthesisText style={{ fontWeight: "bold" }}>{config.title}</SynthesisText>
                <SynthesisText style={{ ...font(12), color: COLORS.textMuted }}>
                  {config.getDescription(family.letterGrade)}
                </SynthesisText>
              </View>
              <GradeBadge
                letterGrade={family.letterGrade}
                letterGradeWithModifiers={family.letterGradeWithModifiers}
                size={px(30)}
                fontSize={px(13)}
                fontSizeWithModifier={px(12)}
              />
            </View>
          );
        })}
      </View>
    </View>
  );
}
