import { NestExpressApplication } from "@nestjs/platform-express";
import type { Knex } from "knex";
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import {
  CreateCustomSiteDto,
  CreateExpressSiteDto,
  GetSiteImpactsDto,
  UpdateCustomSiteDto,
} from "shared";
import supertest from "supertest";
import { assertShapeEquals, isDate, isNumber } from "test/assertShapeEquals";
import { authenticateUser, createTestApp } from "test/testApp";
import { v4 as uuid } from "uuid";

import { ACCESS_TOKEN_COOKIE_KEY } from "src/auth/adapters/access-token/accessTokenCookie";
import { SqlConnection } from "src/shared-kernel/adapters/sql-knex/sqlConnection.module";
import { InMemoryMutabilityEvaluationQuery } from "src/site-evaluations/adapters/secondary/queries/InMemoryMutabilityEvaluationQuery";
import { MutafrichesEvaluationQuery } from "src/site-evaluations/adapters/secondary/queries/MutafrichesEvaluationQuery";
import { SqlSiteRepository } from "src/sites/adapters/secondary/site-repository/SqlSiteRepository";
import { buildFriche } from "src/sites/core/models/site.mock";
import { SiteEntity } from "src/sites/core/models/siteEntity";
import { UserBuilder } from "src/users/core/model/user.mock";

type BadRequestResponseBody = {
  errors: { path: string[] }[];
};

function assertBadRequestWithMissingField(
  response: supertest.Response,
  missingField: string,
): void {
  assert.strictEqual(response.status, 400);
  assert.ok("errors" in (response.body as BadRequestResponseBody));

  const responseErrors = (response.body as BadRequestResponseBody).errors;
  assert.strictEqual(responseErrors.length, 1);
  assert.ok(responseErrors[0]?.path.includes(missingField));
}

describe("Sites controller", () => {
  let app: NestExpressApplication;
  let sqlConnection: Knex;
  let sqlSiteRepository: SqlSiteRepository;

  before(async () => {
    app = await createTestApp();
    await app.init();
    sqlConnection = app.get(SqlConnection);
    sqlSiteRepository = app.get(SqlSiteRepository);
  });

  after(async () => {
    await app.close();
    await sqlConnection.destroy();
  });

  describe("POST /sites/create-express", () => {
    it("responds with a 401 when no access token is provided", async () => {
      const requestBody: CreateExpressSiteDto = {
        id: "03a53ffd-4f71-419e-8d04-041311eefa23",
        nature: "AGRICULTURAL_OPERATION",
        activity: "CATTLE_FARMING",
        surfaceArea: 12399,
        address: {
          lat: 2.347,
          long: 48.859,
          city: "Paris",
          banId: "75110_7043",
          cityCode: "75110",
          postCode: "75010",
          value: "Rue de Paradis 75010 Paris",
        },
      };

      const response = await supertest(app.getHttpServer())
        .post("/api/sites/create-express")
        .send(requestBody);

      assert.strictEqual(response.status, 401);
      assert.deepStrictEqual(await sqlConnection("sites").select("id"), []);
    });

    for (const mandatoryField of ["id", "nature", "address"] as const) {
      it(`can't create a site without mandatory field ${mandatoryField}`, async () => {
        const user = new UserBuilder().asLocalAuthority().build();
        const { accessToken } = await authenticateUser(app)(user);
        const requestBody: CreateExpressSiteDto = {
          id: "03a53ffd-4f71-419e-8d04-041311eefa23",
          nature: "AGRICULTURAL_OPERATION",
          activity: "CATTLE_FARMING",
          surfaceArea: 12399,
          address: {
            lat: 2.347,
            long: 48.859,
            city: "Paris",
            banId: "75110_7043",
            cityCode: "75110",
            postCode: "75010",
            value: "Rue de Paradis 75010 Paris",
          },
        };
        // oxlint-disable-next-line typescript/no-dynamic-delete
        delete requestBody[mandatoryField];

        const response = await supertest(app.getHttpServer())
          .post("/api/sites/create-express")
          .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
          .send(requestBody);

        assertBadRequestWithMissingField(response, mandatoryField);
      });
    }

    it("can't create an express friche without friche activity", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);

      const requestBody: Omit<CreateExpressSiteDto, "fricheActivity"> = {
        id: "03a53ffd-4f71-419e-8d04-041311eefa23",
        nature: "FRICHE",
        surfaceArea: 12399,
        address: {
          lat: 2.347,
          long: 48.859,
          city: "Paris",
          banId: "75110_7043",
          cityCode: "75110",
          postCode: "75010",
          value: "Rue de Paradis 75010 Paris",
        },
      };

      const response = await supertest(app.getHttpServer())
        .post("/api/sites/create-express")
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send(requestBody);

      assertBadRequestWithMissingField(response, "fricheActivity");
    });

    it("can't create an express agricultral operation without activity", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);

      const requestBody: Omit<CreateExpressSiteDto, "activity"> = {
        id: "03a53ffd-4f71-419e-8d04-041311eefa23",
        nature: "AGRICULTURAL_OPERATION",
        surfaceArea: 12399,
        address: {
          lat: 2.347,
          long: 48.859,
          city: "Paris",
          banId: "75110_7043",
          cityCode: "75110",
          postCode: "75010",
          value: "Rue de Paradis 75010 Paris",
        },
      };

      const response = await supertest(app.getHttpServer())
        .post("/api/sites/create-express")
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send(requestBody);

      assertBadRequestWithMissingField(response, "activity");
    });

    it("can't create an express natural area without activity", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);

      const requestBody: Omit<CreateExpressSiteDto, "type"> = {
        id: "03a53ffd-4f71-419e-8d04-041311eefa23",
        nature: "NATURAL_AREA",
        surfaceArea: 12399,
        address: {
          lat: 2.347,
          long: 48.859,
          city: "Paris",
          banId: "75110_7043",
          cityCode: "75110",
          postCode: "75010",
          value: "Rue de Paradis 75010 Paris",
        },
      };

      const response = await supertest(app.getHttpServer())
        .post("/api/sites/create-express")
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send(requestBody);

      assertBadRequestWithMissingField(response, "type");
    });

    it("can create an agricultural operation from express props", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);

      const agriculturalOperationDto: CreateExpressSiteDto = {
        id: "03a53ffd-4f71-419e-8d04-041311eefa23",
        nature: "AGRICULTURAL_OPERATION",
        surfaceArea: 12000,
        activity: "MARKET_GARDENING",
        address: {
          lat: 2.347,
          long: 48.859,
          // using a city that is mocked in MockCityDataService
          city: "Longlaville",
          banId: "79f390cd-afe8-41ba-bd62-6b095eb8e6bd",
          cityCode: "54321",
          postCode: "54810",
          value: "Longlaville",
        },
      };
      const response = await supertest(app.getHttpServer())
        .post("/api/sites/create-express")
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send(agriculturalOperationDto);

      assert.strictEqual(response.status, 201);

      const sitesInDb = await sqlConnection("sites").select(
        "id",
        "created_by",
        "nature",
        "surface_area",
      );
      assert.strictEqual(sitesInDb.length, 1);
      assert.deepStrictEqual(sitesInDb[0], {
        id: agriculturalOperationDto.id,
        nature: "AGRICULTURAL_OPERATION",
        created_by: user.id,
        surface_area: 12000,
      });
    });

    it("can create a friche from express props", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);

      const frichDto: CreateExpressSiteDto = {
        id: "599e0580-06eb-4cdd-9c87-aa84ae41a5aa",
        nature: "FRICHE",
        surfaceArea: 134000,
        fricheActivity: "INDUSTRY",
        address: {
          lat: 2.347,
          long: 48.859,
          // using a city that is mocked in MockCityDataService
          city: "Longlaville",
          banId: "79f390cd-afe8-41ba-bd62-6b095eb8e6bd",
          cityCode: "54321",
          postCode: "54810",
          value: "Longlaville",
        },
      };
      const response = await supertest(app.getHttpServer())
        .post("/api/sites/create-express")
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send(frichDto);

      assert.strictEqual(response.status, 201);

      const sitesInDb = await sqlConnection("sites").select(
        "id",
        "nature",
        "created_by",
        "surface_area",
        "friche_activity",
      );
      assert.strictEqual(sitesInDb.length, 1);
      assert.deepStrictEqual(sitesInDb[0], {
        id: frichDto.id,
        nature: "FRICHE",
        created_by: user.id,
        surface_area: 134000,
        friche_activity: "INDUSTRY",
      });
    });

    it("creates the site as the authenticated user, ignoring a createdBy sent in the body", async () => {
      const authenticatedUser = new UserBuilder().asLocalAuthority().build();
      const otherUser = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(authenticatedUser);

      const response = await supertest(app.getHttpServer())
        .post("/api/sites/create-express")
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send({
          id: "599e0580-06eb-4cdd-9c87-aa84ae41a5aa",
          createdBy: otherUser.id,
          nature: "FRICHE",
          surfaceArea: 134000,
          fricheActivity: "INDUSTRY",
          address: {
            lat: 2.347,
            long: 48.859,
            // using a city that is mocked in MockCityDataService
            city: "Longlaville",
            banId: "79f390cd-afe8-41ba-bd62-6b095eb8e6bd",
            cityCode: "54321",
            postCode: "54810",
            value: "Longlaville",
          },
        });

      assert.strictEqual(response.status, 201);
      assert.deepStrictEqual(await sqlConnection("sites").select("id", "created_by"), [
        { id: "599e0580-06eb-4cdd-9c87-aa84ae41a5aa", created_by: authenticatedUser.id },
      ]);
    });
  });

  describe("POST /sites/create-custom", () => {
    it("responds with a 401 when no access token is provided", async () => {
      const requestBody: CreateCustomSiteDto = {
        id: "03a53ffd-4f71-419e-8d04-041311eefa23",
        nature: "NATURAL_AREA",
        naturalAreaType: "FOREST",
        name: "Forêt",
        address: {
          lat: 2.347,
          long: 48.859,
          city: "Paris",
          banId: "75110_7043",
          cityCode: "75110",
          postCode: "75010",
          value: "Rue de Paradis 75010 Paris",
        },
        soilsDistribution: {
          PRAIRIE_GRASS: 1400,
          FOREST_POPLAR: 1500,
        },
        yearlyExpenses: [],
        yearlyIncomes: [],
      };

      const response = await supertest(app.getHttpServer())
        .post("/api/sites/create-custom")
        .send(requestBody);

      assert.strictEqual(response.status, 401);
      assert.deepStrictEqual(await sqlConnection("sites").select("id"), []);
    });

    for (const mandatoryField of [
      "id",
      "nature",
      "name",
      "address",
      "soilsDistribution",
      "yearlyExpenses",
      "yearlyIncomes",
    ] as const) {
      it(`can't create a site without mandatory field ${mandatoryField}`, async () => {
        const user = new UserBuilder().asLocalAuthority().build();
        const { accessToken } = await authenticateUser(app)(user);
        const requestBody = {
          id: "03a53ffd-4f71-419e-8d04-041311eefa23",
          nature: "AGRICULTURAL_OPERATION",
          isSiteOperated: false,
          owner: { name: "Owner name", structureType: "company" },
          name: "Exploitation agricole",
          address: {
            lat: 2.347,
            long: 48.859,
            city: "Paris",
            banId: "75110_7043",
            cityCode: "75110",
            postCode: "75010",
            value: "Rue de Paradis 75010 Paris",
          },
          soilsDistribution: {
            BUILDINGS: 1400,
            MINERAL_SOIL: 1500,
          },
          yearlyExpenses: [],
          yearlyIncomes: [],
          agriculturalOperationActivity: "CATTLE_FARMING",
        };
        // oxlint-disable-next-line typescript/no-dynamic-delete
        delete requestBody[mandatoryField];

        const response = await supertest(app.getHttpServer())
          .post("/api/sites/create-custom")
          .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
          .send(requestBody);

        assert.strictEqual(response.status, 400);
        assert.ok("errors" in (response.body as BadRequestResponseBody));

        const responseErrors = (response.body as BadRequestResponseBody).errors;
        assert.strictEqual(responseErrors.length, 1);
        assert.ok(responseErrors[0]?.path.includes(mandatoryField));
      });
    }

    describe("text length limits", () => {
      const buildFricheDto = (
        overrides: Partial<Extract<CreateCustomSiteDto, { nature: "FRICHE" }>>,
      ): CreateCustomSiteDto => ({
        id: "5b0e2f4a-7c1d-4e8b-9a3f-2d6c8e1b4a70",
        nature: "FRICHE",
        name: "Ancienne usine",
        fricheActivity: "INDUSTRY",
        owner: { structureType: "company", name: "Owner SARL" },
        tenant: { structureType: "company", name: "Tenant SARL" },
        soilsDistribution: { BUILDINGS: 5000, IMPERMEABLE_SOILS: 5000 },
        yearlyExpenses: [],
        yearlyIncomes: [],
        address: {
          city: "Lyon",
          cityCode: "69123",
          postCode: "69001",
          banId: "69123",
          lat: 45.758,
          long: 4.835,
          value: "Lyon",
        },
        ...overrides,
      });

      for (const { field, path, overrides } of [
        { field: "site name", path: ["name"], overrides: { name: "a".repeat(256) } },
        {
          field: "owner name",
          path: ["owner", "name"],
          overrides: { owner: { structureType: "company", name: "a".repeat(256) } },
        },
        {
          field: "tenant name",
          path: ["tenant", "name"],
          overrides: { tenant: { structureType: "company", name: "a".repeat(256) } },
        },
      ] as const) {
        it(`responds with a 400 when the ${field} is longer than 255 characters`, async () => {
          const user = new UserBuilder().asLocalAuthority().build();
          const { accessToken } = await authenticateUser(app)(user);

          const response = await supertest(app.getHttpServer())
            .post("/api/sites/create-custom")
            .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
            .send(buildFricheDto(overrides));

          assert.strictEqual(response.status, 400);
          assert.deepStrictEqual(
            (response.body as BadRequestResponseBody).errors.map((error) => error.path),
            [path],
          );
          assert.deepStrictEqual(await sqlConnection("sites").select("id"), []);
        });
      }

      it("creates a site whose name, owner name and tenant name are 255 characters long", async () => {
        const user = new UserBuilder().asLocalAuthority().build();
        const { accessToken } = await authenticateUser(app)(user);
        const siteName = "s".repeat(255);
        const ownerName = "o".repeat(255);
        const tenantName = "t".repeat(255);

        const response = await supertest(app.getHttpServer())
          .post("/api/sites/create-custom")
          .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
          .send(
            buildFricheDto({
              name: siteName,
              owner: { structureType: "company", name: ownerName },
              tenant: { structureType: "company", name: tenantName },
            }),
          );

        assert.strictEqual(response.status, 201);
        assert.deepStrictEqual(
          await sqlConnection("sites").select("name", "owner_name", "tenant_name"),
          [{ name: siteName, owner_name: ownerName, tenant_name: tenantName }],
        );
      });

      it("responds with a 400 when the urban zone manager name is longer than 255 characters", async () => {
        const user = new UserBuilder().asLocalAuthority().build();
        const { accessToken } = await authenticateUser(app)(user);
        const urbanZoneDto: Extract<CreateCustomSiteDto, { nature: "URBAN_ZONE" }> = {
          id: "0c7d5e2a-3b4f-4a6e-8d1c-9f2b7e5a3c10",
          nature: "URBAN_ZONE",
          urbanZoneType: "ECONOMIC_ACTIVITY_ZONE",
          name: "Zone d'activites",
          address: {
            city: "Lyon",
            cityCode: "69123",
            postCode: "69001",
            banId: "69123",
            lat: 45.758,
            long: 4.835,
            value: "Lyon",
          },
          landParcels: [
            {
              type: "PUBLIC_SPACES",
              surfaceArea: 2000,
              soilsDistribution: { MINERAL_SOIL: 2000 },
            },
          ],
          manager: { structureType: "activity_park_manager", name: "a".repeat(256) },
          vacantCommercialPremisesFootprint: 0,
          yearlyExpenses: [],
          yearlyIncomes: [],
        };

        const response = await supertest(app.getHttpServer())
          .post("/api/sites/create-custom")
          .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
          .send(urbanZoneDto);

        assert.strictEqual(response.status, 400);
        assert.deepStrictEqual(
          (response.body as BadRequestResponseBody).errors.map((error) => error.path),
          [["manager", "name"]],
        );
        assert.deepStrictEqual(await sqlConnection("sites").select("id"), []);
      });
    });

    it("can create an agricultural operation", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);

      const agriculturalOperationDto: CreateCustomSiteDto = {
        id: "03a53ffd-4f71-419e-8d04-041311eefa23",
        nature: "AGRICULTURAL_OPERATION",
        agriculturalOperationActivity: "CATTLE_FARMING",
        isSiteOperated: true,
        name: "Exploitation agricole",
        description: "Description of site",
        owner: { name: "Owner name", structureType: "company" },
        tenant: { name: "Tenant name", structureType: "private_individual" },
        address: {
          lat: 2.347,
          long: 48.859,
          city: "Paris",
          banId: "75110_7043",
          cityCode: "75110",
          postCode: "75010",
          value: "Rue de Paradis 75010 Paris",
        },
        soilsDistribution: {
          PRAIRIE_GRASS: 1400,
          MINERAL_SOIL: 1500,
        },
        yearlyExpenses: [
          {
            amount: 1000,
            bearer: "owner",
            purpose: "security",
          },
        ],
        yearlyIncomes: [
          {
            amount: 200,
            source: "other",
          },
        ],
      };
      const response = await supertest(app.getHttpServer())
        .post("/api/sites/create-custom")
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send(agriculturalOperationDto);

      assert.strictEqual(response.status, 201);

      const sitesInDb = await sqlConnection("sites").select("*");
      assert.strictEqual(sitesInDb.length, 1);
      assert.ok(sitesInDb[0]);
      assertShapeEquals(
        sitesInDb[0],
        {
          id: "03a53ffd-4f71-419e-8d04-041311eefa23",
          created_by: user.id,
          description: "Description of site",
          name: "Exploitation agricole",
          nature: "AGRICULTURAL_OPERATION",
          agricultural_operation_activity: "CATTLE_FARMING",
          natural_area_type: null,
          surface_area: 2900.0,
          creation_mode: "custom",
          owner_name: "Owner name",
          owner_structure_type: "company",
          is_operated: true,
          tenant_name: "Tenant name",
          tenant_structure_type: "private_individual",
          friche_accidents_deaths: null,
          friche_accidents_severe_injuries: null,
          friche_accidents_minor_injuries: null,
          friche_activity: null,
          friche_contaminated_soil_surface_area: null,
          friche_has_contaminated_soils: null,
          status: "active",
          updated_at: null,
        },
        { created_at: isDate },
      );

      const siteAddressInDb = await sqlConnection("addresses").select("value", "site_id");
      assert.deepStrictEqual(siteAddressInDb, [
        { value: agriculturalOperationDto.address.value, site_id: agriculturalOperationDto.id },
      ]);

      const soilsDistributionInDb = await sqlConnection("site_soils_distributions").select(
        "surface_area",
        "soil_type",
        "site_id",
      );
      assert.deepStrictEqual(soilsDistributionInDb, [
        { soil_type: "PRAIRIE_GRASS", surface_area: 1400.0, site_id: agriculturalOperationDto.id },
        { soil_type: "MINERAL_SOIL", surface_area: 1500.0, site_id: agriculturalOperationDto.id },
      ]);

      const expensesInDb = await sqlConnection("site_expenses").select(
        "amount",
        "purpose",
        "bearer",
        "site_id",
      );
      assert.deepStrictEqual(expensesInDb, [
        {
          amount: 1000.0,
          purpose: "security",
          site_id: agriculturalOperationDto.id,
          bearer: "owner",
        },
      ]);

      const incomesInDb = await sqlConnection("site_incomes").select("amount", "source", "site_id");
      assert.deepStrictEqual(incomesInDb, [
        { amount: 200.0, source: "other", site_id: agriculturalOperationDto.id },
      ]);
    });

    it("can create a natural area site", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);

      const naturalAreaDto: CreateCustomSiteDto = {
        id: "03a53ffd-4f71-419e-8d04-041311eefa23",
        nature: "NATURAL_AREA",
        naturalAreaType: "FOREST",
        name: "Forêt",
        description: "Description of site",
        owner: { name: "Owner name", structureType: "company" },
        address: {
          lat: 2.347,
          long: 48.859,
          city: "Paris",
          banId: "75110_7043",
          cityCode: "75110",
          postCode: "75010",
          value: "Rue de Paradis 75010 Paris",
        },
        soilsDistribution: {
          PRAIRIE_GRASS: 1400,
          FOREST_POPLAR: 1500,
        },
        yearlyExpenses: [],
        yearlyIncomes: [],
      };
      const response = await supertest(app.getHttpServer())
        .post("/api/sites/create-custom")
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send(naturalAreaDto);

      assert.strictEqual(response.status, 201);

      const sitesInDb = await sqlConnection("sites").select("*");
      assert.strictEqual(sitesInDb.length, 1);
      assert.ok(sitesInDb[0]);
      assertShapeEquals(
        sitesInDb[0],
        {
          id: "03a53ffd-4f71-419e-8d04-041311eefa23",
          created_by: user.id,
          description: "Description of site",
          name: "Forêt",
          nature: "NATURAL_AREA",
          agricultural_operation_activity: null,
          natural_area_type: "FOREST",
          surface_area: 2900.0,
          creation_mode: "custom",
          owner_name: "Owner name",
          owner_structure_type: "company",
          tenant_name: null,
          tenant_structure_type: null,
          friche_accidents_deaths: null,
          friche_accidents_severe_injuries: null,
          friche_accidents_minor_injuries: null,
          friche_activity: null,
          friche_contaminated_soil_surface_area: null,
          friche_has_contaminated_soils: null,
          is_operated: null,
          status: "active",
          updated_at: null,
        },
        { created_at: isDate },
      );

      const siteAddressInDb = await sqlConnection("addresses").select("value", "site_id");
      assert.deepStrictEqual(siteAddressInDb, [
        { value: naturalAreaDto.address.value, site_id: naturalAreaDto.id },
      ]);

      const soilsDistributionInDb = await sqlConnection("site_soils_distributions").select(
        "surface_area",
        "soil_type",
        "site_id",
      );
      assert.deepStrictEqual(soilsDistributionInDb, [
        { soil_type: "PRAIRIE_GRASS", surface_area: 1400.0, site_id: naturalAreaDto.id },
        { soil_type: "FOREST_POPLAR", surface_area: 1500.0, site_id: naturalAreaDto.id },
      ]);
    });

    it("can create a friche site", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);

      const fricheDto: CreateCustomSiteDto = {
        id: "28b53918-a6f6-43f2-9554-7b5434428f8b",
        nature: "FRICHE",
        name: "Ancienne gare de Bercy",
        description: "Description of site",
        fricheActivity: "RAILWAY",
        owner: { structureType: "department", name: "Le département Paris" },
        tenant: { structureType: "company", name: "Tenant SARL" },
        soilsDistribution: {
          BUILDINGS: 12300,
          MINERAL_SOIL: 12000,
          PRAIRIE_GRASS: 50000,
        },
        yearlyExpenses: [
          {
            amount: 45000,
            purpose: "maintenance",
            bearer: "owner",
          },
        ],
        yearlyIncomes: [],
        accidentsMinorInjuries: 1,
        accidentsSevereInjuries: 2,
        accidentsDeaths: 0,
        contaminatedSoilSurface: 1400.3,
        address: {
          city: "Paris",
          cityCode: "75109",
          postCode: "75009",
          banId: "123abc",
          lat: 48.876517,
          long: 2.330785,
          value: "1 rue de Londres, 75009 Paris",
          streetName: "rue de Londres",
        },
      };
      const response = await supertest(app.getHttpServer())
        .post("/api/sites/create-custom")
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send(fricheDto);

      assert.strictEqual(response.status, 201);

      const sitesInDb = await sqlConnection("sites").select("*");
      assert.strictEqual(sitesInDb.length, 1);
      assert.ok(sitesInDb[0]);
      assertShapeEquals(
        sitesInDb[0],
        {
          id: "28b53918-a6f6-43f2-9554-7b5434428f8b",
          created_by: user.id,
          creation_mode: "custom",
          name: "Ancienne gare de Bercy",
          owner_structure_type: "department",
          owner_name: "Le département Paris",
          tenant_structure_type: "company",
          tenant_name: "Tenant SARL",
          friche_contaminated_soil_surface_area: 1400.3,
          friche_has_contaminated_soils: true,
          surface_area: 74300,
          description: "Description of site",
          friche_activity: "RAILWAY",
          nature: "FRICHE",
          friche_accidents_deaths: 0,
          friche_accidents_severe_injuries: 2,
          friche_accidents_minor_injuries: 1,
          agricultural_operation_activity: null,
          natural_area_type: null,
          is_operated: null,
          status: "active",
          updated_at: null,
        },
        { created_at: isDate },
      );

      const siteAddressInDb = await sqlConnection("addresses").select("value", "site_id");
      assert.deepStrictEqual(siteAddressInDb, [
        { value: fricheDto.address.value, site_id: fricheDto.id },
      ]);

      const soilsDistributionInDb = await sqlConnection("site_soils_distributions").select(
        "surface_area",
        "soil_type",
        "site_id",
      );
      assert.deepStrictEqual(soilsDistributionInDb, [
        { soil_type: "BUILDINGS", surface_area: 12300.0, site_id: fricheDto.id },
        { soil_type: "MINERAL_SOIL", surface_area: 12000.0, site_id: fricheDto.id },
        { soil_type: "PRAIRIE_GRASS", surface_area: 50000.0, site_id: fricheDto.id },
      ]);

      const expensesInDb = await sqlConnection("site_expenses").select(
        "amount",
        "purpose",
        "bearer",
        "site_id",
      );
      assert.deepStrictEqual(expensesInDb, [
        { amount: 45000.0, purpose: "maintenance", site_id: fricheDto.id, bearer: "owner" },
      ]);

      const incomesInDb = await sqlConnection("site_incomes").select("amount", "source");
      assert.deepStrictEqual(incomesInDb, []);
    });

    it("can create an urban zone site", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);

      const urbanZoneDto: Extract<CreateCustomSiteDto, { nature: "URBAN_ZONE" }> = {
        id: "9fef4ed1-61cd-4787-b48c-20d7b419f3d3",
        nature: "URBAN_ZONE",
        urbanZoneType: "ECONOMIC_ACTIVITY_ZONE",
        name: "Zone d'activites des Chenes",
        description: "Zone urbaine avec ilots d'activite et espaces publics",
        owner: { name: "Ville de Paris", structureType: "municipality" },
        address: {
          city: "Paris",
          cityCode: "75109",
          postCode: "75009",
          banId: "123abc",
          lat: 48.876517,
          long: 2.330785,
          value: "1 rue de Londres, 75009 Paris",
          streetName: "rue de Londres",
        },
        landParcels: [
          {
            type: "COMMERCIAL_ACTIVITY_AREA",
            surfaceArea: 5000,
            buildingsFloorSurfaceArea: 3200,
            soilsDistribution: {
              BUILDINGS: 2500,
              IMPERMEABLE_SOILS: 1500,
              MINERAL_SOIL: 1000,
            },
          },
          {
            type: "PUBLIC_SPACES",
            surfaceArea: 2000,
            soilsDistribution: {
              MINERAL_SOIL: 1200,
              ARTIFICIAL_GRASS_OR_BUSHES_FILLED: 800,
            },
          },
        ],
        hasContaminatedSoils: true,
        contaminatedSoilSurface: 150,
        manager: { structureType: "activity_park_manager", name: "Gestionnaire ZAE" },
        vacantCommercialPremisesFootprint: 900,
        vacantCommercialPremisesFloorArea: 1200,
        fullTimeJobsEquivalent: 42,
        yearlyExpenses: [
          {
            amount: 45000,
            bearer: "owner",
            purpose: "maintenance",
          },
        ],
        yearlyIncomes: [
          {
            amount: 12000,
            source: "other",
          },
        ],
      };

      const response = await supertest(app.getHttpServer())
        .post("/api/sites/create-custom")
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send(urbanZoneDto);

      assert.strictEqual(response.status, 201);

      const sitesInDb = await sqlConnection("sites").select("*");
      assert.strictEqual(sitesInDb.length, 1);
      assert.ok(sitesInDb[0]);
      assertShapeEquals(
        sitesInDb[0],
        {
          id: urbanZoneDto.id,
          created_by: user.id,
          creation_mode: "custom",
          name: "Zone d'activites des Chenes",
          owner_structure_type: "municipality",
          owner_name: "Ville de Paris",
          tenant_structure_type: null,
          tenant_name: null,
          surface_area: 7000,
          description: "Zone urbaine avec ilots d'activite et espaces publics",
          nature: "URBAN_ZONE",
          friche_contaminated_soil_surface_area: null,
          friche_has_contaminated_soils: null,
          friche_activity: null,
          friche_accidents_deaths: null,
          friche_accidents_severe_injuries: null,
          friche_accidents_minor_injuries: null,
          agricultural_operation_activity: null,
          natural_area_type: null,
          is_operated: null,
          status: "active",
          updated_at: null,
        },
        { created_at: isDate },
      );

      const urbanZoneFeaturesInDb = await sqlConnection("site_urban_zone_features").select(
        "site_id",
        "urban_zone_type",
        "land_parcels",
        "has_contaminated_soils",
        "contaminated_soil_surface",
        "manager_structure_type",
        "manager_name",
        "vacant_commercial_premises_footprint",
        "vacant_commercial_premises_floor_area",
        "full_time_jobs_equivalent",
      );
      assert.deepStrictEqual(urbanZoneFeaturesInDb, [
        {
          site_id: urbanZoneDto.id,
          urban_zone_type: "ECONOMIC_ACTIVITY_ZONE",
          land_parcels: urbanZoneDto.landParcels,
          has_contaminated_soils: true,
          contaminated_soil_surface: 150.0,
          manager_structure_type: "activity_park_manager",
          manager_name: "Gestionnaire ZAE",
          vacant_commercial_premises_footprint: 900.0,
          vacant_commercial_premises_floor_area: 1200.0,
          full_time_jobs_equivalent: 42.0,
        },
      ]);

      const siteAddressInDb = await sqlConnection("addresses").select("value", "site_id");
      assert.deepStrictEqual(siteAddressInDb, [
        { value: urbanZoneDto.address.value, site_id: urbanZoneDto.id },
      ]);

      const soilsDistributionInDb = await sqlConnection("site_soils_distributions").select("*");
      assert.deepStrictEqual(soilsDistributionInDb, []);
    });

    it("creates the site as the authenticated user, ignoring a createdBy sent in the body", async () => {
      const authenticatedUser = new UserBuilder().asLocalAuthority().build();
      const otherUser = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(authenticatedUser);

      const response = await supertest(app.getHttpServer())
        .post("/api/sites/create-custom")
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send({
          id: "03a53ffd-4f71-419e-8d04-041311eefa23",
          createdBy: otherUser.id,
          nature: "NATURAL_AREA",
          naturalAreaType: "FOREST",
          name: "Forêt",
          address: {
            lat: 2.347,
            long: 48.859,
            city: "Paris",
            banId: "75110_7043",
            cityCode: "75110",
            postCode: "75010",
            value: "Rue de Paradis 75010 Paris",
          },
          soilsDistribution: {
            PRAIRIE_GRASS: 1400,
            FOREST_POPLAR: 1500,
          },
          yearlyExpenses: [],
          yearlyIncomes: [],
        });

      assert.strictEqual(response.status, 201);
      assert.deepStrictEqual(await sqlConnection("sites").select("id", "created_by"), [
        { id: "03a53ffd-4f71-419e-8d04-041311eefa23", created_by: authenticatedUser.id },
      ]);
    });
  });

  describe("GET /sites/:siteId/features", () => {
    it("gets a 401 error when no authentication is provided", async () => {
      const siteId = uuid();
      const response = await supertest(app.getHttpServer())
        .get(`/api/sites/${siteId}/features`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=nope`)
        .send();

      assert.strictEqual(response.status, 401);
    });

    it("gets a 404 error when site does not exist", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);

      const siteId = uuid();
      const response = await supertest(app.getHttpServer())
        .get(`/api/sites/${siteId}/features`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send();

      assert.strictEqual(response.status, 404);
    });

    it("gets a 200 response when site exists", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);

      const siteId = uuid();
      await sqlConnection("sites").insert({
        id: siteId,
        created_by: user.id,
        name: "Friche Amiens",
        nature: "FRICHE",
        description: "Description of site",
        surface_area: 14000,
        owner_name: "Owner name",
        owner_structure_type: "company",
        tenant_structure_type: "company",
        created_at: new Date(),
        friche_activity: "INDUSTRY",
        friche_has_contaminated_soils: true,
        friche_contaminated_soil_surface_area: 230,
        friche_accidents_deaths: 1,
        friche_accidents_minor_injuries: 2,
        friche_accidents_severe_injuries: 3,
      });

      await sqlConnection("addresses").insert({
        id: uuid(),
        site_id: siteId,
        value: "8 Boulevard du Port 80000 Amiens",
        street_number: "8",
        street_name: "Boulevard du Port",
        city_code: "80021",
        post_code: "80000",
        city: "Amiens",
        ban_id: "80021_6590_00008",
        long: 49.897443,
        lat: 2.290084,
      });

      await sqlConnection("site_soils_distributions").insert([
        { id: uuid(), site_id: siteId, soil_type: "FOREST_MIXED", surface_area: 1200 },
        { id: uuid(), site_id: siteId, soil_type: "PRAIRIE_GRASS", surface_area: 12800 },
      ]);
      await sqlConnection("site_expenses").insert([
        {
          id: uuid(),
          site_id: siteId,
          amount: 3300,
          purpose: "security",
          bearer: "owner",
        },
      ]);

      const response = await supertest(app.getHttpServer())
        .get(`/api/sites/${siteId}/features`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send();

      assert.strictEqual(response.status, 200);
      assert.deepStrictEqual(response.body, {
        id: siteId,
        name: "Friche Amiens",
        nature: "FRICHE",
        isExpressSite: false,
        surfaceArea: 14000,
        owner: { name: "Owner name", structureType: "company" },
        tenant: { structureType: "company" },
        hasContaminatedSoils: true,
        contaminatedSoilSurface: 230,
        address: {
          value: "8 Boulevard du Port 80000 Amiens",
          streetNumber: "8",
          streetName: "Boulevard du Port",
          banId: "80021_6590_00008",
          postCode: "80000",
          cityCode: "80021",
          city: "Amiens",
          long: 49.897443,
          lat: 2.290084,
        },
        soilsDistribution: {
          FOREST_MIXED: 1200,
          PRAIRIE_GRASS: 12800,
        },
        description: "Description of site",
        fricheActivity: "INDUSTRY",
        yearlyExpenses: [{ amount: 3300, purpose: "security", bearer: "owner" }],
        yearlyIncomes: [],
        accidentsDeaths: 1,
        accidentsMinorInjuries: 2,
        accidentsSevereInjuries: 3,
      });
    });

    it("gets a 200 response and returns agricultural site with incomes", async () => {
      const siteId = uuid();

      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);

      await sqlConnection("sites").insert({
        id: siteId,
        created_by: user.id,
        name: "Viticulture Amiens",
        nature: "AGRICULTURAL_OPERATION",
        agricultural_operation_activity: "CATTLE_FARMING",
        description: "Description of site",
        surface_area: 14000,
        owner_name: "Owner name",
        owner_structure_type: "company",
        tenant_structure_type: "company",
        created_at: new Date(),
      });

      await sqlConnection("addresses").insert({
        id: uuid(),
        site_id: siteId,
        value: "8 Boulevard du Port 80000 Amiens",
        street_number: "8",
        street_name: "Boulevard du Port",
        city_code: "80021",
        post_code: "80000",
        city: "Amiens",
        ban_id: "80021_6590_00008",
        long: 49.897443,
        lat: 2.290084,
      });

      await sqlConnection("site_soils_distributions").insert([
        { id: uuid(), site_id: siteId, soil_type: "FOREST_MIXED", surface_area: 1200 },
        { id: uuid(), site_id: siteId, soil_type: "PRAIRIE_GRASS", surface_area: 12800 },
      ]);

      await sqlConnection("site_expenses").insert([
        {
          id: uuid(),
          site_id: siteId,
          amount: 3300,
          purpose: "operationCosts",
          bearer: "owner",
        },
      ]);

      await sqlConnection("site_incomes").insert([
        {
          id: uuid(),
          site_id: siteId,
          amount: 5000,
          source: "subsidies",
        },
      ]);

      const response = await supertest(app.getHttpServer())
        .get(`/api/sites/${siteId}/features`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send();

      assert.strictEqual(response.status, 200);
      assert.deepStrictEqual(response.body, {
        id: siteId,
        name: "Viticulture Amiens",
        nature: "AGRICULTURAL_OPERATION",
        agriculturalOperationActivity: "CATTLE_FARMING",
        isExpressSite: false,
        surfaceArea: 14000,
        owner: { name: "Owner name", structureType: "company" },
        tenant: { structureType: "company" },
        address: {
          value: "8 Boulevard du Port 80000 Amiens",
          streetNumber: "8",
          streetName: "Boulevard du Port",
          banId: "80021_6590_00008",
          postCode: "80000",
          cityCode: "80021",
          city: "Amiens",
          long: 49.897443,
          lat: 2.290084,
        },
        soilsDistribution: {
          FOREST_MIXED: 1200,
          PRAIRIE_GRASS: 12800,
        },
        description: "Description of site",
        yearlyExpenses: [{ amount: 3300, purpose: "operationCosts", bearer: "owner" }],
        yearlyIncomes: [{ amount: 5000, source: "subsidies" }],
      });
    });

    it("gets a 200 response and returns isSiteOperated for an agricultural site", async () => {
      const siteId = uuid();

      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);

      await sqlConnection("sites").insert({
        id: siteId,
        created_by: user.id,
        name: "Exploitation opérée",
        nature: "AGRICULTURAL_OPERATION",
        agricultural_operation_activity: "CATTLE_FARMING",
        surface_area: 14000,
        owner_name: "Owner name",
        owner_structure_type: "company",
        is_operated: true,
        created_at: new Date(),
      });

      await sqlConnection("addresses").insert({
        id: uuid(),
        site_id: siteId,
        value: "8 Boulevard du Port 80000 Amiens",
        city_code: "80021",
        post_code: "80000",
        city: "Amiens",
        long: 49.897443,
        lat: 2.290084,
      });

      const featuresResponse = await supertest(app.getHttpServer())
        .get(`/api/sites/${siteId}/features`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send();

      assert.strictEqual(featuresResponse.status, 200);
      assert.strictEqual(
        (featuresResponse.body as { isSiteOperated?: boolean }).isSiteOperated,
        true,
      );

      const viewResponse = await supertest(app.getHttpServer())
        .get(`/api/sites/${siteId}`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send();

      assert.strictEqual(viewResponse.status, 200);
      assert.strictEqual(
        (viewResponse.body as { features: { isSiteOperated?: boolean } }).features.isSiteOperated,
        true,
      );
    });

    it("gets a 200 response and returns natural area site with type", async () => {
      const siteId = uuid();

      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);

      await sqlConnection("sites").insert({
        id: siteId,
        created_by: user.id,
        name: "Prairie Amiens",
        nature: "NATURAL_AREA",
        natural_area_type: "PRAIRIE",
        description: "Description of site",
        surface_area: 15000,
        owner_name: "Owner name",
        owner_structure_type: "company",
        created_at: new Date(),
      });

      await sqlConnection("addresses").insert({
        id: uuid(),
        site_id: siteId,
        value: "8 Boulevard du Port 80000 Amiens",
        street_number: "8",
        street_name: "Boulevard du Port",
        city_code: "80021",
        post_code: "80000",
        city: "Amiens",
        ban_id: "80021_6590_00008",
        long: 49.897443,
        lat: 2.290084,
      });

      await sqlConnection("site_soils_distributions").insert([
        { id: uuid(), site_id: siteId, soil_type: "PRAIRIE_GRASS", surface_area: 15000 },
      ]);

      const response = await supertest(app.getHttpServer())
        .get(`/api/sites/${siteId}/features`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send();

      assert.strictEqual(response.status, 200);
      assert.deepStrictEqual(response.body, {
        id: siteId,
        nature: "NATURAL_AREA",
        name: "Prairie Amiens",
        naturalAreaType: "PRAIRIE",
        isExpressSite: false,
        surfaceArea: 15000,
        owner: { name: "Owner name", structureType: "company" },
        address: {
          value: "8 Boulevard du Port 80000 Amiens",
          streetNumber: "8",
          streetName: "Boulevard du Port",
          banId: "80021_6590_00008",
          postCode: "80000",
          cityCode: "80021",
          city: "Amiens",
          long: 49.897443,
          lat: 2.290084,
        },
        soilsDistribution: {
          PRAIRIE_GRASS: 15000,
        },
        description: "Description of site",
        yearlyExpenses: [],
        yearlyIncomes: [],
      });
    });
  });

  describe("GET /sites/:siteId", () => {
    it("gets a 401 error when no authentication is provided", async () => {
      const siteId = uuid();
      const response = await supertest(app.getHttpServer())
        .get(`/api/sites/${siteId}`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=nope`)
        .send();

      assert.strictEqual(response.status, 401);
    });

    it("gets a 404 error when site does not exist", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);

      const siteId = uuid();
      const response = await supertest(app.getHttpServer())
        .get(`/api/sites/${siteId}`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send();

      assert.strictEqual(response.status, 404);
    });

    it("gets a 200 response with site features, actions and reconversion projects", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);

      const siteId = uuid();
      const project1Id = uuid();
      const project2Id = uuid();

      await sqlConnection("sites").insert({
        id: siteId,
        created_by: user.id,
        creation_mode: "custom",
        name: "Friche with projects",
        nature: "FRICHE",
        description: "Site description",
        surface_area: 20000,
        owner_name: "Owner name",
        owner_structure_type: "company",
        created_at: new Date(),
        friche_activity: "INDUSTRY",
      });

      await sqlConnection("addresses").insert({
        id: uuid(),
        site_id: siteId,
        value: "10 Rue Test 75001 Paris",
        city: "Paris",
        city_code: "75001",
        post_code: "75001",
        ban_id: "75001_test",
        lat: 48.856614,
        long: 2.352222,
      });

      await sqlConnection("site_soils_distributions").insert([
        { id: uuid(), site_id: siteId, soil_type: "BUILDINGS", surface_area: 20000 },
      ]);

      await sqlConnection("reconversion_projects").insert([
        {
          id: project1Id,
          name: "Solar Project",
          related_site_id: siteId,
          created_by: user.id,
          creation_mode: "custom",
          created_at: new Date(),
        },
        {
          id: project2Id,
          name: "Urban Project",
          related_site_id: siteId,
          created_by: user.id,
          creation_mode: "express",
          created_at: new Date(),
        },
      ]);

      await sqlConnection("reconversion_project_development_plans").insert([
        {
          id: uuid(),
          type: "PHOTOVOLTAIC_POWER_PLANT",
          reconversion_project_id: project1Id,
          features: {},
        },
        {
          id: uuid(),
          type: "URBAN_PROJECT",
          reconversion_project_id: project2Id,
          features: {},
        },
      ]);

      await sqlConnection("site_actions").insert([
        {
          id: uuid(),
          site_id: siteId,
          action_type: "EVALUATE_COMPATIBILITY",
          status: "todo",
          created_at: new Date(),
        },
        {
          id: uuid(),
          site_id: siteId,
          action_type: "REQUEST_FUNDING_INFORMATION",
          status: "done",
          created_at: new Date(),
        },
      ]);

      const response = await supertest(app.getHttpServer())
        .get(`/api/sites/${siteId}`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send();

      assert.strictEqual(response.status, 200);
      assert.deepStrictEqual(response.body, {
        id: siteId,
        features: {
          id: siteId,
          name: "Friche with projects",
          nature: "FRICHE",
          isExpressSite: false,
          surfaceArea: 20000,
          owner: { name: "Owner name", structureType: "company" },
          address: {
            value: "10 Rue Test 75001 Paris",
            city: "Paris",
            cityCode: "75001",
            postCode: "75001",
            banId: "75001_test",
            lat: 48.856614,
            long: 2.352222,
          },
          soilsDistribution: {
            BUILDINGS: 20000,
          },
          description: "Site description",
          fricheActivity: "INDUSTRY",
          yearlyExpenses: [],
          yearlyIncomes: [],
        },
        actions: [
          { action: "EVALUATE_COMPATIBILITY", status: "todo" },
          { action: "REQUEST_FUNDING_INFORMATION", status: "done" },
        ],
        reconversionProjects: [
          {
            id: project1Id,
            name: "Solar Project",
            type: "PHOTOVOLTAIC_POWER_PLANT",
            express: false,
          },
          {
            id: project2Id,
            name: "Urban Project",
            type: "URBAN_PROJECT",
            express: true,
          },
        ],
        compatibilityEvaluation: null,
        isEditable: false,
        notEditableReason: "ACTIVE_RECONVERSION_PROJECT",
      });
    });

    it("gets a 200 response with site features, actions and compatibility evaluation", async () => {
      // Prepare in-memory MutafrichesEvaluationQuery with a mocked response
      const mutafrichesEvaluationId = uuid();
      const inMemoryMutafrichesQuery = new InMemoryMutabilityEvaluationQuery();
      inMemoryMutafrichesQuery.setResponseForId(mutafrichesEvaluationId, {
        mutafrichesId: mutafrichesEvaluationId,
        usages: [{ rank: 1, usage: "culture", score: 5 }],
        reliabilityScore: 3,
      });

      // Note: appWithOverride shares the same Knex pool singleton (SqlConnectionModule uses
      // useValue: knex(knexConfig) evaluated once at module load). Closing appWithOverride would
      // destroy that pool and break the outer app. We intentionally skip close() here; the outer
      // app's after() hook handles the shared connection teardown.
      const appWithOverride = await createTestApp({
        providerOverrides: [
          { token: MutafrichesEvaluationQuery, useValue: inMemoryMutafrichesQuery },
        ],
      });
      await appWithOverride.init();

      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(appWithOverride)(user);

      const siteId = uuid();

      await sqlConnection("sites").insert({
        id: siteId,
        created_by: user.id,
        creation_mode: "custom",
        name: "Friche with compatibility evaluation",
        nature: "FRICHE",
        description: "Site with evaluation",
        surface_area: 25000,
        owner_name: "Owner name",
        owner_structure_type: "company",
        created_at: new Date(),
        friche_activity: "INDUSTRY",
      });

      await sqlConnection("addresses").insert({
        id: uuid(),
        site_id: siteId,
        value: "15 Boulevard Test 75002 Paris",
        city: "Paris",
        city_code: "75002",
        post_code: "75002",
        ban_id: "75002_eval",
        lat: 48.8566,
        long: 2.3522,
      });

      await sqlConnection("site_soils_distributions").insert([
        { id: uuid(), site_id: siteId, soil_type: "BUILDINGS", surface_area: 25000 },
      ]);

      await sqlConnection("site_actions").insert([
        {
          id: uuid(),
          site_id: siteId,
          action_type: "EVALUATE_COMPATIBILITY",
          status: "done",
          created_at: new Date(),
        },
      ]);

      await sqlConnection("reconversion_compatibility_evaluations").insert({
        id: uuid(),
        created_by: user.id,
        related_site_id: siteId,
        mutafriches_evaluation_id: mutafrichesEvaluationId,
        status: "completed",
        created_at: new Date(),
      });

      const response = await supertest(appWithOverride.getHttpServer())
        .get(`/api/sites/${siteId}`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send();

      assert.strictEqual(response.status, 200);
      assert.deepStrictEqual(response.body, {
        id: siteId,
        features: {
          id: siteId,
          name: "Friche with compatibility evaluation",
          nature: "FRICHE",
          isExpressSite: false,
          surfaceArea: 25000,
          owner: { name: "Owner name", structureType: "company" },
          address: {
            value: "15 Boulevard Test 75002 Paris",
            city: "Paris",
            cityCode: "75002",
            postCode: "75002",
            banId: "75002_eval",
            lat: 48.8566,
            long: 2.3522,
          },
          soilsDistribution: {
            BUILDINGS: 25000,
          },
          description: "Site with evaluation",
          fricheActivity: "INDUSTRY",
          yearlyExpenses: [],
          yearlyIncomes: [],
        },
        actions: [{ action: "EVALUATE_COMPATIBILITY", status: "done" }],
        reconversionProjects: [],
        compatibilityEvaluation: {
          results: [
            {
              score: 5,
              usage: "culture",
            },
          ],
          reliabilityScore: 3,
        },
        isEditable: true,
        notEditableReason: null,
      });
    });

    it("returns notEditableReason NOT_CREATOR when the requester did not create the site", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);

      const site = buildFriche({ id: uuid() });
      await sqlSiteRepository.save({
        ...site,
        createdAt: new Date(),
        createdBy: uuid(),
        creationMode: "custom",
        status: "active",
      });

      const response = await supertest(app.getHttpServer())
        .get(`/api/sites/${site.id}`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send();

      assert.strictEqual(response.status, 200);
      assert.strictEqual((response.body as { isEditable: boolean }).isEditable, false);
      assert.strictEqual(
        (response.body as { notEditableReason: string }).notEditableReason,
        "NOT_CREATOR",
      );
    });

    it("returns notEditableReason NOT_CUSTOM for an express site", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);

      const site = buildFriche({ id: uuid() });
      await sqlSiteRepository.save({
        ...site,
        createdAt: new Date(),
        createdBy: user.id,
        creationMode: "express",
        status: "active",
      });

      const response = await supertest(app.getHttpServer())
        .get(`/api/sites/${site.id}`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send();

      assert.strictEqual(response.status, 200);
      assert.strictEqual((response.body as { isEditable: boolean }).isEditable, false);
      assert.strictEqual(
        (response.body as { notEditableReason: string }).notEditableReason,
        "NOT_CUSTOM",
      );
    });

    it("returns notEditableReason NOT_CUSTOM for a csv-imported site, while features.isExpressSite stays false", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);

      const site = buildFriche({ id: uuid() });
      await sqlSiteRepository.save({
        ...site,
        createdAt: new Date(),
        createdBy: user.id,
        creationMode: "csv-import",
        status: "active",
      });

      const response = await supertest(app.getHttpServer())
        .get(`/api/sites/${site.id}`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send();

      assert.strictEqual(response.status, 200);
      const body = response.body as {
        isEditable: boolean;
        notEditableReason: string;
        features: { isExpressSite: boolean };
      };
      assert.strictEqual(body.isEditable, false);
      assert.strictEqual(body.notEditableReason, "NOT_CUSTOM");
      assert.strictEqual(body.features.isExpressSite, false);
    });

    it("returns notEditableReason ACTIVE_RECONVERSION_PROJECT when the site has an active reconversion project", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);

      const site = buildFriche({ id: uuid() });
      await sqlSiteRepository.save({
        ...site,
        createdAt: new Date(),
        createdBy: user.id,
        creationMode: "custom",
        status: "active",
      });

      await sqlConnection("reconversion_projects").insert({
        id: uuid(),
        name: "Active project",
        related_site_id: site.id,
        created_by: user.id,
        creation_mode: "custom",
        status: "active",
        created_at: new Date(),
      });

      const response = await supertest(app.getHttpServer())
        .get(`/api/sites/${site.id}`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send();

      assert.strictEqual(response.status, 200);
      assert.strictEqual((response.body as { isEditable: boolean }).isEditable, false);
      assert.strictEqual(
        (response.body as { notEditableReason: string }).notEditableReason,
        "ACTIVE_RECONVERSION_PROJECT",
      );
    });

    it("returns isEditable true when the site's only reconversion project is archived", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);

      const site = buildFriche({ id: uuid() });
      await sqlSiteRepository.save({
        ...site,
        createdAt: new Date(),
        createdBy: user.id,
        creationMode: "custom",
        status: "active",
      });

      await sqlConnection("reconversion_projects").insert({
        id: uuid(),
        name: "Archived project",
        related_site_id: site.id,
        created_by: user.id,
        creation_mode: "custom",
        status: "archived",
        created_at: new Date(),
      });

      const response = await supertest(app.getHttpServer())
        .get(`/api/sites/${site.id}`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send();

      assert.strictEqual(response.status, 200);
      assert.strictEqual((response.body as { isEditable: boolean }).isEditable, true);
      assert.strictEqual(
        (response.body as { notEditableReason: string | null }).notEditableReason,
        null,
      );
    });
  });

  describe("GET /sites/:siteId/real-estate-valuation", () => {
    it("gets a 401 error when no authentication is provided", async () => {
      const siteId = uuid();
      const response = await supertest(app.getHttpServer())
        .get(`/api/sites/${siteId}/real-estate-valuation`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=nope`)
        .send();

      assert.strictEqual(response.status, 401);
    });

    it("gets a 404 error when site does not exist", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);

      const siteId = uuid();
      const response = await supertest(app.getHttpServer())
        .get(`/api/sites/${siteId}/real-estate-valuation`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send();

      assert.strictEqual(response.status, 404);
    });

    it("gets a 200 response with correct valuation for existing site", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);

      const siteId = uuid();
      // City code 75056 (Paris) has propertyValueMedianPricePerSquareMeters = 10540 €/m² in seeded city_stats
      await sqlConnection("sites").insert({
        id: siteId,
        created_by: user.id,
        name: "Test Site",
        nature: "FRICHE",
        surface_area: 1000, // 1000 m²
        owner_structure_type: "company",
        created_at: new Date(),
        friche_activity: "INDUSTRY",
      });

      await sqlConnection("addresses").insert({
        id: uuid(),
        site_id: siteId,
        value: "10 Rue Test 75001 Paris",
        city: "Paris",
        city_code: "75056", // Paris - 10540 €/m² from seeded city_stats
        post_code: "75001",
        ban_id: "75001_test",
        lat: 48.856614,
        long: 2.352222,
      });

      const response = await supertest(app.getHttpServer())
        .get(`/api/sites/${siteId}/real-estate-valuation`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send();

      assert.strictEqual(response.status, 200);
      // sellingPrice = 1000 * 10540 = 10_540_000
      // propertyTransferDuties = 10_540_000 * 0.0581 (TRANSFER_TAX_PERCENT_PER_TRANSACTION) = 612_374
      assert.deepStrictEqual(response.body, {
        sellingPrice: 10_143_000,
        propertyTransferDuties: 589_308,
      });
    });
  });

  describe("POST /sites/:siteId/archive", () => {
    it("gets a 401 when not authenticated", async () => {
      const response = await supertest(app.getHttpServer())
        .post(`/api/sites/${uuid()}/archive`)
        .send();

      assert.strictEqual(response.status, 401);
    });

    it("gets a 404 when site does not exist", async () => {
      const userId = uuid();
      const user = new UserBuilder().withId(userId).asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);

      const response = await supertest(app.getHttpServer())
        .post(`/api/sites/${uuid()}/archive`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send();

      assert.strictEqual(response.status, 404);
    });

    it("gets a 403 when user is not the creator of the site", async () => {
      const siteId = uuid();

      const authenticatedUser = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(authenticatedUser);

      // Create a site
      await sqlConnection("sites").insert({
        id: siteId,
        created_by: uuid(),
        name: "Site name",
        surface_area: 14000,
        owner_structure_type: "company",
        created_at: new Date(),
      });

      const response = await supertest(app.getHttpServer())
        .post(`/api/sites/${siteId}/archive`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send();

      assert.strictEqual(response.status, 403);
    });

    it("successfully archive a site", async () => {
      const siteId = uuid();

      const authenticatedUser = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(authenticatedUser);

      // Create a site
      await sqlConnection("sites").insert({
        id: siteId,
        created_by: authenticatedUser.id,
        name: "Site name",
        surface_area: 14000,
        owner_structure_type: "local_authority",
        created_at: new Date(),
      });

      const response = await supertest(app.getHttpServer())
        .post(`/api/sites/${siteId}/archive`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send();

      assert.strictEqual(response.status, 201);

      const sites = await sqlConnection("sites").where({ id: siteId }).select("*");

      assert.strictEqual(sites.length, 1);
      assert.strictEqual(sites[0]?.status, "archived");
      assert.ok(sites[0]?.updated_at !== undefined);
    });
  });

  describe("PUT /sites/:siteId", () => {
    function buildUpdateDto(overrides?: { name?: string }): UpdateCustomSiteDto {
      return {
        nature: "FRICHE",
        name: overrides?.name ?? "Corrected friche name",
        address: {
          city: "Lyon",
          cityCode: "69123",
          postCode: "69001",
          banId: "69123_abc",
          lat: 45.764,
          long: 4.8357,
          value: "1 rue de la République, 69001 Lyon",
        },
        soilsDistribution: {
          BUILDINGS: 2000,
          MINERAL_SOIL: 3000,
        },
        yearlyExpenses: [],
        yearlyIncomes: [],
      };
    }

    async function seedSite(overrides: {
      createdBy: string;
      creationMode?: SiteEntity["creationMode"];
    }): Promise<{ siteId: string }> {
      const siteId = uuid();
      const site = buildFriche({ id: siteId });
      await sqlSiteRepository.save({
        ...site,
        createdAt: new Date(),
        createdBy: overrides.createdBy,
        creationMode: overrides.creationMode ?? "custom",
        status: "active",
      });
      return { siteId };
    }

    it("gets a 401 when not authenticated", async () => {
      const response = await supertest(app.getHttpServer())
        .put(`/api/sites/${uuid()}`)
        .send(buildUpdateDto());

      assert.strictEqual(response.status, 401);
    });

    it("gets a 404 when site does not exist", async () => {
      const authenticatedUser = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(authenticatedUser);

      const response = await supertest(app.getHttpServer())
        .put(`/api/sites/${uuid()}`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send(buildUpdateDto());

      assert.strictEqual(response.status, 404);
    });

    it("gets a 403 when user is not the creator of the site", async () => {
      const authenticatedUser = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(authenticatedUser);
      const { siteId } = await seedSite({ createdBy: uuid() });

      const response = await supertest(app.getHttpServer())
        .put(`/api/sites/${siteId}`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send(buildUpdateDto());

      assert.strictEqual(response.status, 403);
    });

    it("gets a 403 when the site is express-created (not custom)", async () => {
      const authenticatedUser = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(authenticatedUser);
      const { siteId } = await seedSite({
        createdBy: authenticatedUser.id,
        creationMode: "express",
      });

      const response = await supertest(app.getHttpServer())
        .put(`/api/sites/${siteId}`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send(buildUpdateDto());

      assert.strictEqual(response.status, 403);
    });

    it("gets a 403 when the site is csv-import-created (not custom)", async () => {
      const authenticatedUser = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(authenticatedUser);
      const { siteId } = await seedSite({
        createdBy: authenticatedUser.id,
        creationMode: "csv-import",
      });

      const response = await supertest(app.getHttpServer())
        .put(`/api/sites/${siteId}`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send(buildUpdateDto());

      assert.strictEqual(response.status, 403);
    });

    it("gets a 409 when the site has an active reconversion project", async () => {
      const authenticatedUser = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(authenticatedUser);
      const { siteId } = await seedSite({ createdBy: authenticatedUser.id });

      await sqlConnection("reconversion_projects").insert({
        id: uuid(),
        name: "Active project",
        related_site_id: siteId,
        created_by: authenticatedUser.id,
        creation_mode: "custom",
        status: "active",
        created_at: new Date(),
      });

      const response = await supertest(app.getHttpServer())
        .put(`/api/sites/${siteId}`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send(buildUpdateDto());

      assert.strictEqual(response.status, 409);
    });

    it("succeeds when the site's only reconversion project is archived", async () => {
      const authenticatedUser = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(authenticatedUser);
      const { siteId } = await seedSite({ createdBy: authenticatedUser.id });

      await sqlConnection("reconversion_projects").insert({
        id: uuid(),
        name: "Archived project",
        related_site_id: siteId,
        created_by: authenticatedUser.id,
        creation_mode: "custom",
        status: "archived",
        created_at: new Date(),
      });

      const response = await supertest(app.getHttpServer())
        .put(`/api/sites/${siteId}`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send(buildUpdateDto());

      assert.strictEqual(response.status, 200);
    });

    it("updates a site the authenticated user created and persists the change", async () => {
      const authenticatedUser = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(authenticatedUser);
      const { siteId } = await seedSite({ createdBy: authenticatedUser.id });

      const response = await supertest(app.getHttpServer())
        .put(`/api/sites/${siteId}`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send(buildUpdateDto({ name: "Renamed friche" }));

      assert.strictEqual(response.status, 200);

      const getResponse = await supertest(app.getHttpServer())
        .get(`/api/sites/${siteId}/features`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`);

      assert.strictEqual(getResponse.status, 200);
      assert.strictEqual((getResponse.body as { name: string }).name, "Renamed friche");
    });
  });

  describe("GET /friches/cout-inaction", () => {
    it("gets a 400 error when code_insee is missing", async () => {
      const response = await supertest(app.getHttpServer())
        .get(`/api/friches/cout-inaction`)
        .query({ superficie_m2: 5000 })
        .send();
      assert.strictEqual(response.status, 400);
    });

    it("gets a 400 error when code_insee has wrong format", async () => {
      const response = await supertest(app.getHttpServer())
        .get(`/api/friches/cout-inaction`)
        .query({ code_insee: "750", superficie_m2: 5000 })
        .send();
      assert.strictEqual(response.status, 400);
    });

    it("gets a 400 error when superficie_m2 is missing", async () => {
      const response = await supertest(app.getHttpServer())
        .get(`/api/friches/cout-inaction`)
        .query({ code_insee: "31070" })
        .send();
      assert.strictEqual(response.status, 400);
    });

    it("gets a 400 error when superficie_m2 is negative", async () => {
      const response = await supertest(app.getHttpServer())
        .get(`/api/friches/cout-inaction`)
        .query({ code_insee: "31070", superficie_m2: -100 })
        .send();
      assert.strictEqual(response.status, 400);
    });

    it("gets a 200 response with city data when city code exists in database (rural city — no security cost)", async () => {
      const response = await supertest(app.getHttpServer())
        .get(`/api/friches/cout-inaction`)
        .query({ code_insee: "31070", superficie_m2: 5000 })
        .send();

      assert.strictEqual(response.status, 200);
      assert.deepStrictEqual(response.body, {
        commune_data: {
          nom: "Blajan",
          population: 426,
          superficie_m2: 12773900.000000002,
        },
        description:
          "Bénéfriches a calculé le coût de l'inaction à partir de données moyennes, de la superficie et des données communales de votre friche",
        cout_annuel_debarras_depot_illegal: 100,
      });
    });

    it("gets a 200 response with france fallback data when city code does not exist", async () => {
      // Code INSEE inexistant → fallback données moyennes France
      const response = await supertest(app.getHttpServer())
        .get(`/api/friches/cout-inaction`)
        .query({ code_insee: "00000", superficie_m2: 5000 })
        .send();

      assert.strictEqual(response.status, 200);
      assertShapeEquals(
        response.body as Record<string, unknown>,
        {
          description:
            "Bénéfriches a calculé le coût de l'inaction à partir de données moyennes françaises et de la superficie de votre friche",
        },
        {
          cout_annuel_securisation: isNumber,
          cout_annuel_debarras_depot_illegal: isNumber,
        },
      );
    });

    it("gets a 200 response with correct illegal dumping cost for known rural city and surface", async () => {
      const response = await supertest(app.getHttpServer())
        .get(`/api/friches/cout-inaction`)
        .query({ code_insee: "31070", superficie_m2: 1000 })
        .send();

      assert.strictEqual(response.status, 200);
      assert.strictEqual(response.body.cout_annuel_securisation, undefined);
      assert.ok((response.body.cout_annuel_debarras_depot_illegal as number) > 0);
    });
  });

  describe("GET /sites/:id/impacts", () => {
    it("gets a 401 when not authenticated", async () => {
      const response = await supertest(app.getHttpServer())
        .get(`/api/sites/${uuid()}/impacts`)
        .send();

      assert.strictEqual(response.status, 401);
    });

    it("gets a 200 with sites impacts", async () => {
      const userId = "71eeda1d-9688-455a-981a-1aca18fe00b0";
      const siteInDb = {
        id: uuid(),
        created_by: userId,
        nature: "FRICHE",
        name: "Site A",
        description: "Description of site",
        surface_area: 14000,
        owner_name: "Owner name",
        owner_structure_type: "company",
        tenant_name: "Tenant name",
        tenant_structure_type: "company",
        created_at: new Date("2024-02-10"),
        creation_mode: "express",
      };

      const address = {
        id: uuid(),
        ban_id: "40192",
        value: "Mont-de-Marsan",
        city: "Mont-de-Marsan",
        city_code: "40192",
        post_code: "40000",
        lat: 43.891274,
        long: -0.50031,
        site_id: siteInDb.id,
      };

      await sqlConnection("sites").insert(siteInDb);
      await sqlConnection("addresses").insert(address);

      const user = new UserBuilder().withId(userId).asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);
      const response = await supertest(app.getHttpServer())
        .get(`/api/sites/${siteInDb.id}/impacts`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send();

      assert.strictEqual(response.status, 200);
      assert.ok(response.body !== undefined);
      const result = response.body as GetSiteImpactsDto;
      assert.ok(result.economicImpacts !== undefined);
      assert.ok(result.projectionYears !== undefined);
      assert.ok(result.stakeholders !== undefined);
    });
  });

  // "Supprimer le site" archives the row (status = "archived") instead of deleting it. Every read
  // must then treat the site as gone, even when its id is typed in the URL.
  describe("reading a deleted (archived) site", () => {
    const readEndpoints = [
      { name: "GET /sites/:siteId", path: "" },
      { name: "GET /sites/:siteId/features", path: "/features" },
      { name: "GET /sites/:siteId/impacts", path: "/impacts" },
      { name: "GET /sites/:siteId/real-estate-valuation", path: "/real-estate-valuation" },
    ];

    for (const { name, path } of readEndpoints) {
      it(`${name} gets a 200 when the site is active`, async () => {
        const user = new UserBuilder().asLocalAuthority().build();
        const { accessToken } = await authenticateUser(app)(user);
        const site = buildFriche({ id: uuid() });
        await sqlSiteRepository.save({
          ...site,
          createdAt: new Date("2024-02-10"),
          createdBy: user.id,
          creationMode: "custom",
          status: "active",
        });

        const response = await supertest(app.getHttpServer())
          .get(`/api/sites/${site.id}${path}`)
          .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
          .send();

        assert.strictEqual(response.status, 200);
      });

      it(`${name} gets a 404 when the site is archived`, async () => {
        const user = new UserBuilder().asLocalAuthority().build();
        const { accessToken } = await authenticateUser(app)(user);
        const site = buildFriche({ id: uuid() });
        await sqlSiteRepository.save({
          ...site,
          createdAt: new Date("2024-02-10"),
          createdBy: user.id,
          creationMode: "custom",
          status: "active",
        });
        await sqlConnection("sites").where({ id: site.id }).update({ status: "archived" });

        const response = await supertest(app.getHttpServer())
          .get(`/api/sites/${site.id}${path}`)
          .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
          .send();

        assert.strictEqual(response.status, 404);
      });
    }
  });

  describe("routes taking a site id in their path", () => {
    const validUpdateBody: UpdateCustomSiteDto = {
      nature: "FRICHE",
      name: "Friche",
      address: {
        city: "Lyon",
        cityCode: "69123",
        postCode: "69001",
        banId: "69123_abc",
        lat: 45.764,
        long: 4.8357,
        value: "1 rue de la République, 69001 Lyon",
      },
      soilsDistribution: { BUILDINGS: 2000 },
      yearlyExpenses: [],
      yearlyIncomes: [],
    };
    const malformedSiteIdRequests = [
      { method: "get", path: "/api/sites/not-a-uuid/features", body: undefined },
      { method: "get", path: "/api/sites/not-a-uuid", body: undefined },
      { method: "get", path: "/api/sites/not-a-uuid/real-estate-valuation", body: undefined },
      { method: "get", path: "/api/sites/not-a-uuid/impacts", body: undefined },
      { method: "post", path: "/api/sites/not-a-uuid/archive", body: undefined },
      { method: "put", path: "/api/sites/not-a-uuid", body: validUpdateBody },
    ] as const;

    for (const { method, path, body } of malformedSiteIdRequests) {
      it(`gets a 400 for ${method.toUpperCase()} ${path} with a malformed site id`, async () => {
        const user = new UserBuilder().asLocalAuthority().build();
        const { accessToken } = await authenticateUser(app)(user);

        const request = supertest(app.getHttpServer());
        const response = await request[method](path)
          .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
          .send(body);

        assert.strictEqual(response.status, 400);
        const { errors } = response.body as { errors: { code: string; path: string[] }[] };
        assert.deepStrictEqual(
          errors.map(({ code, path: issuePath }) => ({ code, path: issuePath })),
          [{ code: "invalid_format", path: [] }],
        );
      });
    }
  });
});
