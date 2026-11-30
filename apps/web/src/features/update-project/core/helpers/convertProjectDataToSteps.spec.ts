import { describe, it, expect } from "vitest";

import { getProjectData } from "@/features/create-project/core/urban-project/helpers/readers/projectDataReaders";
import { stepHandlerRegistry } from "@/features/create-project/core/urban-project/step-handlers/stepHandlerRegistry";
import { computeStepsSequence } from "@/shared/core/wizard-form/helpers/stepsSequence";

import type { UpdateProjectView } from "../updateProject.types";
import { convertProjectDataToSteps } from "./convertProjectDataToSteps";

const BASE_PROJECT_DATA: UpdateProjectView["projectData"] = {
  id: "project-1",
  createdBy: "user-1",
  createdAt: "2026-01-01",
  creationMode: "custom",
  name: "Test Project",
  relatedSiteId: "site-1",
  involvesReinstatement: true,
  projectPhase: "planning",
  developmentPlan: {
    type: "URBAN_PROJECT",
    developer: { name: "Dev Corp", structureType: "company" },
    costs: [],
    features: {
      buildingsFloorAreaDistribution: { RESIDENTIAL: 1000 },
    },
  },
  soilsDistribution: [],
  yearlyProjectedCosts: [],
  yearlyProjectedRevenues: [],
};

const BASE_SITE_DATA: UpdateProjectView["siteData"] = {
  id: "site-1",
  name: "Test Site",
  nature: "FRICHE",
  isExpressSite: false,
  owner: { structureType: "company", name: "Owner" },
  hasContaminatedSoils: false,
  soilsDistribution: {},
  surfaceArea: 5000,
  address: {
    banId: "addr-1",
    city: "Paris",
    cityCode: "75056",
    postCode: "75001",
    streetName: "Rue",
    streetNumber: "1",
    value: "1 Rue, 75001 Paris",
    long: 2.35,
    lat: 48.85,
  },
};

describe("convertProjectDataToSteps - buildings reuse and construction", () => {
  it("should map buildingsFootprintToReuse to step payload", () => {
    const steps = convertProjectDataToSteps({
      projectData: { ...BASE_PROJECT_DATA, buildingsFootprintToReuse: 500 },
      siteData: BASE_SITE_DATA,
    });

    expect(steps.URBAN_PROJECT_BUILDINGS_FOOTPRINT_TO_REUSE).toEqual({
      payload: { buildingsFootprintToReuse: 500 },
      completed: true,
    });
  });

  it("should not map buildingsFootprintToReuse when absent", () => {
    const steps = convertProjectDataToSteps({
      projectData: BASE_PROJECT_DATA,
      siteData: BASE_SITE_DATA,
    });

    expect(steps.URBAN_PROJECT_BUILDINGS_FOOTPRINT_TO_REUSE).toBeUndefined();
  });

  it("should map existingBuildingsUsesFloorSurfaceArea to step payload", () => {
    const steps = convertProjectDataToSteps({
      projectData: {
        ...BASE_PROJECT_DATA,
        existingBuildingsUsesFloorSurfaceArea: { RESIDENTIAL: 300, OFFICES: 200 },
      },
      siteData: BASE_SITE_DATA,
    });

    expect(steps.URBAN_PROJECT_BUILDINGS_EXISTING_BUILDINGS_USES_FLOOR_SURFACE_AREA).toEqual({
      payload: { existingBuildingsUsesFloorSurfaceArea: { RESIDENTIAL: 300, OFFICES: 200 } },
      completed: true,
    });
  });

  it("should map newBuildingsUsesFloorSurfaceArea to step payload", () => {
    const steps = convertProjectDataToSteps({
      projectData: {
        ...BASE_PROJECT_DATA,
        newBuildingsUsesFloorSurfaceArea: { RESIDENTIAL: 400 },
      },
      siteData: BASE_SITE_DATA,
    });

    expect(steps.URBAN_PROJECT_BUILDINGS_NEW_BUILDINGS_USES_FLOOR_SURFACE_AREA).toEqual({
      payload: { newBuildingsUsesFloorSurfaceArea: { RESIDENTIAL: 400 } },
      completed: true,
    });
  });

  it("should map developerWillBeBuildingsConstructor: true with a buildings sale price to a resold answer", () => {
    const steps = convertProjectDataToSteps({
      projectData: {
        ...BASE_PROJECT_DATA,
        developerWillBeBuildingsConstructor: true,
        buildingsResaleExpectedSellingPrice: 500000,
      },
      siteData: BASE_SITE_DATA,
    });

    expect(steps.URBAN_PROJECT_STAKEHOLDERS_BUILDINGS_DEVELOPER).toEqual({
      payload: {
        developerWillBeBuildingsConstructor: true,
        buildingsResalePlannedAfterDevelopment: true,
      },
      completed: true,
    });
  });

  it("should map developerWillBeBuildingsConstructor: true without a buildings sale price to a kept answer", () => {
    const steps = convertProjectDataToSteps({
      projectData: {
        ...BASE_PROJECT_DATA,
        developerWillBeBuildingsConstructor: true,
      },
      siteData: BASE_SITE_DATA,
    });

    expect(steps.URBAN_PROJECT_STAKEHOLDERS_BUILDINGS_DEVELOPER).toEqual({
      payload: {
        developerWillBeBuildingsConstructor: true,
        buildingsResalePlannedAfterDevelopment: false,
      },
      completed: true,
    });
  });

  it("should map developerWillBeBuildingsConstructor: false to a payload without buildings resale, leaving the saved buildings resale revenue as is", () => {
    const steps = convertProjectDataToSteps({
      projectData: {
        ...BASE_PROJECT_DATA,
        developerWillBeBuildingsConstructor: false,
        buildingsResaleExpectedSellingPrice: 500000,
      },
      siteData: BASE_SITE_DATA,
    });

    expect(steps.URBAN_PROJECT_STAKEHOLDERS_BUILDINGS_DEVELOPER).toEqual({
      payload: { developerWillBeBuildingsConstructor: false },
      completed: true,
    });
    expect(steps.URBAN_PROJECT_REVENUE_BUILDINGS_RESALE?.completed).toBe(true);
  });

  it("should not map stakeholders buildings developer when developerWillBeBuildingsConstructor is absent", () => {
    const steps = convertProjectDataToSteps({
      projectData: BASE_PROJECT_DATA,
      siteData: BASE_SITE_DATA,
    });

    expect(steps.URBAN_PROJECT_STAKEHOLDERS_BUILDINGS_DEVELOPER).toBeUndefined();
  });

  it("should map buildingsConstructionAndRehabilitationExpenses to individual fields", () => {
    const steps = convertProjectDataToSteps({
      projectData: {
        ...BASE_PROJECT_DATA,
        buildingsConstructionAndRehabilitationExpenses: [
          { purpose: "technical_studies_and_fees", amount: 10000 },
          { purpose: "buildings_construction_works", amount: 50000 },
          { purpose: "buildings_rehabilitation_works", amount: 20000 },
          { purpose: "other_construction_expenses", amount: 5000 },
        ],
      },
      siteData: BASE_SITE_DATA,
    });

    expect(steps.URBAN_PROJECT_EXPENSES_BUILDINGS_CONSTRUCTION_AND_REHABILITATION).toEqual({
      payload: {
        technicalStudiesAndFees: 10000,
        buildingsConstructionWorks: 50000,
        buildingsRehabilitationWorks: 20000,
        otherConstructionExpenses: 5000,
      },
      completed: true,
    });
  });

  it("should handle partial construction expenses", () => {
    const steps = convertProjectDataToSteps({
      projectData: {
        ...BASE_PROJECT_DATA,
        buildingsConstructionAndRehabilitationExpenses: [
          { purpose: "technical_studies_and_fees", amount: 10000 },
        ],
      },
      siteData: BASE_SITE_DATA,
    });

    expect(steps.URBAN_PROJECT_EXPENSES_BUILDINGS_CONSTRUCTION_AND_REHABILITATION).toEqual({
      payload: {
        technicalStudiesAndFees: 10000,
      },
      completed: true,
    });
  });
});

describe("convertProjectDataToSteps - buildings construction expenses left empty", () => {
  it("hydrates the step as completed with an empty payload when the developer constructs the buildings and no expenses were saved", () => {
    const steps = convertProjectDataToSteps({
      projectData: { ...BASE_PROJECT_DATA, developerWillBeBuildingsConstructor: true },
      siteData: BASE_SITE_DATA,
    });

    expect(steps.URBAN_PROJECT_EXPENSES_BUILDINGS_CONSTRUCTION_AND_REHABILITATION).toEqual({
      payload: {},
      completed: true,
    });
  });

  it("does not hydrate the step when existing buildings are reused but the developer does not build", () => {
    const steps = convertProjectDataToSteps({
      projectData: {
        ...BASE_PROJECT_DATA,
        buildingsFootprintToReuse: 500,
        developerWillBeBuildingsConstructor: false,
      },
      siteData: BASE_SITE_DATA,
    });

    expect(steps.URBAN_PROJECT_EXPENSES_BUILDINGS_CONSTRUCTION_AND_REHABILITATION).toBeUndefined();
  });

  it("still hydrates saved expenses when the step is not part of the sequence", () => {
    const steps = convertProjectDataToSteps({
      projectData: {
        ...BASE_PROJECT_DATA,
        developerWillBeBuildingsConstructor: false,
        buildingsConstructionAndRehabilitationExpenses: [
          { purpose: "technical_studies_and_fees", amount: 1000 },
        ],
      },
      siteData: BASE_SITE_DATA,
    });

    expect(steps.URBAN_PROJECT_EXPENSES_BUILDINGS_CONSTRUCTION_AND_REHABILITATION?.completed).toBe(
      true,
    );
  });

  it("does not hydrate the step when it is not part of the sequence", () => {
    const steps = convertProjectDataToSteps({
      projectData: { ...BASE_PROJECT_DATA, developerWillBeBuildingsConstructor: false },
      siteData: BASE_SITE_DATA,
    });

    expect(steps.URBAN_PROJECT_EXPENSES_BUILDINGS_CONSTRUCTION_AND_REHABILITATION).toBeUndefined();
  });

  it("keeps the hydrated step in the computed sequence and completed, without leaking empty expenses into the project data", () => {
    const steps = convertProjectDataToSteps({
      projectData: { ...BASE_PROJECT_DATA, developerWillBeBuildingsConstructor: true },
      siteData: BASE_SITE_DATA,
    });
    const sequence = computeStepsSequence(
      { context: { siteData: BASE_SITE_DATA, siteCityReferenceData: undefined }, answers: steps },
      "URBAN_PROJECT_USES_INTRODUCTION",
      stepHandlerRegistry,
    );

    expect(sequence).toContain("URBAN_PROJECT_EXPENSES_BUILDINGS_CONSTRUCTION_AND_REHABILITATION");
    expect(steps.URBAN_PROJECT_EXPENSES_BUILDINGS_CONSTRUCTION_AND_REHABILITATION?.completed).toBe(
      true,
    );
    expect(getProjectData(steps).buildingsConstructionAndRehabilitationExpenses).toBeUndefined();
  });
});

describe("convertProjectDataToSteps - soils decontamination", () => {
  it("omits the decontamination step on a friche without contaminated soils", () => {
    const steps = convertProjectDataToSteps({
      projectData: { ...BASE_PROJECT_DATA, decontaminatedSoilSurface: 0 },
      siteData: {
        ...BASE_SITE_DATA,
        nature: "FRICHE",
        hasContaminatedSoils: false,
        contaminatedSoilSurface: undefined,
      },
    });

    expect(steps.URBAN_PROJECT_SOILS_DECONTAMINATION).toBeUndefined();
  });

  it("pre-fills 'partial' with the saved surface on a non-friche site with contaminated soils", () => {
    const steps = convertProjectDataToSteps({
      projectData: { ...BASE_PROJECT_DATA, decontaminatedSoilSurface: 400 },
      siteData: {
        ...BASE_SITE_DATA,
        nature: "URBAN_ZONE",
        hasContaminatedSoils: true,
        contaminatedSoilSurface: 1000,
      },
    });

    expect(steps.URBAN_PROJECT_SOILS_DECONTAMINATION).toEqual({
      payload: { decontaminationPlan: "partial", decontaminatedSurfaceArea: 400 },
      completed: true,
    });
  });

  it("pre-fills 'unknown' when the saved surface equals the 25% default", () => {
    const steps = convertProjectDataToSteps({
      projectData: { ...BASE_PROJECT_DATA, decontaminatedSoilSurface: 250 },
      siteData: {
        ...BASE_SITE_DATA,
        nature: "FRICHE",
        hasContaminatedSoils: true,
        contaminatedSoilSurface: 1000,
      },
    });

    expect(steps.URBAN_PROJECT_SOILS_DECONTAMINATION).toEqual({
      payload: { decontaminationPlan: "unknown", decontaminatedSurfaceArea: 250 },
      completed: true,
    });
  });

  it("pre-fills 'none' when the saved surface is 0 on a friche with contaminated soils", () => {
    const steps = convertProjectDataToSteps({
      projectData: { ...BASE_PROJECT_DATA, decontaminatedSoilSurface: 0 },
      siteData: {
        ...BASE_SITE_DATA,
        nature: "FRICHE",
        hasContaminatedSoils: true,
        contaminatedSoilSurface: 1000,
      },
    });

    expect(steps.URBAN_PROJECT_SOILS_DECONTAMINATION).toEqual({
      payload: { decontaminationPlan: "none", decontaminatedSurfaceArea: 0 },
      completed: true,
    });
  });
});

describe("convertProjectDataToSteps - involves reinstatement", () => {
  it.each([true, false])("maps involvesReinstatement: %s to a completed step", (value) => {
    const steps = convertProjectDataToSteps({
      projectData: { ...BASE_PROJECT_DATA, involvesReinstatement: value },
      siteData: BASE_SITE_DATA,
    });

    expect(steps.URBAN_PROJECT_INVOLVES_REINSTATEMENT).toEqual({
      payload: { involvesReinstatement: value },
      completed: true,
    });
  });

  it("does not hydrate the reinstatement-only steps when the project has no reinstatement", () => {
    const steps = convertProjectDataToSteps({
      projectData: { ...BASE_PROJECT_DATA, involvesReinstatement: false },
      siteData: BASE_SITE_DATA,
    });

    expect(steps.URBAN_PROJECT_EXPENSES_REINSTATEMENT).toBeUndefined();
    expect(steps.URBAN_PROJECT_STAKEHOLDERS_REINSTATEMENT_CONTRACT_OWNER).toBeUndefined();
  });

  it("does not hydrate the reinstatement-only steps on a site that is not a friche", () => {
    const steps = convertProjectDataToSteps({
      projectData: {
        ...BASE_PROJECT_DATA,
        involvesReinstatement: true,
        reinstatementContractOwner: { name: "Owner", structureType: "company" },
        reinstatementCosts: [{ purpose: "demolition", amount: 1000 }],
      },
      siteData: { ...BASE_SITE_DATA, nature: "AGRICULTURAL_OPERATION" },
    });

    expect(steps.URBAN_PROJECT_EXPENSES_REINSTATEMENT).toBeUndefined();
    expect(steps.URBAN_PROJECT_STAKEHOLDERS_REINSTATEMENT_CONTRACT_OWNER).toBeUndefined();
  });
});
