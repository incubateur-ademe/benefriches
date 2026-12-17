import { Text, type TextProps } from "@react-pdf/renderer";
import { Children, type ReactNode } from "react";

import { withFrenchSpacing } from "../format";

// react-pdf hyphenates with English rules by default ("excep-tionnellement"): words stay whole.
const keepWordsWhole = (word: string): string[] => [word];

// Every text of the synthesis, the copy taken as is from the app included: whole words, no line
// starting with a ";" or a ":", and only spaces the font can draw.
type Props = TextProps & { children?: ReactNode };

export default function SynthesisText({ children, ...props }: Props) {
  return (
    <Text hyphenationCallback={keepWordsWhole} {...props}>
      {Children.map(children, (child) =>
        typeof child === "string" ? withFrenchSpacing(child) : child,
      )}
    </Text>
  );
}
