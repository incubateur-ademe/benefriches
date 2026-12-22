import { render, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import {
  urbanProjectDevelopmentScoreMock,
  urbanProjectImpactMockMeta,
  urbanProjectImpactsResultDto,
} from "shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createStore } from "@/app/store/store";
import { InMemoryAnalytics } from "@/features/analytics/infrastructure/InMemoryAnalytics";
import { reconversionProjectImpactsAnalysisRequested } from "@/features/projects/application/project-impacts/actions";
import { MockProjectFeaturesService } from "@/features/projects/infrastructure/project-features-service/MockProjectFeaturesService";
import { MockReconversionProjectImpactsApi } from "@/features/projects/infrastructure/reconversion-project-impacts-service/MockReconversionProjectImpactsService";
import { InMemorySiteService } from "@/features/sites/infra/site-service/InMemorySiteService";
import { getTestAppDependencies } from "@/test/testAppDependencies";

import PdfExportDownload from ".";

// react-pdf does not render in jsdom: the file is considered generated right away,
// and the detailed report document, made of react-pdf components, is left out.
// The url is a fragment because jsdom cannot navigate to a blob when the file is downloaded.
vi.mock("@react-pdf/renderer", () => ({
  usePDF: () => [
    { url: "#generated-detailed-report-pdf", blob: { size: 250_000 }, loading: false, error: null },
  ],
}));
vi.mock("../../../pdf-impacts-export/pdf-export", () => ({
  default: () => null,
}));

const downloadedFileNames: string[] = [];
const waitForDownload = () =>
  waitFor(() => {
    expect(downloadedFileNames).not.toEqual([]);
  });

const PROJECT_ID = "5bd1c7cd-22e6-4c1c-8d50-41bca284ce05";
const SITE_ID = "13958ec7-0468-4ecb-8217-0cc80a82b633";

const selectedSections = {
  siteFeatures: false,
  projectFeatures: true,
  economicBalance: true,
  socioEconomicImpacts: false,
  socialImpacts: true,
  environmentalImpacts: true,
  aboutBenefriches: false,
};

const setupStoreWithProjectImpacts = async ({ projectName }: { projectName: string }) => {
  const projectFeaturesService = new MockProjectFeaturesService();
  projectFeaturesService.projectFeatures = {
    ...projectFeaturesService.projectFeatures,
    name: projectName,
  };
  const reconversionProjectImpacts = new MockReconversionProjectImpactsApi();
  reconversionProjectImpacts._setReconversionProjectImpacts({
    impacts: urbanProjectImpactsResultDto,
    contextData: urbanProjectImpactMockMeta,
    developmentScore: urbanProjectDevelopmentScoreMock,
  });
  const analyticsService = new InMemoryAnalytics();
  const store = createStore(
    getTestAppDependencies({
      siteService: new InMemorySiteService(),
      projectFeaturesService,
      reconversionProjectImpacts,
      analyticsService,
    }),
  );
  // The modal opens from the impacts page, where the project's impacts are already loaded.
  await store.dispatch(reconversionProjectImpactsAnalysisRequested({ projectId: PROJECT_ID }));

  return { store, reconversionProjectImpacts, analyticsService };
};

describe("PdfExportDownload (detailed report)", () => {
  beforeEach(() => {
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      downloadedFileNames.push(this.download);
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    downloadedFileNames.length = 0;
  });

  it("names the downloaded file after the export, the date and the project", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-03-05T10:00:00"));
    const { store } = await setupStoreWithProjectImpacts({ projectName: "Écoquartier de la gare" });

    render(
      <Provider store={store}>
        <PdfExportDownload
          projectId={PROJECT_ID}
          siteId={SITE_ID}
          selectedSections={selectedSections}
          onDownloaded={() => {}}
        />
      </Provider>,
    );

    await waitForDownload();
    expect(downloadedFileNames).toEqual([
      "Export Bénéfriches 05/03/2026 - Projet Écoquartier de la gare.pdf",
    ]);
  });

  it("reports a detailed report export with the selected sections once the file is downloaded", async () => {
    const { store, reconversionProjectImpacts, analyticsService } =
      await setupStoreWithProjectImpacts({ projectName: "Écoquartier de la gare" });

    render(
      <Provider store={store}>
        <PdfExportDownload
          projectId={PROJECT_ID}
          siteId={SITE_ID}
          selectedSections={selectedSections}
          onDownloaded={() => {}}
        />
      </Provider>,
    );

    await waitFor(() => {
      expect(reconversionProjectImpacts.reportedImpactsExports).toEqual([
        {
          reconversionProjectId: PROJECT_ID,
          impactsExport: {
            format: "pdf",
            document: "detailed_report",
            sections: {
              siteFeatures: false,
              projectFeatures: true,
              economicBalance: true,
              socioEconomicImpacts: false,
              socialImpacts: true,
              environmentalImpacts: true,
              aboutBenefriches: false,
            },
          },
        },
      ]);
    });
    expect(analyticsService._events).toEqual([
      { category: "impacts-export", action: "downloaded", name: "impacts-export-downloaded-pdf" },
    ]);
  });
});
