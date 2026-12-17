import { Page, View } from "@react-pdf/renderer";
import type { ReactNode } from "react";

import { styles } from "../../pdf-export/styles";
import { A4_HEIGHT, COLORS, font, fontInPoints, px } from "../theme";
import SynthesisText from "./SynthesisText";

type Props = {
  children: ReactNode;
  pageNumber: number;
  totalPages: number;
  withDemoWatermark: boolean;
  paddingTop: number;
  paddingBottom?: number;
  gap: number;
};

// Same mention as the bitmap watermark of the detailed export, drawn as text so it stays sharp.
const DemoWatermark = () => (
  <View
    style={{
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      alignItems: "center",
      justifyContent: "center",
    }}
  >
    <SynthesisText
      style={{
        ...fontInPoints(70, 1),
        fontWeight: "bold",
        color: "gray",
        opacity: 0.15,
        transform: "rotate(-45deg)",
      }}
    >
      Évaluation démo
    </SynthesisText>
  </View>
);

// One A4 portrait page of the synthesis: content laid out in a column, footer pinned at the
// bottom. The page never wraps: the synthesis is exactly one sheet per page component.
export default function SynthesisPage({
  children,
  pageNumber,
  totalPages,
  withDemoWatermark,
  paddingTop,
  paddingBottom = px(28),
  gap,
}: Props) {
  return (
    <Page
      size="A4"
      wrap={false}
      style={[
        styles.page,
        {
          // a page that does not wrap takes the height of its content unless it is pinned
          minHeight: A4_HEIGHT,
          maxHeight: A4_HEIGHT,
          paddingTop,
          paddingHorizontal: px(44),
          paddingBottom,
          flexDirection: "column",
          gap,
          // default text of the page; both in this object, see fontInPoints
          fontSize: px(13),
          lineHeight: 1.45,
          color: COLORS.text,
        },
      ]}
    >
      {children}
      <View
        style={{
          marginTop: "auto",
          flexDirection: "row",
          justifyContent: "space-between",
          gap: px(16),
          borderTopWidth: px(1),
          borderTopColor: COLORS.border,
          paddingTop: px(8),
          color: COLORS.textLight,
        }}
      >
        <SynthesisText style={{ flex: 1, ...font(10.5) }}>
          Chiffres estimatifs, calculés par Bénéfriches à partir des données saisies et de ratios
          nationaux.
        </SynthesisText>
        <SynthesisText style={{ flexShrink: 0, ...font(10.5) }}>
          Page {pageNumber}/{totalPages}
        </SynthesisText>
      </View>
      {withDemoWatermark && <DemoWatermark />}
    </Page>
  );
}
