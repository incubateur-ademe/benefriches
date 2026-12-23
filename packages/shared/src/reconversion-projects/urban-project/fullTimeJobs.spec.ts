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
    const result = computeDefaultOperationsFullTimeJobsFromBuildingsAreaDistribution({
      RESIDENTIAL: 100,
      OFFICES: 50,
      LOCAL_STORE: 10,
    });
    assert.equal(result?.total, 3.7);
    assert.equal(result?.fullTimeJobsByUsage.LOCAL_STORE, 0.4);
    assert.equal(result?.fullTimeJobsByUsage.OFFICES, 3.3);
    assert.equal(result?.fullTimeJobsByUsage.RESIDENTIAL, undefined);
  });

  it("computes full time jobs value by handling decimal ratio", () => {
    const result = computeDefaultOperationsFullTimeJobsFromBuildingsAreaDistribution({
      ARTISANAL_OR_INDUSTRIAL_OR_SHIPPING_PREMISES: 120,
    });
    assert.equal(result?.total, 1.7);
    assert.equal(result?.fullTimeJobsByUsage.ARTISANAL_OR_INDUSTRIAL_OR_SHIPPING_PREMISES, 1.7);
  });

  it("sums all kind of building usage with worker per m² value", () => {
    const result = computeDefaultOperationsFullTimeJobsFromBuildingsAreaDistribution({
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
    });
    assert.equal(result?.total, 688.7);

    assert.equal(result.fullTimeJobsByUsage.MULTI_STORY_PARKING, undefined);

    assert.equal(result.fullTimeJobsByUsage.MEDICAL_SOCIAL_FACILITY, 13.9);
  });

  it("sums all kind of building usage with worker per building", () => {
    const result = computeDefaultOperationsFullTimeJobsFromBuildingsAreaDistribution({
      OTHER_CULTURAL_PLACE: 600,
      SPORTS_FACILITIES: 5000,
      CINEMA: 1000,
      MUSEUM: 1500,
      THEATER: 2000,
      RECREATIONAL_FACILITY: 600,
    });
    assert.equal(result?.total, 36);
    assert.equal(result.fullTimeJobsByUsage.CINEMA, 6);
  });

  it("sums all kind of building usage with worker per m² and worker per building", () => {
    const result = computeDefaultOperationsFullTimeJobsFromBuildingsAreaDistribution({
      RESIDENTIAL: 100,
      OFFICES: 50,
      LOCAL_STORE: 10,
      CINEMA: 1000,
      MUSEUM: 1500,
      THEATER: 2000,
    });

    assert.equal(result?.total, 21.7);
    assert.equal(result.fullTimeJobsByUsage.MUSEUM, 6);
    assert.equal(result.fullTimeJobsByUsage.LOCAL_STORE, 0.4);
    assert.equal(result.fullTimeJobsByUsage.RESIDENTIAL, undefined);
  });
});
