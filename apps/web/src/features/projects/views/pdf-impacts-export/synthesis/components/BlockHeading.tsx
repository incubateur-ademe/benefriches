import type { ReactNode } from "react";

import { COLORS, font, px } from "../theme";
import SynthesisText from "./SynthesisText";

// Opens a block of the cost-benefit page: a dark rule, then the heading. The blocks have no box.
export default function BlockHeading({ children }: { children: ReactNode }) {
  return (
    <SynthesisText
      style={{
        ...font(19, 1.2),
        fontWeight: "bold",
        borderTopWidth: 2,
        borderTopColor: COLORS.text,
        paddingTop: px(8),
      }}
    >
      {children}
    </SynthesisText>
  );
}
