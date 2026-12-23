import { createStore } from "@/app/store/store";
import { fetchSiteFeatures } from "@/features/sites/core/fetchSiteFeatures.action";
import { InMemorySiteService } from "@/features/sites/infra/site-service/InMemorySiteService";
import { getTestAppDependencies } from "@/test/testAppDependencies";

import { fetchProjectFeatures } from "../../application/project-features/projectFeatures.actions";
import {
  evaluationPeriodUpdated,
  reconversionProjectImpactsAnalysisRequested,
} from "../../application/project-impacts/actions";
import { MockProjectFeaturesService } from "../../infrastructure/project-features-service/MockProjectFeaturesService";
import { MockReconversionProjectImpactsApi } from "../../infrastructure/reconversion-project-impacts-service/MockReconversionProjectImpactsService";
import { railwayFricheUrbanProjectEvaluation } from "./__tests__/railwayFricheUrbanProject.fixture";
import { selectImpactsSynthesisExportViewData } from "./impactsSynthesis.selectors";

const PROJECT_ID = "5bd1c7cd-22e6-4c1c-8d50-41bca284ce05";
const SITE_ID = "13958ec7-0468-4ecb-8217-0cc80a82b633";

// The fixture comes out of the shared impacts computation, so its amounts are not round:
// expected amounts are given to the nearest euro.
const about = (amount: number): number => expect.closeTo(amount, 0) as number;

const buildImpactsServiceWithRailwayFricheProject = () => {
  const reconversionProjectImpacts = new MockReconversionProjectImpactsApi();
  reconversionProjectImpacts._setReconversionProjectImpacts(railwayFricheUrbanProjectEvaluation);
  return reconversionProjectImpacts;
};

describe("selectImpactsSynthesisExportViewData", () => {
  it("is idle with nothing to export before the features are requested", () => {
    const store = createStore(getTestAppDependencies());

    expect(selectImpactsSynthesisExportViewData(store.getState())).toEqual({
      loadingState: "idle",
      synthesis: undefined,
      siteFeatures: undefined,
      projectFeatures: undefined,
      isSiteMapSettled: true,
    });
  });

  it("is loading while the project and site features are being fetched", async () => {
    const store = createStore(
      getTestAppDependencies({
        reconversionProjectImpacts: buildImpactsServiceWithRailwayFricheProject(),
      }),
    );
    await store.dispatch(reconversionProjectImpactsAnalysisRequested({ projectId: PROJECT_ID }));

    const projectFeaturesRequest = store.dispatch(fetchProjectFeatures({ projectId: PROJECT_ID }));
    const siteFeaturesRequest = store.dispatch(fetchSiteFeatures({ siteId: SITE_ID }));

    expect(selectImpactsSynthesisExportViewData(store.getState()).loadingState).toEqual("loading");
    await Promise.all([projectFeaturesRequest, siteFeaturesRequest]);
  });

  it("is loading with no synthesis when the features are there before the impacts are requested", async () => {
    const siteService = new InMemorySiteService();
    const projectFeaturesService = new MockProjectFeaturesService();
    const store = createStore(getTestAppDependencies({ siteService, projectFeaturesService }));

    await store.dispatch(fetchProjectFeatures({ projectId: PROJECT_ID }));
    await store.dispatch(fetchSiteFeatures({ siteId: SITE_ID }));

    expect(selectImpactsSynthesisExportViewData(store.getState())).toEqual({
      loadingState: "loading",
      synthesis: undefined,
      siteFeatures: siteService.siteFeatures,
      projectFeatures: projectFeaturesService.projectFeatures,
      isSiteMapSettled: true,
    });
  });

  it("is loading while the impacts are being fetched after the features", async () => {
    const store = createStore(
      getTestAppDependencies({
        reconversionProjectImpacts: buildImpactsServiceWithRailwayFricheProject(),
      }),
    );
    await store.dispatch(fetchProjectFeatures({ projectId: PROJECT_ID }));
    await store.dispatch(fetchSiteFeatures({ siteId: SITE_ID }));

    const impactsRequest = store.dispatch(
      reconversionProjectImpactsAnalysisRequested({ projectId: PROJECT_ID }),
    );

    expect(selectImpactsSynthesisExportViewData(store.getState()).loadingState).toEqual("loading");
    await impactsRequest;
  });

  it("is in error when the impacts cannot be fetched", async () => {
    const store = createStore(
      getTestAppDependencies({
        reconversionProjectImpacts: {
          getReconversionProjectImpacts: () => Promise.reject(new Error("impacts unavailable")),
          reportImpactsExported: () => Promise.resolve(),
        },
      }),
    );

    await store.dispatch(reconversionProjectImpactsAnalysisRequested({ projectId: PROJECT_ID }));
    await store.dispatch(fetchProjectFeatures({ projectId: PROJECT_ID }));
    await store.dispatch(fetchSiteFeatures({ siteId: SITE_ID }));

    expect(selectImpactsSynthesisExportViewData(store.getState()).loadingState).toEqual("error");
  });

  it("is in error when the project does not exist", async () => {
    const reconversionProjectImpacts = new MockReconversionProjectImpactsApi();
    reconversionProjectImpacts._setReconversionProjectNotFound();
    const store = createStore(getTestAppDependencies({ reconversionProjectImpacts }));

    await store.dispatch(reconversionProjectImpactsAnalysisRequested({ projectId: PROJECT_ID }));
    await store.dispatch(fetchProjectFeatures({ projectId: PROJECT_ID }));
    await store.dispatch(fetchSiteFeatures({ siteId: SITE_ID }));

    expect(selectImpactsSynthesisExportViewData(store.getState()).loadingState).toEqual("error");
  });

  it("is in error when the project features cannot be fetched", async () => {
    const siteService = new InMemorySiteService();
    const store = createStore(
      getTestAppDependencies({
        siteService,
        reconversionProjectImpacts: buildImpactsServiceWithRailwayFricheProject(),
        projectFeaturesService: {
          getById: () => Promise.reject(new Error("project features unavailable")),
        },
      }),
    );

    await store.dispatch(reconversionProjectImpactsAnalysisRequested({ projectId: PROJECT_ID }));
    await store.dispatch(fetchProjectFeatures({ projectId: PROJECT_ID }));
    await store.dispatch(fetchSiteFeatures({ siteId: SITE_ID }));

    const viewData = selectImpactsSynthesisExportViewData(store.getState());
    expect({
      loadingState: viewData.loadingState,
      siteFeatures: viewData.siteFeatures,
      projectFeatures: viewData.projectFeatures,
    }).toEqual({
      loadingState: "error",
      siteFeatures: siteService.siteFeatures,
      projectFeatures: undefined,
    });
  });

  it("gives the synthesis of the impacts over the chosen evaluation period", async () => {
    const siteService = new InMemorySiteService();
    const projectFeaturesService = new MockProjectFeaturesService();
    const store = createStore(
      getTestAppDependencies({
        siteService,
        projectFeaturesService,
        reconversionProjectImpacts: buildImpactsServiceWithRailwayFricheProject(),
      }),
    );

    await store.dispatch(reconversionProjectImpactsAnalysisRequested({ projectId: PROJECT_ID }));
    await store.dispatch(fetchProjectFeatures({ projectId: PROJECT_ID }));
    await store.dispatch(fetchSiteFeatures({ siteId: SITE_ID }));
    store.dispatch(evaluationPeriodUpdated(10));

    // Over 10 years instead of the 50 computed: the cost of the operation is paid once, the
    // yearly impacts (taxes, roads maintenance, ecosystem services) stop after 10 years.
    expect(selectImpactsSynthesisExportViewData(store.getState())).toEqual({
      loadingState: "success",
      siteFeatures: siteService.siteFeatures,
      projectFeatures: projectFeaturesService.projectFeatures,
      // the coordinates the Aperçu tab's map reads
      siteLocation: { lat: 47.68, long: -0.87 },
      // not requested yet
      isSiteMapSettled: false,
      synthesis: {
        evaluationPeriodInYears: 10,
        score: {
          letterGrade: "B",
          letterGradeWithModifiers: "B+",
          title: "Projet à impact positif",
          body: "Notamment sur les finances publiques, l'emploi, la qualité de vie des riverains et l'environnement.",
          families: [
            { key: "localAuthorityEconomicScore", letterGrade: "B", letterGradeWithModifiers: "B" },
            { key: "fullTimeJobsScore", letterGrade: "B", letterGradeWithModifiers: "B" },
            {
              key: "localPeopleQualityOfLifeScore",
              letterGrade: "A",
              letterGradeWithModifiers: "A",
            },
            { key: "environmentScore", letterGrade: "B", letterGradeWithModifiers: "B" },
          ],
        },
        keyFigures: [
          {
            kind: "fullTimeJobs",
            value: 21.7,
            operationsFullTimeJobs: 21.7,
            siteStatuQuoFullTimeJobs: 0,
          },
          {
            kind: "greenSoilsSurface",
            value: 6000,
            decontaminatedSurfaceArea: 3000,
            siteSurfaceArea: 10000,
          },
          {
            kind: "localAuthorityFinances",
            value: about(390225),
            mainImpact: { name: "taxesIncome", amount: about(455272) },
          },
        ],
        costBenefit: {
          economicBalanceTotal: -351999,
          socioEconomicImpactsTotal: about(392417),
          total: about(40418),
          breakEven: {
            status: "compensated",
            headline: "En 8 ans",
            title: "Coût de l'opération compensé",
            body: "Les impacts socio-économiques compenseront le coût de l'opération en 2037.",
            year: 2037,
          },
          cumulativeBalanceByYear: [
            { year: 2029, amount: about(-287230) },
            { year: 2030, amount: about(-246351) },
            { year: 2031, amount: about(-206666) },
            { year: 2032, amount: about(-168141) },
            { year: 2033, amount: about(-130743) },
            { year: 2034, amount: about(-94441) },
            { year: 2035, amount: about(-59204) },
            { year: 2036, amount: about(-25001) },
            { year: 2037, amount: about(8197) },
            { year: 2038, amount: about(40418) },
          ],
        },
        byBearer: {
          developer: { name: "Anjou Aménagement", amount: -351999 },
          localAuthority: about(390225),
          localPeopleOrCompany: about(1798),
          humanity: about(394),
        },
        detailsByBearer: {
          developer: [
            { name: "realEstateAcquisition", amount: -162000 },
            { name: "urbanProjectInstallation", amount: -189999 },
          ],
          localAuthority: [
            { name: "taxesIncome", amount: about(455272) },
            { name: "municipalityExpenses", amount: about(-65047) },
          ],
        },
        avoidedCosts: {
          headline: "+455\u202f272\u00a0€",
          title: "Gains pour la collectivité",
          body: "grâce aux recettes fiscales supplémentaires",
          isPositive: true,
        },
      },
    });
  });

  it("has no site location when the impacts are not loaded", () => {
    const store = createStore(getTestAppDependencies());

    expect(selectImpactsSynthesisExportViewData(store.getState()).siteLocation).toBeUndefined();
  });

  // The DTO types the coordinates as required, but the Aperçu tab's map treats them as optional.
  it("has no site location when the site address has no coordinates", async () => {
    const { contextData } = railwayFricheUrbanProjectEvaluation;
    const reconversionProjectImpacts = new MockReconversionProjectImpactsApi();
    reconversionProjectImpacts._setReconversionProjectImpacts({
      ...railwayFricheUrbanProjectEvaluation,
      contextData: {
        ...contextData,
        siteAddress: { label: contextData.siteAddress.label } as typeof contextData.siteAddress,
      },
    });
    const store = createStore(getTestAppDependencies({ reconversionProjectImpacts }));

    await store.dispatch(reconversionProjectImpactsAnalysisRequested({ projectId: PROJECT_ID }));

    expect(selectImpactsSynthesisExportViewData(store.getState()).siteLocation).toBeUndefined();
  });

  it("has no site location when only one coordinate is known", async () => {
    const { contextData } = railwayFricheUrbanProjectEvaluation;
    const reconversionProjectImpacts = new MockReconversionProjectImpactsApi();
    reconversionProjectImpacts._setReconversionProjectImpacts({
      ...railwayFricheUrbanProjectEvaluation,
      contextData: {
        ...contextData,
        siteAddress: {
          ...contextData.siteAddress,
          long: undefined,
        } as unknown as typeof contextData.siteAddress,
      },
    });
    const store = createStore(getTestAppDependencies({ reconversionProjectImpacts }));

    await store.dispatch(reconversionProjectImpactsAnalysisRequested({ projectId: PROJECT_ID }));

    expect(selectImpactsSynthesisExportViewData(store.getState()).siteLocation).toBeUndefined();
  });
});
