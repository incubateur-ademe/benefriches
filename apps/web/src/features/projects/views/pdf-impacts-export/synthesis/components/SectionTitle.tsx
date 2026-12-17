import type { ReactNode } from "react";

import { font } from "../theme";
import SynthesisText from "./SynthesisText";

export default function SectionTitle({ children }: { children: ReactNode }) {
  return <SynthesisText style={{ ...font(15), fontWeight: "bold" }}>{children}</SynthesisText>;
}
