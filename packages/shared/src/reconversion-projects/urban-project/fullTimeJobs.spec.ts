import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { computeDefaultOperationsFullTimeJobsFromBuildingsAreaDistribution } from "./fullTimeJobs";

describe("computeDefaultOperationsFullTimeJobsFromBuildingsAreaDistribution", () => {
  it("returns undefined for empty buildingsDistribution", () => {
    assert.equal(computeDefaultOperationsFullTimeJobsFromBuildingsAreaDistribution({}), undefined);
  });

  it("computes undefined with only residential usage", () => {
    assert.equal(
      computeDefaultOperationsFullTimeJobsFromBuildingsAreaDistribution({ RESIDENTIAL: 100 }),
      undefined,
    );
  });

  it("sums new offices full time jobs with local store full time jobs", () => {
    assert.equal(
      computeDefaultOperationsFullTimeJobsFromBuildingsAreaDistribution({
        RESIDENTIAL: 100,
        OFFICES: 50,
        LOCAL_STORE: 10,
      }),
      3.7,
    );
  });

  it("computes full time jobs value by handling decimal ratio", () => {
    assert.equal(
      computeDefaultOperationsFullTimeJobsFromBuildingsAreaDistribution({
        ARTISANAL_OR_INDUSTRIAL_OR_SHIPPING_PREMISES: 120,
      }),
      1.7,
    );
  });

  it("sums all kind of building usage with worker per m² value", () => {
    assert.equal(
      computeDefaultOperationsFullTimeJobsFromBuildingsAreaDistribution({
        RESIDENTIAL: 1000,
        LOCAL_STORE: 1000,
        LOCAL_SERVICES: 500,
        ARTISANAL_OR_INDUSTRIAL_OR_SHIPPING_PREMISES: 500,
        PUBLIC_FACILITIES: 100,
        OFFICES: 5000,
        MULTI_STORY_PARKING: 500,
        OTHER_BUILDING: 500,
        KINDERGARTEN_OR_PRIMARY_SCHOOL: 700,
        SECONDARY_SCHOOL: 300,
        OTHER_EDUCATIONAL_FACILITY: 200,
        LOCAL_HEALTH_SERVICE: 1500,
        HOSPITAL: 5000,
        MEDICAL_SOCIAL_FACILITY: 1000,
      }),
      688.7,
    );
  });

  it("sums all kind of building usage with worker per building", () => {
    assert.equal(
      computeDefaultOperationsFullTimeJobsFromBuildingsAreaDistribution({
        OTHER_CULTURAL_PLACE: 600,
        SPORTS_FACILITIES: 5000,
        CINEMA: 1000,
        MUSEUM: 1500,
        THEATER: 2000,
        RECREATIONAL_FACILITY: 600,
      }),
      36,
    );
  });

  it("sums all kind of building usage with worker per m² and worker per building", () => {
    assert.equal(
      computeDefaultOperationsFullTimeJobsFromBuildingsAreaDistribution({
        RESIDENTIAL: 100,
        OFFICES: 50,
        LOCAL_STORE: 10,
        CINEMA: 1000,
        MUSEUM: 1500,
        THEATER: 2000,
      }),
      21.7,
    );
  });
});
