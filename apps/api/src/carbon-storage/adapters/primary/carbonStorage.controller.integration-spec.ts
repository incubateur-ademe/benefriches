import { NestExpressApplication } from "@nestjs/platform-express/interfaces/nest-express-application.interface";
import type { Knex } from "knex";
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import supertest from "supertest";
import { createTestApp } from "test/testApp";

import { SqlConnection } from "src/shared-kernel/adapters/sql-knex/sqlConnection.module";

describe("CarbonStorage controller", () => {
  let app: NestExpressApplication;
  let sqlConnection: Knex;

  before(async () => {
    app = await createTestApp();
    await app.init();
    sqlConnection = app.get(SqlConnection);
  });

  after(async () => {
    await app.close();
    await sqlConnection.destroy();
  });

  describe("Get /carbon-storage/site-soils", () => {
    it("can't return information if there is no cityCode indication", async () => {
      const response = await supertest(app.getHttpServer()).get("/api/carbon-storage/site-soils");

      assert.strictEqual(response.status, 400);
    });

    it("can't return information if there is no soils indication", async () => {
      const response = await supertest(app.getHttpServer()).get(
        "/api/carbon-storage/site-soils?cityCode=01081",
      );

      assert.strictEqual(response.status, 400);
    });

    describe("it returns 400 error if soils parameter format is incorrect", () => {
      const WRONG_SOILS_PARAMS = [
        "soils[0][surfaceArea]=1500&soils[0][type]=culture",
        "soils[0][surfaceArea]=dix&soils[0][type]=CULTIVATION",
        "soils[0][surfaceArea]=-2354&soils[0][type]=CULTIVATION",
      ];

      for (const soilsParam of WRONG_SOILS_PARAMS) {
        it(`given ${soilsParam} as arguments, returns 400`, async () => {
          const response = await supertest(app.getHttpServer()).get(
            `/api/carbon-storage/site-soils?cityCode=01081&${soilsParam}`,
          );

          assert.strictEqual(response.status, 400);
        });
      }
    });

    it("returns 422 for an overseas city, for which there is no reliable data", async () => {
      const response = await supertest(app.getHttpServer()).get(
        "/api/carbon-storage/site-soils?cityCode=97411&soils[0][surfaceArea]=1500&soils[0][type]=CULTIVATION",
      );

      assert.strictEqual(response.status, 422);
      assert.deepStrictEqual(response.body, {
        error: "CARBON_STORAGE_DATA_UNAVAILABLE",
        message: "No reliable carbon storage data for this city",
      });
    });

    it("returns an object with totalCarbonStorage and soilsCarbonStorage", async () => {
      const response = await supertest(app.getHttpServer()).get(
        "/api/carbon-storage/site-soils?cityCode=01081&soils[0][surfaceArea]=1500&soils[0][type]=CULTIVATION&soils[1][surfaceArea]=3000&soils[1][type]=FOREST_DECIDUOUS",
      );

      assert.strictEqual(response.status, 200);
      assert.deepStrictEqual(response.body, {
        totalCarbonStorage: 73.91,
        soilsStorage: [
          {
            type: "CULTIVATION",
            surfaceArea: 1500,
            carbonStorage: 8.25,
            carbonStorageInTonPerSquareMeters: 0.0055,
          },
          {
            type: "FOREST_DECIDUOUS",
            carbonStorageInTonPerSquareMeters: 0.021887,
            surfaceArea: 3000,
            carbonStorage: 65.661,
          },
        ],
      });
    });
  });
});
