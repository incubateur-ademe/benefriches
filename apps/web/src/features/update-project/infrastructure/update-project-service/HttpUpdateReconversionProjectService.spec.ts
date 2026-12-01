import { afterEach, describe, expect, it, vi } from "vitest";

import { HttpUpdateReconversionProjectService } from "./HttpUpdateReconversionProjectService";

const projectData = {
  id: "4b0c1d47-6a7e-4b8c-9d2f-1e3a5b7c9d01",
  createdBy: "8f2e4a6c-1b3d-4e5f-8a7b-9c0d1e2f3a04",
  createdAt: "2026-01-01",
  creationMode: "custom",
  name: "Centrale de test",
  relatedSiteId: "c3d5e7f9-2a4b-4c6d-8e0f-1a2b3c4d5e06",
  involvesReinstatement: false,
  projectPhase: "planning",
  developmentPlan: {
    type: "PHOTOVOLTAIC_POWER_PLANT",
    developer: { name: "Dev Corp", structureType: "company" },
    costs: [{ purpose: "installation_works", amount: 100000 }],
    features: {
      surfaceArea: 5000,
      electricalPowerKWc: 800,
      expectedAnnualProduction: 900,
      contractDuration: 30,
    },
  },
  soilsDistribution: [{ soilType: "IMPERMEABLE_SOILS", surfaceArea: 5000 }],
  yearlyProjectedCosts: [{ purpose: "maintenance", amount: 1000 }],
  yearlyProjectedRevenues: [{ source: "operations", amount: 50000 }],
  futureOperator: { name: "Operator Corp", structureType: "company" },
};

const address = {
  banId: "addr-1",
  city: "Paris",
  cityCode: "75056",
  postCode: "75001",
  streetName: "Rue",
  streetNumber: "1",
  value: "1 Rue, 75001 Paris",
  long: 2.35,
  lat: 48.85,
};

describe("HttpUpdateReconversionProjectService", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("loads a project whose site the API flags as a demo site", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve(
          Response.json({
            projectData,
            siteData: {
              id: "site-1",
              name: "Friche test",
              nature: "FRICHE",
              isDemoSite: true,
              owner: { structureType: "company", name: "Owner" },
              hasContaminatedSoils: false,
              soilsDistribution: { IMPERMEABLE_SOILS: 5000 },
              surfaceArea: 5000,
              address,
            },
          }),
        ),
      ),
    );

    const project = await new HttpUpdateReconversionProjectService().getById(
      "4b0c1d47-6a7e-4b8c-9d2f-1e3a5b7c9d01",
    );

    expect(project).toEqual({
      projectData,
      siteData: {
        id: "site-1",
        name: "Friche test",
        nature: "FRICHE",
        isExpressSite: true,
        owner: { structureType: "company", name: "Owner" },
        hasContaminatedSoils: false,
        soilsDistribution: { IMPERMEABLE_SOILS: 5000 },
        surfaceArea: 5000,
        address,
      },
    });
  });
});
