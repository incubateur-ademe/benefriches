import { Image, Link, View } from "@react-pdf/renderer";

import type { ProjectFeatures } from "@/features/projects/core/projects.types";
import type { SiteMapImage } from "@/features/projects/core/site-map/SiteMapImageGateway";
import type { SiteFeatures } from "@/features/sites/core/site.types";

import { getProjectIdentityRows, getSiteIdentityRows, type IdentityRow } from "../identityCard";
import { COLORS, font, px } from "../theme";
import SynthesisText from "./SynthesisText";

type Props = {
  siteFeatures: SiteFeatures;
  projectFeatures: ProjectFeatures;
  siteMap?: SiteMapImage;
};

const CARD_RADIUS = px(16);
const BORDER_WIDTH = px(1);

const IdentityColumn = ({
  title,
  rows,
  side,
}: {
  title: string;
  rows: IdentityRow[];
  side: "left" | "right";
}) => (
  <View
    style={{
      flex: 1,
      paddingTop: px(8),
      paddingBottom: px(6),
      paddingLeft: side === "left" ? px(16) : px(14),
      paddingRight: side === "left" ? px(14) : px(16),
    }}
  >
    <SynthesisText
      style={{ ...font(13), fontWeight: "bold", color: COLORS.blueFrance, marginBottom: px(1) }}
    >
      {title}
    </SynthesisText>
    {rows.map(({ label, value }, index) => (
      <View
        key={label}
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          gap: px(8),
          paddingVertical: px(2),
          ...(index < rows.length - 1 && {
            borderBottomWidth: px(1),
            borderBottomColor: COLORS.divider,
          }),
        }}
      >
        {/* the label and its value share the row: a long one of either takes a second line */}
        <SynthesisText style={{ flex: 1, ...font(12), color: COLORS.textMuted }}>
          {label}
        </SynthesisText>
        <SynthesisText
          style={{
            flexShrink: 1,
            maxWidth: "60%",
            ...font(12),
            fontWeight: "medium",
            textAlign: "right",
          }}
        >
          {value}
        </SynthesisText>
      </View>
    ))}
  </View>
);

// The map fills its column, cut to the card's rounded corners; the attribution sits at its foot,
// away from the pin in the middle.
const MapColumn = ({ siteMap }: { siteMap: SiteMapImage }) => {
  const innerRadius = CARD_RADIUS - BORDER_WIDTH;
  return (
    <View
      style={{
        width: px(130),
        flexShrink: 0,
        borderRightWidth: BORDER_WIDTH,
        borderRightColor: COLORS.border,
      }}
    >
      <Image
        src={siteMap.imageDataUrl}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          objectFit: "cover",
          borderTopLeftRadius: innerRadius,
          borderBottomLeftRadius: innerRadius,
        }}
      />
      <View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          paddingVertical: px(2),
          paddingHorizontal: px(6),
          backgroundColor: "rgba(255, 255, 255, 0.8)",
          borderBottomLeftRadius: innerRadius,
        }}
      >
        {/* the credit the tile provider requires, linked to its terms */}
        <Link src={siteMap.attributionUrl} style={{ textDecoration: "none" }}>
          <SynthesisText style={{ ...font(8, 1.3), color: COLORS.textMuted }}>
            {siteMap.attribution}
          </SynthesisText>
        </Link>
      </View>
    </View>
  );
};

export default function IdentityCard({ siteFeatures, projectFeatures, siteMap }: Props) {
  return (
    // with a map the card takes the rest of the page, for a larger map; without one it holds its
    // rows only
    <View style={{ flexGrow: siteMap ? 1 : 0, gap: px(8) }}>
      <SynthesisText style={{ ...font(17, 1.2), fontWeight: "bold" }}>
        Fiche d'identité
      </SynthesisText>
      <View
        style={{
          flexGrow: 1,
          flexDirection: "row",
          borderWidth: BORDER_WIDTH,
          borderColor: COLORS.border,
          borderRadius: CARD_RADIUS,
          overflow: "hidden",
        }}
      >
        {siteMap && <MapColumn siteMap={siteMap} />}
        {/* the two columns start level with each other, centred together in the card; the line
        between them runs its full height */}
        <View style={{ flex: 1, justifyContent: "center" }}>
          <View
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              left: "50%",
              width: BORDER_WIDTH,
              backgroundColor: COLORS.divider,
            }}
          />
          <View style={{ flexDirection: "row" }}>
            <IdentityColumn
              title="Le site aujourd'hui"
              rows={getSiteIdentityRows(siteFeatures)}
              side="left"
            />
            <IdentityColumn
              title="Le projet"
              rows={getProjectIdentityRows(projectFeatures)}
              side="right"
            />
          </View>
        </View>
      </View>
    </View>
  );
}
