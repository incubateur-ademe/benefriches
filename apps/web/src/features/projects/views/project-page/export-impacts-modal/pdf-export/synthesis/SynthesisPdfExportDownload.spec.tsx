import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactElement } from "react";
import { Provider } from "react-redux";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createStore } from "@/app/store/store";
import { InMemoryAnalytics } from "@/features/analytics/infrastructure/InMemoryAnalytics";
import { reconversionProjectImpactsAnalysisRequested } from "@/features/projects/application/project-impacts/actions";
import {
  railwayFricheUrbanProjectContextData,
  railwayFricheUrbanProjectDevelopmentScore,
  railwayFricheUrbanProjectImpacts,
} from "@/features/projects/core/impacts-synthesis/__tests__/railwayFricheUrbanProject.fixture";
import type { SiteMapImage } from "@/features/projects/core/site-map/SiteMapImageGateway";
import { MockProjectFeaturesService } from "@/features/projects/infrastructure/project-features-service/MockProjectFeaturesService";
import { MockReconversionProjectImpactsApi } from "@/features/projects/infrastructure/reconversion-project-impacts-service/MockReconversionProjectImpactsService";
import { InMemorySiteMapImageService } from "@/features/projects/infrastructure/site-map-image-service/InMemorySiteMapImageService";
import { InMemorySiteService } from "@/features/sites/infra/site-service/InMemorySiteService";
import { getTestAppDependencies } from "@/test/testAppDependencies";

import SynthesisPdfExportDownload from ".";

// react-pdf does not render in jsdom: the file is considered generated right away,
// and the synthesis document, made of react-pdf components, is left out.
// The url is a fragment because jsdom cannot navigate to a blob when the link is clicked.
// Each document handed to react-pdf is recorded, to check what the generated file contains.
const { generatedDocuments } = vi.hoisted(() => ({
  generatedDocuments: [] as ReactElement<{ siteMap?: unknown }>[],
}));
vi.mock("@react-pdf/renderer", () => ({
  usePDF: ({ document }: { document: ReactElement<{ siteMap?: unknown }> }) => {
    generatedDocuments.push(document);
    return [
      { url: "#generated-synthesis-pdf", blob: { size: 250_000 }, loading: false, error: null },
    ];
  },
}));
vi.mock("../../../../pdf-impacts-export/synthesis/ImpactsSynthesisPdfDocument", () => ({
  default: () => null,
}));

const PROJECT_ID = "5bd1c7cd-22e6-4c1c-8d50-41bca284ce05";
const SITE_ID = "13958ec7-0468-4ecb-8217-0cc80a82b633";

const setupStoreWithProjectImpacts = async ({
  projectName,
  siteMapImageService = new InMemorySiteMapImageService(),
  contextData = railwayFricheUrbanProjectContextData,
}: {
  projectName: string;
  siteMapImageService?: InMemorySiteMapImageService;
  contextData?: typeof railwayFricheUrbanProjectContextData;
}) => {
  const projectFeaturesService = new MockProjectFeaturesService();
  projectFeaturesService.projectFeatures = {
    ...projectFeaturesService.projectFeatures,
    name: projectName,
  };
  const reconversionProjectImpacts = new MockReconversionProjectImpactsApi();
  reconversionProjectImpacts._setReconversionProjectImpacts({
    impacts: railwayFricheUrbanProjectImpacts,
    contextData,
    developmentScore: railwayFricheUrbanProjectDevelopmentScore,
  });
  const analyticsService = new InMemoryAnalytics();
  const store = createStore(
    getTestAppDependencies({
      siteService: new InMemorySiteService(),
      projectFeaturesService,
      reconversionProjectImpacts,
      analyticsService,
      siteMapImageService,
    }),
  );
  // The modal opens from the impacts page, where the project's impacts are already loaded.
  await store.dispatch(reconversionProjectImpactsAnalysisRequested({ projectId: PROJECT_ID }));

  return { store, reconversionProjectImpacts, analyticsService };
};

describe("SynthesisPdfExportDownload", () => {
  afterEach(() => {
    vi.useRealTimers();
    generatedDocuments.length = 0;
  });

  it("names the downloaded file after the synthesis, the date and the project", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-03-05T10:00:00"));
    const { store } = await setupStoreWithProjectImpacts({ projectName: "Écoquartier de la gare" });

    render(
      <Provider store={store}>
        <SynthesisPdfExportDownload
          projectId={PROJECT_ID}
          siteId={SITE_ID}
          onDownloadAvailable={() => {}}
        />
      </Provider>,
    );

    const downloadLink = await screen.findByRole("link", { name: /Télécharger le document/ });
    expect(downloadLink).toHaveAttribute(
      "download",
      "Synthèse Bénéfriches 05/03/2026 - Projet Écoquartier de la gare.pdf",
    );
  });

  it("reports a synthesis export when the user downloads the file", async () => {
    const { store, reconversionProjectImpacts, analyticsService } =
      await setupStoreWithProjectImpacts({ projectName: "Écoquartier de la gare" });

    render(
      <Provider store={store}>
        <SynthesisPdfExportDownload
          projectId={PROJECT_ID}
          siteId={SITE_ID}
          onDownloadAvailable={() => {}}
        />
      </Provider>,
    );

    fireEvent.click(await screen.findByRole("link", { name: /Télécharger le document/ }));

    await waitFor(() => {
      expect(reconversionProjectImpacts.reportedImpactsExports).toEqual([
        {
          reconversionProjectId: PROJECT_ID,
          impactsExport: { format: "pdf", document: "synthesis" },
        },
      ]);
    });
    expect(analyticsService._events).toEqual([
      { category: "impacts-export", action: "downloaded", name: "impacts-export-downloaded-pdf" },
    ]);
  });

  it("makes the download available once the file is generated", async () => {
    const { store } = await setupStoreWithProjectImpacts({ projectName: "Écoquartier de la gare" });
    const onDownloadAvailable = vi.fn();

    render(
      <Provider store={store}>
        <SynthesisPdfExportDownload
          projectId={PROJECT_ID}
          siteId={SITE_ID}
          onDownloadAvailable={onDownloadAvailable}
        />
      </Provider>,
    );

    await screen.findByRole("link", { name: /Télécharger le document/ });
    expect(onDownloadAvailable).toHaveBeenCalled();
  });

  it("generates the document once, with the map of the site, after waiting for the map", async () => {
    const siteMapImageService = new InMemorySiteMapImageService();
    let sendSiteMap: ((image: SiteMapImage) => void) | undefined;
    siteMapImageService._willAnswerWith(
      new Promise((resolve) => {
        sendSiteMap = resolve;
      }),
    );
    const { store } = await setupStoreWithProjectImpacts({
      projectName: "Écoquartier de la gare",
      siteMapImageService,
    });

    render(
      <Provider store={store}>
        <SynthesisPdfExportDownload
          projectId={PROJECT_ID}
          siteId={SITE_ID}
          onDownloadAvailable={() => {}}
        />
      </Provider>,
    );

    // The site of the fixture project is in Segré-en-Anjou Bleu.
    await waitFor(() => {
      expect(siteMapImageService.requestedLocations).toEqual([{ lat: 47.68, long: -0.87 }]);
    });
    expect(screen.getByText("Génération du document...")).toBeInTheDocument();
    expect(generatedDocuments).toEqual([]);

    sendSiteMap?.({
      imageDataUrl: "data:image/png;base64,c2l0ZS1tYXA=",
      attribution: "© les contributeurs d’OpenStreetMap",
      attributionUrl: "https://www.openstreetmap.org/copyright",
    });

    await screen.findByRole("link", { name: /Télécharger le document/ });
    expect(new Set(generatedDocuments.map((document) => document.props.siteMap))).toEqual(
      new Set([
        {
          imageDataUrl: "data:image/png;base64,c2l0ZS1tYXA=",
          attribution: "© les contributeurs d’OpenStreetMap",
          attributionUrl: "https://www.openstreetmap.org/copyright",
        },
      ]),
    );
  });

  it("generates the document without a map when the map of the site cannot be produced", async () => {
    const siteMapImageService = new InMemorySiteMapImageService();
    siteMapImageService._willFail(new Error("Map tile could not be loaded"));
    const { store } = await setupStoreWithProjectImpacts({
      projectName: "Écoquartier de la gare",
      siteMapImageService,
    });

    render(
      <Provider store={store}>
        <SynthesisPdfExportDownload
          projectId={PROJECT_ID}
          siteId={SITE_ID}
          onDownloadAvailable={() => {}}
        />
      </Provider>,
    );

    await screen.findByRole("link", { name: /Télécharger le document/ });
    expect(new Set(generatedDocuments.map((document) => document.props.siteMap))).toEqual(
      new Set([undefined]),
    );
  });

  it("generates the document straight away, without a map, when the site has no coordinates", async () => {
    const siteMapImageService = new InMemorySiteMapImageService();
    // The DTO types the coordinates as required, but sites may come without them.
    const { store } = await setupStoreWithProjectImpacts({
      projectName: "Écoquartier de la gare",
      siteMapImageService,
      contextData: {
        ...railwayFricheUrbanProjectContextData,
        siteAddress: {
          label: "Segré-en-Anjou Bleu",
        } as typeof railwayFricheUrbanProjectContextData.siteAddress,
      },
    });

    render(
      <Provider store={store}>
        <SynthesisPdfExportDownload
          projectId={PROJECT_ID}
          siteId={SITE_ID}
          onDownloadAvailable={() => {}}
        />
      </Provider>,
    );

    await screen.findByRole("link", { name: /Télécharger le document/ });
    expect(siteMapImageService.requestedLocations).toEqual([]);
    expect(new Set(generatedDocuments.map((document) => document.props.siteMap))).toEqual(
      new Set([undefined]),
    );
  });

  it("waits for the map of the new location when the site's coordinates change", async () => {
    const siteMapImageService = new InMemorySiteMapImageService();
    siteMapImageService._willReturn({
      imageDataUrl: "data:image/png;base64,c2VncsOp",
      attribution: "© les contributeurs d’OpenStreetMap",
      attributionUrl: "https://www.openstreetmap.org/copyright",
    });
    const { store, reconversionProjectImpacts } = await setupStoreWithProjectImpacts({
      projectName: "Écoquartier de la gare",
      siteMapImageService,
    });
    render(
      <Provider store={store}>
        <SynthesisPdfExportDownload
          projectId={PROJECT_ID}
          siteId={SITE_ID}
          onDownloadAvailable={() => {}}
        />
      </Provider>,
    );
    await screen.findByRole("link", { name: /Télécharger le document/ });

    // The impacts are reloaded for a site in Angers, whose map has not arrived yet.
    let sendAngersSiteMap: ((image: SiteMapImage) => void) | undefined;
    siteMapImageService._willAnswerWith(
      new Promise((resolve) => {
        sendAngersSiteMap = resolve;
      }),
    );
    reconversionProjectImpacts._setReconversionProjectImpacts({
      impacts: railwayFricheUrbanProjectImpacts,
      contextData: {
        ...railwayFricheUrbanProjectContextData,
        siteAddress: { lat: 47.47, long: -0.55, label: "Angers" },
      },
      developmentScore: railwayFricheUrbanProjectDevelopmentScore,
    });
    await act(async () => {
      await store.dispatch(reconversionProjectImpactsAnalysisRequested({ projectId: PROJECT_ID }));
    });
    generatedDocuments.length = 0;

    expect(siteMapImageService.requestedLocations).toEqual([
      { lat: 47.68, long: -0.87 },
      { lat: 47.47, long: -0.55 },
    ]);
    expect(screen.getByText("Génération du document...")).toBeInTheDocument();
    expect(generatedDocuments).toEqual([]);

    sendAngersSiteMap?.({
      imageDataUrl: "data:image/png;base64,YW5nZXJz",
      attribution: "© les contributeurs d’OpenStreetMap",
      attributionUrl: "https://www.openstreetmap.org/copyright",
    });

    await screen.findByRole("link", { name: /Télécharger le document/ });
    expect(new Set(generatedDocuments.map((document) => document.props.siteMap))).toEqual(
      new Set([
        {
          imageDataUrl: "data:image/png;base64,YW5nZXJz",
          attribution: "© les contributeurs d’OpenStreetMap",
          attributionUrl: "https://www.openstreetmap.org/copyright",
        },
      ]),
    );
  });
});
