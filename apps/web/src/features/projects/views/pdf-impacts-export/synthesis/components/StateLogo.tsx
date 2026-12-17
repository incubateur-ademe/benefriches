import { ClipPath, Defs, G, Path, Rect, Svg, View } from "@react-pdf/renderer";

import { COLORS, font, px } from "../theme";
import SynthesisText from "./SynthesisText";
import { MARIANNE_PATHS, MOTTO_GLYPHS } from "./stateLogoArtwork";

// size of the name, in mockup pixels: the DSFR's, and the unit of its spacing
const NAME_SIZE = 12.6;

const NAME_STYLE = {
  ...font(NAME_SIZE, 1.0317),
  fontWeight: "bold",
  letterSpacing: px(NAME_SIZE) * -0.01,
  textTransform: "uppercase",
  color: COLORS.text,
} as const;

// The French State block as the DSFR header draws it: the Marianne mark, "République française"
// in capitals and the motto, with the DSFR's proportions.
export default function StateLogo() {
  return (
    <View style={{ alignItems: "flex-start" }}>
      <Svg width={px(33)} height={px(12)} viewBox="0 0 44 16" style={{ marginBottom: px(4) }}>
        <Defs>
          <ClipPath id="state-logo-flag">
            <Rect x={0} y={0} width={44} height={16} />
          </ClipPath>
        </Defs>
        <Rect x={0} y={0} width={22} height={16} fill="#000091" />
        <Rect x={22} y={0} width={22} height={16} fill="#e1000f" />
        <G clipPath="url(#state-logo-flag)" transform="translate(0, -1)">
          {MARIANNE_PATHS.map(({ fill, d }) => (
            <Path key={d} fill={fill} d={d} />
          ))}
        </G>
      </Svg>
      {/* the DSFR's text-indent pulls the first line only, which react-pdf cannot do: one text
      per line */}
      <SynthesisText style={{ ...NAME_STYLE, marginLeft: px(NAME_SIZE) * -0.1 }}>
        République
      </SynthesisText>
      <SynthesisText style={NAME_STYLE}>Française</SynthesisText>
      <Svg width={px(31.5)} height={px(22.5)} viewBox="0 0 126 90" style={{ marginTop: px(4) }}>
        {MOTTO_GLYPHS.map(({ x, y, d }) => (
          <G key={`${x},${y}`} transform={`translate(${x}, ${y})`}>
            <Path fill="#000" d={d} />
          </G>
        ))}
      </Svg>
    </View>
  );
}
