import type { GetSiteFeaturesResponseDto } from "shared";
import { describe, expect, it } from "vitest";

import type { RootState } from "@/app/store/store";
import { createStore } from "@/app/store/store";
import { customFormActions } from "@/features/create-site/core/custom/custom.actions";
import { getTestAppDependencies } from "@/test/testAppDependencies";

import { InMemoryUpdateSiteService } from "../infrastructure/update-site-service/InMemoryUpdateSiteService";
import {
  updateCustomFormActions,
  updateUrbanZoneFormActions,
  siteUpdateInitiated,
  siteUpdateSaved,
} from "./updateSite.actions";
import updateSiteReducer, {
  selectSiteUpdateIsFormValid,
  selectSiteUpdateSaveState,
  selectSiteUpdateStepperGroups,
} from "./updateSite.reducer";

const FRICHE_FEATURES: GetSiteFeaturesResponseDto = {
  id: "site-1",
  name: "Friche Duchamp",
  description: "Une friche industrielle",
  nature: "FRICHE",
  isExpressSite: false,
  owner: { structureType: "company", name: "Owner Corp" },
  soilsDistribution: { BUILDINGS: 4000, IMPERMEABLE_SOILS: 6000 },
  surfaceArea: 10000,
  address: {
    banId: "addr-1",
    city: "Paris",
    cityCode: "75056",
    postCode: "75001",
    streetName: "Rue de Paris",
    streetNumber: "1",
    value: "1 Rue de Paris, 75001 Paris",
    long: 2.35,
    lat: 48.85,
  },
  yearlyExpenses: [{ amount: 3000, purpose: "security", bearer: "tenant" }],
  yearlyIncomes: [],
  fricheActivity: "INDUSTRY",
  hasContaminatedSoils: false,
};

describe("updateSite reducer selectors", () => {
  it("selectSiteUpdateSaveState returns 'idle' for a freshly hydrated friche site", () => {
    const state = updateSiteReducer(
      undefined,
      siteUpdateInitiated.fulfilled(
        { features: FRICHE_FEATURES, isEditable: true, notEditableReason: null },
        "requestId",
        "site-1",
      ),
    );

    expect(selectSiteUpdateSaveState({ siteUpdate: state } as RootState)).toBe("idle");
  });

  it("selectSiteUpdateSaveState returns 'dirty' after an urban-zone-only step completion (custom.saveState alone would still say idle)", () => {
    const hydrated = updateSiteReducer(
      undefined,
      siteUpdateInitiated.fulfilled(
        { features: FRICHE_FEATURES, isEditable: true, notEditableReason: null },
        "requestId",
        "site-1",
      ),
    );

    const state = updateSiteReducer(
      hydrated,
      updateUrbanZoneFormActions.stepCompletionRequested({
        stepId: "URBAN_ZONE_MANAGER",
        answers: { structureType: "activity_park_manager" },
      }),
    );

    expect(state.custom.saveState).toBe("idle");
    expect(state.urbanZone.saveState).toBe("dirty");
    expect(selectSiteUpdateSaveState({ siteUpdate: state } as RootState)).toBe("dirty");
  });

  it("selectSiteUpdateSaveState reflects loading then success across siteUpdateSaved.pending/.fulfilled, and error on .rejected", () => {
    const hydrated = updateSiteReducer(
      undefined,
      siteUpdateInitiated.fulfilled(
        { features: FRICHE_FEATURES, isEditable: true, notEditableReason: null },
        "requestId",
        "site-1",
      ),
    );

    const pending = updateSiteReducer(hydrated, siteUpdateSaved.pending("reqId", undefined));
    expect(selectSiteUpdateSaveState({ siteUpdate: pending } as RootState)).toBe("loading");

    const fulfilled = updateSiteReducer(
      pending,
      siteUpdateSaved.fulfilled(undefined, "reqId", undefined),
    );
    expect(selectSiteUpdateSaveState({ siteUpdate: fulfilled } as RootState)).toBe("success");

    const rejected = updateSiteReducer(
      pending,
      siteUpdateSaved.rejected(new Error("failed"), "reqId", undefined),
    );
    expect(selectSiteUpdateSaveState({ siteUpdate: rejected } as RootState)).toBe("error");
  });

  it("selectSiteUpdateSaveState returns 'dirty' when a stale 'success' lingers in the untouched sub-state after a later edit", () => {
    const hydrated = updateSiteReducer(
      undefined,
      siteUpdateInitiated.fulfilled(
        { features: FRICHE_FEATURES, isEditable: true, notEditableReason: null },
        "requestId",
        "site-1",
      ),
    );

    // A prior successful save leaves BOTH sub-states at "success" (siteUpdateSaved.fulfilled sets
    // them in lockstep), including urbanZone.saveState even though this FRICHE site never touches
    // the urban-zone sub-form.
    const saved = updateSiteReducer(
      updateSiteReducer(hydrated, siteUpdateSaved.pending("reqId", undefined)),
      siteUpdateSaved.fulfilled(undefined, "reqId", undefined),
    );
    expect(selectSiteUpdateSaveState({ siteUpdate: saved } as RootState)).toBe("success");

    // A later edit only flips custom.saveState to "dirty" (applyStepChanges only mutates the
    // sub-state it's called against); urbanZone.saveState stays stale at "success".
    const editedAfterSave = updateSiteReducer(
      saved,
      updateCustomFormActions.stepCompletionRequested({
        stepId: "NAMING",
        answers: { name: "Nouveau nom", description: "Une friche industrielle" },
      }),
    );

    expect(editedAfterSave.custom.saveState).toBe("dirty");
    expect(editedAfterSave.urbanZone.saveState).toBe("success");
    expect(selectSiteUpdateSaveState({ siteUpdate: editedAfterSave } as RootState)).toBe("dirty");
  });

  it("selectSiteUpdateIsFormValid is true for a freshly hydrated FRICHE site", () => {
    const state = updateSiteReducer(
      undefined,
      siteUpdateInitiated.fulfilled(
        { features: FRICHE_FEATURES, isEditable: true, notEditableReason: null },
        "requestId",
        "site-1",
      ),
    );

    expect(selectSiteUpdateIsFormValid({ siteUpdate: state } as RootState)).toBe(true);
  });

  it("selectSiteUpdateIsFormValid is true for a freshly hydrated URBAN_ZONE site (both sub-flows)", () => {
    const URBAN_ZONE_FEATURES: GetSiteFeaturesResponseDto = {
      id: "site-uz-1",
      name: "Zone Nord",
      nature: "URBAN_ZONE",
      isExpressSite: false,
      owner: { structureType: "company", name: "Owner Corp" },
      soilsDistribution: {},
      surfaceArea: 10000,
      address: FRICHE_FEATURES.address,
      yearlyExpenses: [],
      yearlyIncomes: [],
      urbanZoneType: "ECONOMIC_ACTIVITY_ZONE",
      landParcels: [
        {
          type: "COMMERCIAL_ACTIVITY_AREA",
          surfaceArea: 10000,
          soilsDistribution: { IMPERMEABLE_SOILS: 10000 },
        },
      ],
      manager: { structureType: "activity_park_manager", name: "" },
      vacantCommercialPremisesFootprint: 0,
      fullTimeJobsEquivalent: 5,
    };

    const state = updateSiteReducer(
      undefined,
      siteUpdateInitiated.fulfilled(
        { features: URBAN_ZONE_FEATURES, isEditable: true, notEditableReason: null },
        "requestId",
        "site-uz-1",
      ),
    );

    expect(selectSiteUpdateIsFormValid({ siteUpdate: state } as RootState)).toBe(true);
  });
});

describe("updateSite reducer", () => {
  it("lands on FINAL_SUMMARY with a non-empty stepsSequence and an idle saveState after hydration", () => {
    const state = updateSiteReducer(
      undefined,
      siteUpdateInitiated.fulfilled(
        { features: FRICHE_FEATURES, isEditable: true, notEditableReason: null },
        "requestId",
        "site-1",
      ),
    );

    expect(state.custom.currentStep).toBe("FINAL_SUMMARY");
    expect(state.custom.stepsSequence.length).toBeGreaterThan(0);
    expect(state.custom.saveState).toBe("idle");
    expect(state.siteId).toBe("site-1");
  });

  it("moves currentStep via stepNavigationRequested without touching any answer", () => {
    const hydrated = updateSiteReducer(
      undefined,
      siteUpdateInitiated.fulfilled(
        { features: FRICHE_FEATURES, isEditable: true, notEditableReason: null },
        "requestId",
        "site-1",
      ),
    );
    const stepsBefore = hydrated.custom.steps;

    const state = updateSiteReducer(
      hydrated,
      updateCustomFormActions.stepNavigationRequested({ stepId: "NAMING" }),
    );

    expect(state.custom.currentStep).toBe("NAMING");
    expect(state.custom.steps).toEqual(stepsBefore);
  });

  it("returns to the summary after editing the address, without showing the spaces introduction nor the missing-information page", () => {
    const hydrated = updateSiteReducer(
      undefined,
      siteUpdateInitiated.fulfilled(
        { features: FRICHE_FEATURES, isEditable: true, notEditableReason: null },
        "requestId",
        "site-1",
      ),
    );
    const onAddress = updateSiteReducer(
      hydrated,
      updateCustomFormActions.stepNavigationRequested({ stepId: "ADDRESS" }),
    );

    const state = updateSiteReducer(
      onAddress,
      updateCustomFormActions.stepCompletionRequested({
        stepId: "ADDRESS",
        answers: { address: FRICHE_FEATURES.address },
      }),
    );

    expect(state.custom.currentStep).toBe("FINAL_SUMMARY");
  });

  it("records isEditable/notEditableReason without hydrating a wizard when the site is not editable", () => {
    const state = updateSiteReducer(
      undefined,
      siteUpdateInitiated.fulfilled(
        { features: FRICHE_FEATURES, isEditable: false, notEditableReason: "NOT_CREATOR" },
        "requestId",
        "site-1",
      ),
    );

    expect(state.isEditable).toBe(false);
    expect(state.notEditableReason).toBe("NOT_CREATOR");
  });

  it("keeps state.siteCreation untouched when dispatching the update-prefixed action", () => {
    // Exercised through the store (both slices live side by side there) to prove prefix
    // isolation end-to-end, not just at the pure-reducer level.
    const store = createStore(getTestAppDependencies());
    const beforeCreationStep = store.getState().siteCreation.custom.currentStep;

    store.dispatch(updateCustomFormActions.stepNavigationRequested({ stepId: "NAMING" }));

    expect(store.getState().siteCreation.custom.currentStep).toBe(beforeCreationStep);
  });

  it("keeps state.siteUpdate untouched when dispatching the creation-prefixed action", () => {
    const store = createStore(getTestAppDependencies());
    const beforeUpdateStep = store.getState().siteUpdate.custom.currentStep;

    store.dispatch(customFormActions.stepNavigationRequested({ stepId: "NAMING" }));

    expect(store.getState().siteUpdate.custom.currentStep).toBe(beforeUpdateStep);
  });

  it("completing one step then saving sends a payload where only that answer changed", async () => {
    const updateSiteService = new InMemoryUpdateSiteService();
    updateSiteService._siteView = {
      features: FRICHE_FEATURES,
      isEditable: true,
      notEditableReason: null,
    };
    const store = createStore(getTestAppDependencies({ updateSiteService }));

    await store.dispatch(siteUpdateInitiated("site-1"));
    store.dispatch(
      updateCustomFormActions.stepCompletionRequested({
        stepId: "NAMING",
        answers: { name: "Nouveau nom", description: "Une friche industrielle" },
      }),
    );
    await store.dispatch(siteUpdateSaved());

    expect(updateSiteService._savedPayloads).toHaveLength(1);
    const saved = updateSiteService._savedPayloads[0]!;
    expect(saved.siteId).toBe("site-1");
    expect(saved.payload.name).toBe("Nouveau nom");
    // Untouched fields survive the save unchanged.
    expect(saved.payload.address).toEqual(FRICHE_FEATURES.address);
    expect(saved.payload.owner).toEqual({ structureType: "company", name: "Owner Corp" });
    expect(saved.payload.nature).toBe("FRICHE");
    if (saved.payload.nature !== "FRICHE") throw new Error("expected a friche payload");
    expect(saved.payload.soilsDistribution).toEqual(FRICHE_FEATURES.soilsDistribution);
  });

  describe("URBAN_ZONE (two-engine flow)", () => {
    const URBAN_ZONE_FEATURES: GetSiteFeaturesResponseDto = {
      id: "site-uz-1",
      name: "Zone Nord",
      nature: "URBAN_ZONE",
      isExpressSite: false,
      owner: { structureType: "company", name: "Owner Corp" },
      soilsDistribution: {},
      surfaceArea: 10000,
      address: FRICHE_FEATURES.address,
      yearlyExpenses: [],
      yearlyIncomes: [],
      urbanZoneType: "ECONOMIC_ACTIVITY_ZONE",
      landParcels: [
        {
          type: "COMMERCIAL_ACTIVITY_AREA",
          surfaceArea: 10000,
          soilsDistribution: { IMPERMEABLE_SOILS: 10000 },
        },
      ],
      manager: { structureType: "activity_park_manager", name: "" },
      vacantCommercialPremisesFootprint: 0,
      fullTimeJobsEquivalent: 5,
    };

    it("sets customHandedOffToUrbanZone, hydrates urbanZone.steps and lands on URBAN_ZONE_FINAL_SUMMARY with a non-empty sequence", () => {
      const state = updateSiteReducer(
        undefined,
        siteUpdateInitiated.fulfilled(
          { features: URBAN_ZONE_FEATURES, isEditable: true, notEditableReason: null },
          "requestId",
          "site-uz-1",
        ),
      );

      expect(state.customHandedOffToUrbanZone).toBe(true);
      expect(state.urbanZone.currentStep).toBe("URBAN_ZONE_FINAL_SUMMARY");
      expect(state.urbanZone.stepsSequence.length).toBeGreaterThan(0);
      expect(state.urbanZone.steps.URBAN_ZONE_LAND_PARCELS_SELECTION).toEqual({
        completed: true,
        payload: { landParcelTypes: ["COMMERCIAL_ACTIVITY_AREA"] },
      });
      // The custom half is hydrated too, so ADDRESS/SURFACE_AREA/URBAN_ZONE_TYPE stay reachable.
      expect(state.custom.steps.ADDRESS).toEqual({
        completed: true,
        payload: { address: URBAN_ZONE_FEATURES.address },
      });
    });

    it("hands control back to the custom engine when navigating to one of its steps from the urban-zone summary (📍 Localisation Modifier)", () => {
      const hydrated = updateSiteReducer(
        undefined,
        siteUpdateInitiated.fulfilled(
          { features: URBAN_ZONE_FEATURES, isEditable: true, notEditableReason: null },
          "requestId",
          "site-uz-1",
        ),
      );
      expect(hydrated.customHandedOffToUrbanZone).toBe(true);

      const navigated = updateSiteReducer(
        hydrated,
        updateCustomFormActions.stepNavigationRequested({ stepId: "ADDRESS" }),
      );

      expect(navigated.customHandedOffToUrbanZone).toBe(false);
      expect(navigated.custom.currentStep).toBe("ADDRESS");
    });

    it("hands control to the urban-zone engine when navigating to one of its steps from the sidebar", () => {
      const hydrated = updateSiteReducer(
        undefined,
        siteUpdateInitiated.fulfilled(
          { features: URBAN_ZONE_FEATURES, isEditable: true, notEditableReason: null },
          "requestId",
          "site-uz-1",
        ),
      );
      const handedBack = updateSiteReducer(
        hydrated,
        updateCustomFormActions.stepNavigationRequested({ stepId: "ADDRESS" }),
      );
      expect(handedBack.customHandedOffToUrbanZone).toBe(false);

      const navigated = updateSiteReducer(
        handedBack,
        updateUrbanZoneFormActions.stepNavigationRequested({ stepId: "URBAN_ZONE_MANAGER" }),
      );

      expect(navigated.customHandedOffToUrbanZone).toBe(true);
      expect(navigated.urbanZone.currentStep).toBe("URBAN_ZONE_MANAGER");
    });

    it("navigating to a per-parcel soils step then completing it updates only that answer and stays within its stepper group (groupOf)", () => {
      const hydrated = updateSiteReducer(
        undefined,
        siteUpdateInitiated.fulfilled(
          { features: URBAN_ZONE_FEATURES, isEditable: true, notEditableReason: null },
          "requestId",
          "site-uz-1",
        ),
      );

      const navigated = updateSiteReducer(
        hydrated,
        updateUrbanZoneFormActions.stepNavigationRequested({
          stepId: "URBAN_ZONE_COMMERCIAL_ACTIVITY_AREA_SOILS_DISTRIBUTION",
        }),
      );
      expect(navigated.urbanZone.currentStep).toBe(
        "URBAN_ZONE_COMMERCIAL_ACTIVITY_AREA_SOILS_DISTRIBUTION",
      );

      const completed = updateSiteReducer(
        navigated,
        updateUrbanZoneFormActions.stepCompletionRequested({
          stepId: "URBAN_ZONE_COMMERCIAL_ACTIVITY_AREA_SOILS_DISTRIBUTION",
          answers: { soilsDistribution: { MINERAL_SOIL: 10000 } },
        }),
      );

      // The single parcel's own next step (URBAN_ZONE_SOILS_SUMMARY) sits in the same
      // SOILS_AND_SPACES stepper group as the step just completed — `groupOf` follows it
      // (step_order-like) rather than collapsing to `next_empty`'s "first incomplete answer
      // step" search, which on a fully-hydrated form would otherwise snap straight back to the
      // final summary (ticket 10's QA defect 3, guarded against here for urban zone).
      expect(completed.urbanZone.currentStep).toBe("URBAN_ZONE_SOILS_SUMMARY");
      expect(
        completed.urbanZone.steps.URBAN_ZONE_COMMERCIAL_ACTIVITY_AREA_SOILS_DISTRIBUTION,
      ).toEqual({
        completed: true,
        payload: { soilsDistribution: { MINERAL_SOIL: 10000 } },
        // `defaultValues` isn't refreshed by completion (only `payload` is, see
        // `MutateStateHelper.completeStep`) — it stays at whatever hydration pre-filled the form
        // with when the step was first entered.
        defaultValues: { soilsDistribution: { IMPERMEABLE_SOILS: 10000 } },
      });
      // Untouched answers survive.
      expect(completed.urbanZone.steps.URBAN_ZONE_MANAGER).toEqual(
        hydrated.urbanZone.steps.URBAN_ZONE_MANAGER,
      );
    });

    it("never shows the soils introduction nor the missing-information page when editing the land parcels", () => {
      const hydrated = updateSiteReducer(
        undefined,
        siteUpdateInitiated.fulfilled(
          { features: URBAN_ZONE_FEATURES, isEditable: true, notEditableReason: null },
          "requestId",
          "site-uz-1",
        ),
      );
      const onSurfaceDistribution = updateSiteReducer(
        hydrated,
        updateUrbanZoneFormActions.stepNavigationRequested({
          stepId: "URBAN_ZONE_LAND_PARCELS_SURFACE_DISTRIBUTION",
        }),
      );

      const completed = updateSiteReducer(
        onSurfaceDistribution,
        updateUrbanZoneFormActions.stepCompletionRequested({
          stepId: "URBAN_ZONE_LAND_PARCELS_SURFACE_DISTRIBUTION",
          answers: { surfaceAreas: { COMMERCIAL_ACTIVITY_AREA: 10000 } },
        }),
      );

      expect(completed.urbanZone.currentStep).toBe("URBAN_ZONE_FINAL_SUMMARY");
    });

    it("goes back from the first parcel's soils step to the land parcels, skipping the missing-information page", () => {
      const hydrated = updateSiteReducer(
        undefined,
        siteUpdateInitiated.fulfilled(
          { features: URBAN_ZONE_FEATURES, isEditable: true, notEditableReason: null },
          "requestId",
          "site-uz-1",
        ),
      );
      const onSoilsDistribution = updateSiteReducer(
        hydrated,
        updateUrbanZoneFormActions.stepNavigationRequested({
          stepId: "URBAN_ZONE_COMMERCIAL_ACTIVITY_AREA_SOILS_DISTRIBUTION",
        }),
      );

      const state = updateSiteReducer(
        onSoilsDistribution,
        updateUrbanZoneFormActions.previousStepRequested(),
      );

      expect(state.urbanZone.currentStep).toBe("URBAN_ZONE_LAND_PARCELS_SURFACE_DISTRIBUTION");
    });

    it("completing the (already-completed) NAMING step on a fully-hydrated form returns to the summary (next_empty)", () => {
      const hydrated = updateSiteReducer(
        undefined,
        siteUpdateInitiated.fulfilled(
          { features: URBAN_ZONE_FEATURES, isEditable: true, notEditableReason: null },
          "requestId",
          "site-uz-1",
        ),
      );

      const navigated = updateSiteReducer(
        hydrated,
        updateUrbanZoneFormActions.stepNavigationRequested({ stepId: "URBAN_ZONE_NAMING" }),
      );

      const completed = updateSiteReducer(
        navigated,
        updateUrbanZoneFormActions.stepCompletionRequested({
          stepId: "URBAN_ZONE_NAMING",
          answers: { name: "Nouveau nom de zone", description: undefined },
        }),
      );

      // NAMING's own next step (URBAN_ZONE_FINAL_SUMMARY) is in a different group (SUMMARY) —
      // groupOf does not apply, and every other answer step is already completed, so next_empty
      // lands on the summary.
      expect(completed.urbanZone.currentStep).toBe("URBAN_ZONE_FINAL_SUMMARY");
      expect(completed.urbanZone.steps.URBAN_ZONE_NAMING).toEqual({
        completed: true,
        payload: { name: "Nouveau nom de zone", description: undefined },
      });
    });

    it("does not mutate state.custom when dispatching an urban-zone update action", () => {
      const hydrated = updateSiteReducer(
        undefined,
        siteUpdateInitiated.fulfilled(
          { features: URBAN_ZONE_FEATURES, isEditable: true, notEditableReason: null },
          "requestId",
          "site-uz-1",
        ),
      );
      const customBefore = hydrated.custom;

      const state = updateSiteReducer(
        hydrated,
        updateUrbanZoneFormActions.stepNavigationRequested({
          stepId: "URBAN_ZONE_MANAGER",
        }),
      );

      expect(state.custom).toEqual(customBefore);
    });

    it("sets both custom and urbanZone saveState on siteUpdateSaved.pending/fulfilled/rejected", () => {
      const hydrated = updateSiteReducer(
        undefined,
        siteUpdateInitiated.fulfilled(
          { features: URBAN_ZONE_FEATURES, isEditable: true, notEditableReason: null },
          "requestId",
          "site-uz-1",
        ),
      );

      const pending = updateSiteReducer(hydrated, siteUpdateSaved.pending("reqId", undefined));
      expect(pending.urbanZone.saveState).toBe("loading");
      expect(pending.custom.saveState).toBe("loading");

      const fulfilled = updateSiteReducer(
        pending,
        siteUpdateSaved.fulfilled(undefined, "reqId", undefined),
      );
      expect(fulfilled.urbanZone.saveState).toBe("success");
      expect(fulfilled.custom.saveState).toBe("success");

      const rejected = updateSiteReducer(
        pending,
        siteUpdateSaved.rejected(new Error("failed"), "reqId", undefined),
      );
      expect(rejected.urbanZone.saveState).toBe("error");
      expect(rejected.custom.saveState).toBe("error");
    });

    it("selectSiteUpdateStepperGroups lists the custom groups then the urban-zone groups for an urban-zone site", () => {
      const hydrated = updateSiteReducer(
        undefined,
        siteUpdateInitiated.fulfilled(
          { features: URBAN_ZONE_FEATURES, isEditable: true, notEditableReason: null },
          "requestId",
          "site-uz-1",
        ),
      );

      const groups = selectSiteUpdateStepperGroups({ siteUpdate: hydrated } as RootState);

      // Hydration lands both engines on their own FINAL_SUMMARY step, whose SUMMARY group is
      // filtered out of the stepper entirely (computeCustomStepperGroups/computeUrbanZoneStepperGroups)
      // — so no entry is "current" here; the "current" gating itself is covered by the next test.
      expect(groups).toEqual([
        {
          engine: "custom",
          key: "custom:INTRODUCTION",
          title: "Type de site",
          targetStepId: "URBAN_ZONE_TYPE",
          activity: "inactive",
          validation: "completed",
          subGroups: [],
        },
        {
          engine: "custom",
          key: "custom:ADDRESS",
          title: "Adresse",
          targetStepId: "ADDRESS",
          activity: "inactive",
          validation: "completed",
          subGroups: [],
        },
        {
          engine: "custom",
          key: "custom:SPACES",
          title: "Espaces",
          targetStepId: "SURFACE_AREA",
          activity: "inactive",
          validation: "completed",
          subGroups: [
            {
              subGroupId: "SPACES_TOTAL_SURFACE_AREA",
              title: "Superficie totale",
              targetStepId: "SURFACE_AREA",
              activity: "inactive",
              validation: "completed",
            },
          ],
        },
        {
          engine: "urbanZone",
          key: "urbanZone:LAND_PARCELS",
          title: "Surfaces foncières",
          targetStepId: "URBAN_ZONE_LAND_PARCELS_SELECTION",
          activity: "inactive",
          validation: "completed",
          subGroups: [
            {
              subGroupId: "LAND_PARCELS_SELECTION",
              title: "Sélection des surfaces foncières",
              targetStepId: "URBAN_ZONE_LAND_PARCELS_SELECTION",
              activity: "inactive",
              validation: "completed",
            },
            {
              subGroupId: "LAND_PARCELS_SURFACE_DISTRIBUTION",
              title: "Superficie des surfaces foncières",
              targetStepId: "URBAN_ZONE_LAND_PARCELS_SURFACE_DISTRIBUTION",
              activity: "inactive",
              validation: "completed",
            },
          ],
        },
        {
          engine: "urbanZone",
          key: "urbanZone:SOILS_AND_SPACES",
          title: "Sols et espaces",
          targetStepId: "URBAN_ZONE_COMMERCIAL_ACTIVITY_AREA_SOILS_DISTRIBUTION",
          activity: "inactive",
          validation: "completed",
          subGroups: [
            {
              subGroupId: "PARCEL_SOILS_DISTRIBUTION",
              title: "Superficie des sols",
              targetStepId: "URBAN_ZONE_COMMERCIAL_ACTIVITY_AREA_SOILS_DISTRIBUTION",
              activity: "inactive",
              validation: "completed",
            },
          ],
        },
        {
          engine: "urbanZone",
          key: "urbanZone:CONTAMINATION",
          title: "Pollution",
          targetStepId: "URBAN_ZONE_SOILS_CONTAMINATION",
          activity: "inactive",
          validation: "completed",
          subGroups: [],
        },
        {
          engine: "urbanZone",
          key: "urbanZone:MANAGEMENT",
          title: "Gestion et activité",
          targetStepId: "URBAN_ZONE_MANAGER",
          activity: "inactive",
          validation: "completed",
          subGroups: [
            {
              subGroupId: "MANAGER",
              title: "Gestionnaire",
              targetStepId: "URBAN_ZONE_MANAGER",
              activity: "inactive",
              validation: "completed",
            },
            {
              subGroupId: "VACANT_COMMERCIAL_PREMISES_FOOTPRINT",
              title: "Emprise foncière des locaux vacants",
              targetStepId: "URBAN_ZONE_VACANT_COMMERCIAL_PREMISES_FOOTPRINT",
              activity: "inactive",
              validation: "completed",
            },
            {
              subGroupId: "FULL_TIME_JOBS_EQUIVALENT",
              title: "Emplois en équivalent temps plein",
              targetStepId: "URBAN_ZONE_FULL_TIME_JOBS_EQUIVALENT",
              activity: "inactive",
              validation: "completed",
            },
          ],
        },
        {
          engine: "urbanZone",
          key: "urbanZone:EXPENSES",
          title: "Dépenses et recettes",
          targetStepId: "URBAN_ZONE_ZONE_MANAGEMENT_EXPENSES",
          activity: "inactive",
          validation: "completed",
          subGroups: [
            {
              subGroupId: "ZONE_MANAGEMENT_EXPENSES",
              title: "Dépenses gestion zone",
              targetStepId: "URBAN_ZONE_ZONE_MANAGEMENT_EXPENSES",
              activity: "inactive",
              validation: "completed",
            },
            {
              subGroupId: "ZONE_MANAGEMENT_INCOME",
              title: "Recettes gestion zone",
              targetStepId: "URBAN_ZONE_ZONE_MANAGEMENT_INCOME",
              activity: "inactive",
              validation: "completed",
            },
          ],
        },
        {
          engine: "urbanZone",
          key: "urbanZone:NAMING",
          title: "Dénomination",
          targetStepId: "URBAN_ZONE_NAMING",
          activity: "inactive",
          validation: "completed",
          subGroups: [],
        },
        {
          activity: "current",
          engine: "urbanZone",
          key: "urbanZone:SUMMARY",
          subGroups: [],
          targetStepId: "URBAN_ZONE_FINAL_SUMMARY",
          title: "Récapitulatif",
          validation: "empty",
        },
      ]);
      expect(new Set(groups.map((group) => group.key)).size).toBe(groups.length);
      const lastCustomIndex = groups.findLastIndex((group) => group.engine === "custom");
      const firstUrbanZoneIndex = groups.findIndex((group) => group.engine === "urbanZone");
      expect(lastCustomIndex).toBeLessThan(firstUrbanZoneIndex);
    });

    it("marks the custom group as current once the user navigates back to a custom step from urban-zone", () => {
      const hydrated = updateSiteReducer(
        undefined,
        siteUpdateInitiated.fulfilled(
          { features: URBAN_ZONE_FEATURES, isEditable: true, notEditableReason: null },
          "requestId",
          "site-uz-1",
        ),
      );

      const navigated = updateSiteReducer(
        hydrated,
        updateCustomFormActions.stepNavigationRequested({ stepId: "ADDRESS" }),
      );

      const groups = selectSiteUpdateStepperGroups({ siteUpdate: navigated } as RootState);

      const addressGroup = groups.find((group) => group.key === "custom:ADDRESS");
      expect(addressGroup?.activity).toBe("current");
      expect(
        groups.some((group) => group.engine === "urbanZone" && group.activity === "current"),
      ).toBe(false);
    });

    it("forces every urban-zone sub-group to 'inactive' once control hands back to the custom engine, even one that would otherwise be 'current'", () => {
      const hydrated = updateSiteReducer(
        undefined,
        siteUpdateInitiated.fulfilled(
          { features: URBAN_ZONE_FEATURES, isEditable: true, notEditableReason: null },
          "requestId",
          "site-uz-1",
        ),
      );
      const onManagerStep = updateSiteReducer(
        hydrated,
        updateUrbanZoneFormActions.stepNavigationRequested({ stepId: "URBAN_ZONE_MANAGER" }),
      );

      const handedBackToCustom = updateSiteReducer(
        onManagerStep,
        updateCustomFormActions.stepNavigationRequested({ stepId: "ADDRESS" }),
      );

      const groups = selectSiteUpdateStepperGroups({ siteUpdate: handedBackToCustom } as RootState);

      const managementGroup = groups.find((group) => group.key === "urbanZone:MANAGEMENT");
      expect(managementGroup?.activity).toBe("inactive");
      expect(managementGroup?.subGroups.every((subGroup) => subGroup.activity === "inactive")).toBe(
        true,
      );
    });

    it("forces every custom sub-group to 'inactive' once control hands off to the urban-zone engine, even one that would otherwise be 'current'", () => {
      // For an URBAN_ZONE-nature site, custom.stepsSequence only ever walks
      // URBAN_ZONE_TYPE/ADDRESS/SURFACE_AREA (ticket 11's two-engine split) — SURFACE_AREA is the
      // only custom step with a sub-group id here (SPACES_TOTAL_SURFACE_AREA).
      const hydrated = updateSiteReducer(
        undefined,
        siteUpdateInitiated.fulfilled(
          { features: URBAN_ZONE_FEATURES, isEditable: true, notEditableReason: null },
          "requestId",
          "site-uz-1",
        ),
      );
      const onSurfaceAreaStep = updateSiteReducer(
        hydrated,
        updateCustomFormActions.stepNavigationRequested({ stepId: "SURFACE_AREA" }),
      );

      const handedOffToUrbanZone = updateSiteReducer(
        onSurfaceAreaStep,
        updateUrbanZoneFormActions.stepNavigationRequested({ stepId: "URBAN_ZONE_MANAGER" }),
      );

      const groups = selectSiteUpdateStepperGroups({
        siteUpdate: handedOffToUrbanZone,
      } as RootState);

      const spacesGroup = groups.find((group) => group.key === "custom:SPACES");
      expect(spacesGroup?.activity).toBe("inactive");
      expect(spacesGroup?.subGroups.every((subGroup) => subGroup.activity === "inactive")).toBe(
        true,
      );
    });
  });

  it("selectSiteUpdateStepperGroups returns only the custom groups for a non-urban-zone site", () => {
    const hydrated = updateSiteReducer(
      undefined,
      siteUpdateInitiated.fulfilled(
        { features: FRICHE_FEATURES, isEditable: true, notEditableReason: null },
        "requestId",
        "site-1",
      ),
    );

    const groups = selectSiteUpdateStepperGroups({ siteUpdate: hydrated } as RootState);

    expect(groups).toEqual([
      {
        engine: "custom",
        key: "custom:INTRODUCTION",
        title: "Type de site",
        targetStepId: "FRICHE_ACTIVITY",
        activity: "inactive",
        validation: "completed",
        subGroups: [],
      },
      {
        engine: "custom",
        key: "custom:ADDRESS",
        title: "Adresse",
        targetStepId: "ADDRESS",
        activity: "inactive",
        validation: "completed",
        subGroups: [],
      },
      {
        engine: "custom",
        key: "custom:SPACES",
        title: "Espaces",
        targetStepId: "SURFACE_AREA",
        activity: "inactive",
        validation: "completed",
        subGroups: [
          {
            subGroupId: "SPACES_TOTAL_SURFACE_AREA",
            title: "Superficie totale",
            targetStepId: "SURFACE_AREA",
            activity: "inactive",
            validation: "completed",
          },
          {
            subGroupId: "SPACES_TYPES",
            title: "Types d'espaces",
            targetStepId: "SPACES_KNOWLEDGE",
            activity: "inactive",
            validation: "completed",
          },
          {
            subGroupId: "SPACES_SURFACE_AREAS",
            title: "Surfaces des espaces",
            targetStepId: "SPACES_SURFACE_AREAS_DISTRIBUTION_KNOWLEDGE",
            activity: "inactive",
            validation: "completed",
          },
        ],
      },
      {
        engine: "custom",
        key: "custom:CONTAMINATION_AND_ACCIDENTS",
        title: "Pollution et accidents",
        targetStepId: "SOILS_CONTAMINATION",
        activity: "inactive",
        validation: "completed",
        subGroups: [
          {
            subGroupId: "SOILS_CONTAMINATION",
            title: "Pollution des sols",
            targetStepId: "SOILS_CONTAMINATION",
            activity: "inactive",
            validation: "completed",
          },
          {
            subGroupId: "FRICHE_ACCIDENTS",
            title: "Accidents",
            targetStepId: "FRICHE_ACCIDENTS",
            activity: "inactive",
            validation: "completed",
          },
        ],
      },
      {
        engine: "custom",
        key: "custom:MANAGEMENT",
        title: "Gestion du site",
        targetStepId: "OWNER",
        activity: "inactive",
        validation: "completed",
        subGroups: [
          {
            subGroupId: "MANAGEMENT_OWNER",
            title: "Propriétaire",
            targetStepId: "OWNER",
            activity: "inactive",
            validation: "completed",
          },
          {
            subGroupId: "MANAGEMENT_TENANT",
            title: "Locataire",
            targetStepId: "IS_FRICHE_LEASED",
            activity: "inactive",
            validation: "completed",
          },
          {
            subGroupId: "MANAGEMENT_YEARLY_EXPENSES",
            title: "Dépenses annuelles",
            targetStepId: "YEARLY_EXPENSES",
            activity: "inactive",
            validation: "completed",
          },
        ],
      },
      {
        engine: "custom",
        key: "custom:NAMING",
        title: "Dénomination",
        targetStepId: "NAMING",
        activity: "inactive",
        validation: "completed",
        subGroups: [],
      },
      {
        activity: "current",
        engine: "custom",
        key: "custom:SUMMARY",
        subGroups: [],
        targetStepId: "FINAL_SUMMARY",
        title: "Récapitulatif",
        validation: "empty",
      },
    ]);
  });
});
