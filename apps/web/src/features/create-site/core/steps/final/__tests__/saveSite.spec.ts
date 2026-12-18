import { InMemoryAnalytics } from "@/features/analytics/infrastructure/InMemoryAnalytics";
import { buildUser } from "@/features/onboarding/core/user.mock";

import { InMemoryCreateSiteService } from "../../../../infrastructure/create-site-service/inMemoryCreateSiteApi";
import { StoreBuilder, expectCurrentStep } from "../../../__tests__/creation-steps/testUtils";
import { customFormActions } from "../../../custom/custom.actions";
import {
  fricheWithExhaustiveData,
  fricheWithMinimalData,
  siteWithMinimalData,
} from "../../../siteData.mock";
import type { SiteCreationData } from "../../../siteFoncier.types";
import { customSiteSaved } from "../final.actions";
import { selectSiteCreationResultViewData } from "../final.selectors";

describe("Save created site", () => {
  describe("custom creation", () => {
    it("should be in error state when site data in store is not valid (missing name)", async () => {
      const siteData = { ...siteWithMinimalData, name: undefined };
      const store = new StoreBuilder().withCreationData(siteData).build();
      await store.dispatch(customSiteSaved());

      expectCurrentStep(store, "CREATION_RESULT");
      expect(store.getState().siteCreation.saveLoadingState).toEqual("error");
    });

    it("should be in error state when createSiteService fails", async () => {
      const failingCreateService = new InMemoryCreateSiteService();
      failingCreateService.shouldFailOnCall();

      const store = new StoreBuilder()
        .withCreationData(siteWithMinimalData)
        .withAppDependencies({ createSiteService: failingCreateService })
        .withCurrentUser(buildUser())
        .build();
      await store.dispatch(customSiteSaved());

      expectCurrentStep(store, "CREATION_RESULT");
      expect(store.getState().siteCreation.saveLoadingState).toEqual("error");
    });

    it("should track site creation once saved", async () => {
      const analyticsService = new InMemoryAnalytics();
      const store = new StoreBuilder()
        .withCreationData(siteWithMinimalData)
        .withCurrentUser(buildUser())
        .withAppDependencies({ analyticsService })
        .build();
      await store.dispatch(customSiteSaved());

      expect(analyticsService._events).toEqual([
        { category: "site-creation", action: "created", name: "site-created-custom" },
      ]);
    });

    it("should not track site creation when saving fails", async () => {
      const failingCreateService = new InMemoryCreateSiteService();
      failingCreateService.shouldFailOnCall();
      const analyticsService = new InMemoryAnalytics();
      const store = new StoreBuilder()
        .withCreationData(siteWithMinimalData)
        .withCurrentUser(buildUser())
        .withAppDependencies({ createSiteService: failingCreateService, analyticsService })
        .build();
      await store.dispatch(customSiteSaved());

      expect(analyticsService._events).toEqual([]);
    });

    it.each([
      {
        siteData: siteWithMinimalData,
        dataType: "agricultural operation",
      },
      {
        siteData: fricheWithMinimalData,
        dataType: "friche with minimal data",
      },
      {
        siteData: fricheWithExhaustiveData,
        dataType: "friche with exhaustive data",
      },
    ] satisfies { siteData: SiteCreationData; dataType: string }[])(
      "should be in success state and move to CREATION_RESULT step after saving $dataType",
      async ({ siteData }) => {
        const createSiteService = new InMemoryCreateSiteService();
        const store = new StoreBuilder()
          .withCreationData(siteData)
          .withCurrentUser(buildUser())
          .withAppDependencies({ createSiteService })
          .build();

        await store.dispatch(customSiteSaved());

        expectCurrentStep(store, "CREATION_RESULT");
        expect(store.getState().siteCreation.saveLoadingState).toEqual("success");
        expect(createSiteService._customSites).toEqual([
          {
            id: siteData.id,
            name: siteData.name,
            description: (siteData as SiteCreationData).description,
            address: siteData.address,
            soilsDistribution: siteData.soilsDistribution,
            owner: siteData.owner,
            tenant: (siteData as SiteCreationData).tenant,
            yearlyExpenses: siteData.yearlyExpenses,
            yearlyIncomes: siteData.yearlyIncomes,
            nature: siteData.nature,
            fricheActivity: (siteData as SiteCreationData).fricheActivity,
            contaminatedSoilSurface: (siteData as SiteCreationData).contaminatedSoilSurface,
            accidentsMinorInjuries: (siteData as SiteCreationData).accidentsMinorInjuries,
            accidentsSevereInjuries: (siteData as SiteCreationData).accidentsSevereInjuries,
            accidentsDeaths: (siteData as SiteCreationData).accidentsDeaths,
            agriculturalOperationActivity: (siteData as SiteCreationData)
              .agriculturalOperationActivity,
            isSiteOperated: siteData.isSiteOperated,
          },
        ]);
      },
    );

    it("should show the name entered at the NAMING step on the creation result view data", async () => {
      const createSiteService = new InMemoryCreateSiteService();
      const store = new StoreBuilder()
        .withCreationData({ ...fricheWithMinimalData, name: undefined })
        .withCurrentUser(buildUser())
        .withAppDependencies({ createSiteService })
        .build();
      store.dispatch(
        customFormActions.stepCompletionRequested({
          stepId: "NAMING",
          answers: { name: "Friche industrielle de Blajan" },
        }),
      );

      await store.dispatch(customSiteSaved());

      expect(selectSiteCreationResultViewData(store.getState()).siteName).toEqual(
        "Friche industrielle de Blajan",
      );
    });
  });
});
