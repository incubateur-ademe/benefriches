import { getReadingNote } from "../synthesisCopy";
import { COLORS, font } from "../theme";
import SynthesisText from "./SynthesisText";

type Props = {
  isDemo: boolean;
};

// Where the full evaluation is, under the last block of the page.
export default function ReadingNote({ isDemo }: Props) {
  return (
    <SynthesisText style={{ ...font(11), color: COLORS.textLight }}>
      {getReadingNote({ isDemo })}
    </SynthesisText>
  );
}
