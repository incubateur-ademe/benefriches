import { Image, View } from "@react-pdf/renderer";

import type { ImpactsSynthesis } from "@/features/projects/core/impacts-synthesis/impactsSynthesis.types";
import type { ProjectFeatures } from "@/features/projects/core/projects.types";
import type { SiteMapImage } from "@/features/projects/core/site-map/SiteMapImageGateway";
import type { SiteFeatures } from "@/features/sites/core/site.types";

import IdentityCard from "../components/IdentityCard";
import KeyFigures from "../components/KeyFigures";
import ScoreBlock from "../components/ScoreBlock";
import StateLogo from "../components/StateLogo";
import SummaryCards from "../components/SummaryCards";
import SynthesisPage from "../components/SynthesisPage";
import SynthesisText from "../components/SynthesisText";
import { getSummarySubtitle } from "../synthesisCopy";
import { COLORS, font, px } from "../theme";

type Props = {
  synthesis: ImpactsSynthesis;
  siteFeatures: SiteFeatures;
  projectFeatures: ProjectFeatures;
  siteMap: SiteMapImage | undefined;
  exportDate: string;
  pageNumber: number;
  totalPages: number;
  withDemoWatermark: boolean;
};

// a long project name on two lines must leave room for the rest of the page
const LONG_PROJECT_NAME_LENGTH = 40;

// Page 1: what to remember of the evaluation, readable without the rest of the export.
export default function SummaryPage({
  synthesis,
  siteFeatures,
  projectFeatures,
  siteMap,
  exportDate,
  pageNumber,
  totalPages,
  withDemoWatermark,
}: Props) {
  return (
    <SynthesisPage
      pageNumber={pageNumber}
      totalPages={totalPages}
      withDemoWatermark={withDemoWatermark}
      paddingTop={px(24)}
      paddingBottom={px(18)}
      gap={px(12)}
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "flex-end",
          gap: px(24),
          paddingBottom: px(12),
          borderBottomWidth: px(1),
          borderBottomColor: COLORS.border,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: px(28) }}>
          <StateLogo />
          <Image src="/img/logos/logo-ademe.png" style={{ height: px(52) }} />
          <Image src="/img/logos/logo-benefriches.png" style={{ height: px(21) }} />
        </View>
        <SynthesisText style={{ ...font(11), color: COLORS.textLight }}>
          Synthèse de l'évaluation · exportée le {exportDate}
        </SynthesisText>
      </View>

      <View style={{ gap: px(5) }}>
        <SynthesisText
          style={{
            ...font(11),
            fontWeight: "bold",
            letterSpacing: px(11) * 0.08,
            textTransform: "uppercase",
            color: COLORS.blueFrance,
          }}
        >
          Évaluation des impacts du projet
        </SynthesisText>
        <SynthesisText
          style={{
            ...font(projectFeatures.name.length > LONG_PROJECT_NAME_LENGTH ? 24 : 34, 1.15),
            fontWeight: "bold",
          }}
        >
          {projectFeatures.name}
        </SynthesisText>
        <SynthesisText style={{ ...font(14, 1.5), color: COLORS.textMuted }}>
          {getSummarySubtitle({
            siteName: siteFeatures.name,
            siteAddress: siteFeatures.address,
            evaluationPeriodInYears: synthesis.evaluationPeriodInYears,
            firstYearOfOperation: projectFeatures.firstYearOfOperation,
          })}
        </SynthesisText>
      </View>

      <ScoreBlock score={synthesis.score} />
      <SummaryCards
        breakEven={synthesis.costBenefit.breakEven}
        avoidedCosts={synthesis.avoidedCosts}
      />
      <KeyFigures keyFigures={synthesis.keyFigures} siteNature={siteFeatures.nature} />
      <IdentityCard
        siteFeatures={siteFeatures}
        projectFeatures={projectFeatures}
        siteMap={siteMap}
      />
    </SynthesisPage>
  );
}
