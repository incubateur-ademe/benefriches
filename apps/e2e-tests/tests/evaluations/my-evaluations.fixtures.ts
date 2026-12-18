import { test as authTest } from "../../fixtures/auth.fixtures";
import {
  createCustomUrbanProjectViaApi,
  type TestUrbanProject,
} from "../../fixtures/helpers/reconversion-project-creation.helpers";
import {
  createCustomSiteViaApi,
  createDemoSiteViaApi,
  type FricheCustomSiteDto,
  type TestSite,
} from "../../fixtures/helpers/site-creation.helpers";
import { MyEvaluationsPage } from "../../pages/MyEvaluationsPage";

type MyEvaluationsFixtures = {
  myEvaluationsPage: MyEvaluationsPage;
};

const CUSTOM_SITE_DATA: Omit<FricheCustomSiteDto, "id"> = {
  address: {
    city: "Segré-en-Anjou Bleu",
    cityCode: "49331",
    postCode: "49500",
    streetNumber: "2",
    long: -0.846339,
    lat: 47.710424,
    banId: "49331",
    value: "Segré-en-Anjou Bleu",
  },
  nature: "FRICHE",
  fricheActivity: "RAILWAY",
  soilsDistribution: {
    BUILDINGS: 5000,
    MINERAL_SOIL: 5000,
  },
  yearlyExpenses: [],
  yearlyIncomes: [],
  owner: { structureType: "municipality", name: "Mairie de Segré-en-Anjou Bleu" },
  name: "Friche ferroviaire de Segré",
};

export const test = authTest.extend<MyEvaluationsFixtures>({
  myEvaluationsPage: async ({ authenticatedPage }, use) => {
    const myEvaluationsPage = new MyEvaluationsPage(authenticatedPage);
    await use(myEvaluationsPage);
  },
});

// Extended fixture with two test sites (one demo, one custom)
export const testWithSites = test.extend<{ testSites: TestSite[] }>({
  testSites: async ({ authenticatedApiClient }, use) => {
    const [demoSite, customSite] = await Promise.all([
      createDemoSiteViaApi(authenticatedApiClient)({
        nature: "FRICHE",
        fricheActivity: "RAILWAY",
        surfaceArea: 15000,
        address: {
          banId: "31070",
          value: "Blajan",
          city: "Blajan",
          cityCode: "31070",
          postCode: "31350",
          long: 0.652416,
          lat: 43.260128,
        },
      }),
      createCustomSiteViaApi(authenticatedApiClient)({
        ...CUSTOM_SITE_DATA,
        name: "Friche ferroviaire de Segré",
      }),
    ]);

    const testSites = [demoSite, customSite];
    await use(testSites);
  },
});

export const PROJECT_SITE_NAME = "Friche ferroviaire de Segré";

// A custom site with two custom urban projects, the newer one listed first
export const testWithProjects = test.extend<{ testProjects: TestUrbanProject[] }>({
  testProjects: async ({ authenticatedApiClient }, use) => {
    const site = await createCustomSiteViaApi(authenticatedApiClient)({
      ...CUSTOM_SITE_DATA,
      name: PROJECT_SITE_NAME,
    });
    const createUrbanProject = (name: string) =>
      createCustomUrbanProjectViaApi(authenticatedApiClient)({
        id: crypto.randomUUID(),
        relatedSiteId: site.id,
        name,
        buildingsFloorAreaDistribution: { RESIDENTIAL: 500, LOCAL_STORE: 500 },
      });
    const olderProject = await createUrbanProject("Écoquartier de Segré");
    const newerProject = await createUrbanProject("Quartier de la gare");
    await use([newerProject, olderProject]);
  },
});

export { expect } from "@playwright/test";
