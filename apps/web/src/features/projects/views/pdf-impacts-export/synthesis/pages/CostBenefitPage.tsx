import { View } from "@react-pdf/renderer";

import type { ImpactsSynthesis } from "@/features/projects/core/impacts-synthesis/impactsSynthesis.types";

import ActorBarsChart from "../charts/ActorBarsChart";
import CumulativeBalanceCurveChart from "../charts/CumulativeBalanceCurveChart";
import BlockHeading from "../components/BlockHeading";
import CostBenefitEquation from "../components/CostBenefitEquation";
import ReadingNote from "../components/ReadingNote";
import SynthesisPage from "../components/SynthesisPage";
import SynthesisText from "../components/SynthesisText";
import {
  getActorChartRows,
  getCostBenefitPageSubtitle,
  getCostBenefitPageTitle,
} from "../synthesisCopy";
import { A4_WIDTH, COLORS, font, px } from "../theme";

type Props = {
  synthesis: ImpactsSynthesis;
  projectName: string;
  siteName: string;
  firstYearOfOperation?: number;
  pageNumber: number;
  totalPages: number;
  withDemoWatermark: boolean;
};

const CONTENT_WIDTH = A4_WIDTH - 2 * px(44);

// Page 2: the cost-benefit analysis, as the app's "Analyse coût-bénéfices" tab tells it.
export default function CostBenefitPage({
  synthesis,
  projectName,
  siteName,
  firstYearOfOperation,
  pageNumber,
  totalPages,
  withDemoWatermark,
}: Props) {
  const { evaluationPeriodInYears, costBenefit, byBearer, detailsByBearer } = synthesis;
  const { breakEven, cumulativeBalanceByYear } = costBenefit;

  return (
    <SynthesisPage
      pageNumber={pageNumber}
      totalPages={totalPages}
      withDemoWatermark={withDemoWatermark}
      paddingTop={px(32)}
      gap={px(20)}
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          gap: px(16),
          borderBottomWidth: px(1),
          borderBottomColor: COLORS.border,
          paddingBottom: px(8),
          color: COLORS.textLight,
        }}
      >
        <SynthesisText style={{ flex: 1, ...font(11) }}>
          Projet « {projectName} » · {siteName}
        </SynthesisText>
        <SynthesisText style={{ flexShrink: 0, ...font(11) }}>
          Synthèse de l'évaluation
        </SynthesisText>
      </View>

      <View style={{ gap: px(4) }}>
        <SynthesisText style={{ ...font(28, 1.2), fontWeight: "bold" }}>
          {getCostBenefitPageTitle(evaluationPeriodInYears)}
        </SynthesisText>
        <SynthesisText style={{ ...font(14), color: COLORS.textMuted }}>
          {getCostBenefitPageSubtitle({ evaluationPeriodInYears, firstYearOfOperation })}
        </SynthesisText>
      </View>

      <View style={{ gap: px(10) }}>
        <BlockHeading>Balance coût-bénéfices</BlockHeading>
        <CostBenefitEquation costBenefit={costBenefit} byBearer={byBearer} />
        <View style={{ flexDirection: "row", alignItems: "flex-end", gap: px(4) }}>
          <SynthesisText style={{ ...font(14, 1.2), fontWeight: "bold" }}>
            Évolution de la balance coût-bénéfices
          </SynthesisText>
          <SynthesisText style={{ ...font(12, 1.2), color: COLORS.textLight }}>
            · total cumulé
          </SynthesisText>
        </View>
        <CumulativeBalanceCurveChart
          series={cumulativeBalanceByYear}
          breakEvenYear={breakEven.status === "compensated" ? breakEven.year : undefined}
          width={CONTENT_WIDTH}
        />
      </View>

      <View style={{ gap: px(8) }}>
        <BlockHeading>Répartition des coûts et bénéfices par acteur</BlockHeading>
        <ActorBarsChart
          groups={getActorChartRows({ byBearer, detailsByBearer })}
          width={CONTENT_WIDTH}
        />
      </View>

      <ReadingNote isDemo={withDemoWatermark} />
    </SynthesisPage>
  );
}
