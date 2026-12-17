import { Circle, Svg, View } from "@react-pdf/renderer";
import type { LetterGrade, LetterGradeWithModifier } from "shared";

import { fontInPoints, getGradeColors } from "../theme";
import SynthesisText from "./SynthesisText";

type Props = {
  letterGrade: LetterGrade;
  letterGradeWithModifiers: LetterGradeWithModifier;
  size: number;
  fontSize: number;
  // "B-" takes more room than "B"
  fontSizeWithModifier: number;
};

// The grade in a disc of its colour.
export default function GradeBadge({
  letterGrade,
  letterGradeWithModifiers,
  size,
  fontSize,
  fontSizeWithModifier,
}: Props) {
  const { background, text } = getGradeColors(letterGrade);

  return (
    <View
      style={{
        width: size,
        height: size,
        flexShrink: 0,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {/* a drawn disc: a box rounded to half its size loses the right of its curve */}
      <Svg
        width={size}
        height={size}
        viewBox="0 0 2 2"
        style={{ position: "absolute", top: 0, left: 0 }}
      >
        <Circle cx={1} cy={1} r={1} fill={background} />
      </Svg>
      <SynthesisText
        style={{
          ...fontInPoints(letterGradeWithModifiers.length > 1 ? fontSizeWithModifier : fontSize, 1),
          fontWeight: "bold",
          color: text,
        }}
      >
        {letterGradeWithModifiers}
      </SynthesisText>
    </View>
  );
}
