import { Document } from "@react-pdf/renderer";
import { useState } from "react";

import type { ImpactsSynthesis } from "@/features/projects/core/impacts-synthesis/impactsSynthesis.types";
import type { ProjectFeatures } from "@/features/projects/core/projects.types";
import type { SiteMapImage } from "@/features/projects/core/site-map/SiteMapImageGateway";
import type { SiteFeatures } from "@/features/sites/core/site.types";

import { formatDate } from "./format";
import CostBenefitPage from "./pages/CostBenefitPage";
import SummaryPage from "./pages/SummaryPage";

type Props = {
  synthesis: ImpactsSynthesis;
  siteFeatures: SiteFeatures;
  projectFeatures: ProjectFeatures;
  // the map of the site in the identity card; without it the card has no map
  siteMap?: SiteMapImage;
};

const TOTAL_PAGES = 2;

// The two-page "Synthèse" export: the essentials of a project evaluation on one sheet, the
// cost-benefit analysis on the other.
export default function ImpactsSynthesisPdfDocument({
  synthesis,
  siteFeatures,
  projectFeatures,
  siteMap,
}: Props) {
  const [exportDate] = useState(() => formatDate(new Date()));
  // same rule as the detailed export
  const withDemoWatermark = siteFeatures.isExpressSite || projectFeatures.isExpress;

  return (
    <Document
      author="Bénéfriches - ADEME"
      title={`Synthèse Bénéfriches - Projet ${projectFeatures.name} - ${exportDate}`}
      language="fr"
    >
      <SummaryPage
        synthesis={synthesis}
        siteFeatures={siteFeatures}
        projectFeatures={projectFeatures}
        siteMap={siteMap}
        exportDate={exportDate}
        pageNumber={1}
        totalPages={TOTAL_PAGES}
        withDemoWatermark={withDemoWatermark}
      />
      <CostBenefitPage
        synthesis={synthesis}
        projectName={projectFeatures.name}
        siteName={siteFeatures.name}
        firstYearOfOperation={projectFeatures.firstYearOfOperation}
        pageNumber={2}
        totalPages={TOTAL_PAGES}
        withDemoWatermark={withDemoWatermark}
      />
    </Document>
  );
}
