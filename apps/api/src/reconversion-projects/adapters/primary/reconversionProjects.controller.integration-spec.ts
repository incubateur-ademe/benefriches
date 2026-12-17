/* oxlint-disable typescript/no-non-null-assertion */
import { HttpService } from "@nestjs/axios";
import { NestExpressApplication } from "@nestjs/platform-express";
import type { Knex } from "knex";
import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it, mock } from "node:test";
import { of } from "rxjs";
import {
  reconversionProjectTemplateSchema,
  httpSaveReconversionProjectPropsSchema,
  domainSaveReconversionProjectPropsSchema,
  GetReconversionProjectImpactsResultDto,
  CreateReconversionProjectRequestDto,
} from "shared";
import supertest from "supertest";
import { assertShapeEquals, isDate } from "test/assertShapeEquals";
import { authenticateUser, createTestApp } from "test/testApp";
import { v4 as uuid } from "uuid";
import { ZodError } from "zod";

import { ACCESS_TOKEN_COOKIE_KEY } from "src/auth/adapters/access-token/accessTokenCookie";
import { mapUserToSqlRow } from "src/auth/adapters/user-repository/SqlUserRepository";
import {
  ReconversionProjectFeaturesView,
  ReconversionProjectUpdatePropsDto,
  ReconversionProjectSaveDto,
} from "src/reconversion-projects/core/model/reconversionProject";
import {
  buildExhaustiveReconversionProjectProps,
  buildMinimalReconversionProjectProps,
  buildReconversionProject,
  buildUrbanProjectReconversionProjectProps,
  UrbanProjectBuilder,
} from "src/reconversion-projects/core/model/reconversionProject.mock";
import { SqlConnection } from "src/shared-kernel/adapters/sql-knex/sqlConnection.module";
import {
  SqlDevelopmentPlan,
  SqlReconversionProject,
} from "src/shared-kernel/adapters/sql-knex/tableTypes";
import { UserBuilder } from "src/users/core/model/user.mock";

import { SqlReconversionProjectRepository } from "../secondary/repositories/reconversion-project/SqlReconversionProjectRepository";

type BadRequestResponseBody = {
  errors: { path: string[] }[];
};

describe("ReconversionProjects controller", () => {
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

  describe("POST /reconversion-projects", () => {
    describe("error cases", () => {
      it("responds with a 401 when no authentication provided", async () => {
        const response = await supertest(app.getHttpServer())
          .post("/api/reconversion-projects")
          .send(buildMinimalReconversionProjectProps());

        assert.strictEqual(response.status, 401);
      });

      for (const mandatoryField of [
        "id",
        "name",
        "relatedSiteId",
        "developmentPlan",
        "soilsDistribution",
        "yearlyProjectedCosts",
        "yearlyProjectedRevenues",
        "projectPhase",
      ] satisfies (keyof CreateReconversionProjectRequestDto)[]) {
        it(`can't create a reconversion project without mandatory field ${mandatoryField}`, async () => {
          const { createdBy: _, ...requestBody } = buildMinimalReconversionProjectProps();
          const user = new UserBuilder().asLocalAuthority().build();
          const { accessToken } = await authenticateUser(app)(user);
          // oxlint-disable-next-line typescript/no-dynamic-delete
          delete requestBody[mandatoryField];

          const response = await supertest(app.getHttpServer())
            .post("/api/reconversion-projects")
            .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
            .send(requestBody);

          assert.strictEqual(response.status, 400);
          assert.ok("errors" in (response.body as BadRequestResponseBody));

          const responseErrors = (response.body as BadRequestResponseBody).errors;
          assert.strictEqual(responseErrors.length, 1);
          assert.ok(responseErrors[0]?.path.includes(mandatoryField));
        });
      }

      it("responds with a 404 when the related site does not exist", async () => {
        const { createdBy: _, ...requestBody } = buildMinimalReconversionProjectProps();
        const user = new UserBuilder().asLocalAuthority().build();
        const { accessToken } = await authenticateUser(app)(user);

        const response = await supertest(app.getHttpServer())
          .post("/api/reconversion-projects")
          .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
          .send(requestBody);

        assert.strictEqual(response.status, 404);
        assert.deepStrictEqual(response.body, {
          error: "SITE_NOT_FOUND",
          message: `Site with ID ${requestBody.relatedSiteId} not found`,
        });
        assert.deepStrictEqual(await sqlConnection("reconversion_projects").select("id"), []);
      });

      it("responds with a 409 when a reconversion project with the same id already exists", async () => {
        const { createdBy: _, ...requestBody } = buildMinimalReconversionProjectProps();
        const user = new UserBuilder().asLocalAuthority().build();
        const { accessToken } = await authenticateUser(app)(user);
        await sqlConnection("sites").insert({
          id: requestBody.relatedSiteId,
          created_by: user.id,
          name: "Site name",
          surface_area: 14000,
          owner_structure_type: "company",
          created_at: new Date(),
        });
        await supertest(app.getHttpServer())
          .post("/api/reconversion-projects")
          .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
          .send(requestBody)
          .expect(201);

        const response = await supertest(app.getHttpServer())
          .post("/api/reconversion-projects")
          .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
          .send({ ...requestBody, name: "Resubmitted name" });

        assert.strictEqual(response.status, 409);
        assert.deepStrictEqual(response.body, {
          error: "RECONVERSION_PROJECT_ALREADY_EXISTS",
          message: "A reconversion project with this ID already exists",
        });
        assert.deepStrictEqual(await sqlConnection("reconversion_projects").select("id", "name"), [
          { id: requestBody.id, name: requestBody.name },
        ]);
      });

      it("creates the project once and responds with a 409, not a 500, when the same project is submitted twice concurrently", async () => {
        const { createdBy: _, ...requestBody } = buildMinimalReconversionProjectProps();
        const user = new UserBuilder().asLocalAuthority().build();
        const { accessToken } = await authenticateUser(app)(user);
        await sqlConnection("sites").insert({
          id: requestBody.relatedSiteId,
          created_by: user.id,
          name: "Site name",
          surface_area: 14000,
          owner_structure_type: "company",
          created_at: new Date(),
        });
        const submit = () =>
          supertest(app.getHttpServer())
            .post("/api/reconversion-projects")
            .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
            .send(requestBody)
            .then((response) => response.status);

        // A double click on the summary "Valider" button sends both requests at once.
        const statuses = await Promise.all([submit(), submit()]);

        assert.deepStrictEqual(
          statuses.toSorted((a, b) => a - b),
          [201, 409],
        );
        assert.deepStrictEqual(await sqlConnection("reconversion_projects").select("id"), [
          { id: requestBody.id },
        ]);
      });
    });

    for (const { case: testCase, projectProps } of [
      { case: "with minimal data", projectProps: buildMinimalReconversionProjectProps() },
      { case: "with exhaustive data", projectProps: buildExhaustiveReconversionProjectProps() },
      {
        case: "with urban project data",
        projectProps: buildUrbanProjectReconversionProjectProps(),
      },
    ]) {
      it(`get a 201 response and reconversion project is created ${testCase}`, async () => {
        const { createdBy: _, ...requestBody } = projectProps;
        const user = new UserBuilder().asLocalAuthority().build();
        const { accessToken } = await authenticateUser(app)(user);

        await sqlConnection("sites").insert({
          id: requestBody.relatedSiteId,
          created_by: user.id,
          name: "Site name",
          surface_area: 14000,
          owner_structure_type: "company",
          created_at: new Date(),
        });
        const response = await supertest(app.getHttpServer())
          .post("/api/reconversion-projects")
          .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
          .send(requestBody);

        assert.strictEqual(response.status, 201);

        const reconversionProjectsInDb = await sqlConnection("reconversion_projects").select(
          "id",
          "name",
          "created_by",
          "project_phase",
          "creation_mode",
        );
        assert.strictEqual(reconversionProjectsInDb.length, 1);
        assert.deepStrictEqual(reconversionProjectsInDb[0], {
          id: requestBody.id,
          name: requestBody.name,
          created_by: user.id,
          project_phase: requestBody.projectPhase,
          creation_mode: "custom",
        });
      });
    }

    it("creates the project as the authenticated user, ignoring a createdBy sent in the body", async () => {
      const authenticatedUser = new UserBuilder().asLocalAuthority().build();
      const otherUser = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(authenticatedUser);
      const projectProps = buildMinimalReconversionProjectProps();
      await sqlConnection("sites").insert({
        id: projectProps.relatedSiteId,
        created_by: authenticatedUser.id,
        name: "Site name",
        surface_area: 14000,
        owner_structure_type: "company",
        created_at: new Date(),
      });

      const response = await supertest(app.getHttpServer())
        .post("/api/reconversion-projects")
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send({ ...projectProps, createdBy: otherUser.id });

      assert.strictEqual(response.status, 201);
      assert.deepStrictEqual(
        await sqlConnection("reconversion_projects").select("id", "created_by"),
        [{ id: projectProps.id, created_by: authenticatedUser.id }],
      );
    });
  });

  describe("GET /create-from-template", () => {
    const siteId = "f590f643-cd9a-4187-8973-f90e9f1998c8";

    beforeEach(async () => {
      await sqlConnection("sites").insert({
        id: siteId,
        name: "Site name",
        nature: "FRICHE",
        surface_area: 14000,
        owner_structure_type: "company",
        created_at: new Date(),
      });
      await sqlConnection("addresses").insert({
        id: "e869d8db-3d63-4fd5-93ab-7728c1c19a1e",
        ban_id: "e869d8db-3d63-4fd5-93ab-7728c1c19a1e",
        value: "Grenoble",
        city: "Grenoble",
        city_code: "38100",
        post_code: "38000",
        site_id: siteId,
      });

      await sqlConnection("site_soils_distributions").insert({
        soil_type: "BUILDINGS",
        surface_area: 14000,
        site_id: siteId,
        id: uuid(),
      });
    });

    it("responds with a 401 when no access token is provided", async () => {
      const response = await supertest(app.getHttpServer())
        .get(
          `/api/reconversion-projects/create-from-template?template=PUBLIC_FACILITIES&siteId=${siteId}`,
        )
        .send();

      assert.strictEqual(response.status, 401);
    });

    it("can't generate a reconversion project without template", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);

      const response = await supertest(app.getHttpServer())
        .get(`/api/reconversion-projects/create-from-template?siteId=${siteId}`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send();

      assert.strictEqual(response.status, 400);
      assert.ok("errors" in (response.body as BadRequestResponseBody));

      const responseErrors = (response.body as BadRequestResponseBody).errors;
      assert.strictEqual(responseErrors.length, 1);
      assert.ok(responseErrors[0]?.path.includes("template"));
    });

    for (const template of reconversionProjectTemplateSchema.options) {
      it(`get a 201 response and reconversion project is returned with template ${template}`, async () => {
        const user = new UserBuilder().asLocalAuthority().build();
        const { accessToken } = await authenticateUser(app)(user);

        const response = await supertest(app.getHttpServer())
          .get(
            `/api/reconversion-projects/create-from-template?template=${template}&siteId=${siteId}`,
          )
          .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
          .send();
        assert.strictEqual(response.status, 200);
        const result = response.body as ReconversionProjectFeaturesView;
        assert.strictEqual(result.isExpress, true);
        assert.ok(result.name !== undefined);
      });
    }

    it("builds a photovoltaic preview with the authenticated user's structure, ignoring a createdBy sent in the query", async () => {
      const authenticatedUser = new UserBuilder()
        .withStructure({
          structureName: "Énergies Grenobloises",
          structureType: "company",
          structureActivity: "energy_producer",
        })
        .build();
      const otherUser = new UserBuilder()
        .withStructure({
          structureName: "Autre structure",
          structureType: "company",
          structureActivity: "other",
        })
        .build();
      await sqlConnection("users").insert([
        mapUserToSqlRow(authenticatedUser),
        mapUserToSqlRow(otherUser),
      ]);
      const { accessToken } = await authenticateUser(app)(authenticatedUser);

      const response = await supertest(app.getHttpServer())
        .get(
          `/api/reconversion-projects/create-from-template?template=PHOTOVOLTAIC_POWER_PLANT&siteId=${siteId}&createdBy=${otherUser.id}`,
        )
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send();

      assert.strictEqual(response.status, 200);
      const result = response.body as ReconversionProjectFeaturesView;
      assert.deepStrictEqual(
        {
          developerName: result.developmentPlan.developerName,
          futureOperator: result.futureOperator,
        },
        { developerName: "Énergies Grenobloises", futureOperator: "Énergies Grenobloises" },
      );
    });
  });

  describe("POST /create-from-template", () => {
    const siteId = "f590f643-cd9a-4187-8973-f90e9f1998c8";

    beforeEach(async () => {
      await sqlConnection("sites").insert({
        id: siteId,
        name: "Site name",
        nature: "FRICHE",
        surface_area: 14000,
        owner_structure_type: "company",
        created_at: new Date(),
      });
      await sqlConnection("addresses").insert({
        id: "e869d8db-3d63-4fd5-93ab-7728c1c19a1e",
        ban_id: "e869d8db-3d63-4fd5-93ab-7728c1c19a1e",
        value: "Grenoble",
        city: "Grenoble",
        city_code: "38100",
        post_code: "38000",
        site_id: siteId,
      });

      await sqlConnection("site_soils_distributions").insert({
        soil_type: "BUILDINGS",
        surface_area: 14000,
        site_id: siteId,
        id: uuid(),
      });
    });

    it("responds with a 401 when no access token is provided", async () => {
      const response = await supertest(app.getHttpServer())
        .post("/api/reconversion-projects/create-from-template")
        .send({
          reconversionProjectId: "64789135-afad-46ea-97a2-f14ba460d485",
          siteId: siteId,
          template: "PUBLIC_FACILITIES",
        });

      assert.strictEqual(response.status, 401);
    });

    it("can't create a reconversion project without template", async () => {
      const requestBody = {
        reconversionProjectId: "64789135-afad-46ea-97a2-f14ba460d485",
        siteId: siteId,
      };
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);

      const response = await supertest(app.getHttpServer())
        .post("/api/reconversion-projects/create-from-template")
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send(requestBody);

      assert.strictEqual(response.status, 400);
      assert.ok("errors" in (response.body as BadRequestResponseBody));

      const responseErrors = (response.body as BadRequestResponseBody).errors;
      assert.strictEqual(responseErrors.length, 1);
      assert.ok(responseErrors[0]?.path.includes("template"));
    });

    for (const template of reconversionProjectTemplateSchema.options) {
      it(`get a 201 response and reconversion project is created with template ${template}`, async () => {
        const requestBody = {
          reconversionProjectId: "64789135-afad-46ea-97a2-f14ba460d485",
          siteId: siteId,
          template,
        };
        const user = new UserBuilder().asLocalAuthority().build();
        const { accessToken } = await authenticateUser(app)(user);

        const response = await supertest(app.getHttpServer())
          .post("/api/reconversion-projects/create-from-template")
          .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
          .send(requestBody);
        assert.strictEqual(response.status, 201);

        const reconversionProjectsInDb = await sqlConnection("reconversion_projects").select(
          "id",
          "created_by",
          "related_site_id",
          "creation_mode",
        );
        assert.strictEqual(reconversionProjectsInDb.length, 1);
        assert.deepStrictEqual(reconversionProjectsInDb[0], {
          id: requestBody.reconversionProjectId,
          created_by: user.id,
          related_site_id: requestBody.siteId,
          creation_mode: "express",
        });
      });
    }

    it("creates the project as the authenticated user, ignoring a createdBy sent in the body", async () => {
      const authenticatedUser = new UserBuilder().asLocalAuthority().build();
      const otherUser = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(authenticatedUser);

      const response = await supertest(app.getHttpServer())
        .post("/api/reconversion-projects/create-from-template")
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send({
          reconversionProjectId: "64789135-afad-46ea-97a2-f14ba460d485",
          createdBy: otherUser.id,
          siteId: siteId,
          template: "PUBLIC_FACILITIES",
        });

      assert.strictEqual(response.status, 201);
      assert.deepStrictEqual(
        await sqlConnection("reconversion_projects").select("id", "created_by"),
        [{ id: "64789135-afad-46ea-97a2-f14ba460d485", created_by: authenticatedUser.id }],
      );
    });
  });

  describe("GET /reconversion-projects/list-by-site", () => {
    it("gets a 401 response when no access token is provided", async () => {
      const response = await supertest(app.getHttpServer())
        .get("/api/reconversion-projects/list-by-site?userId=" + uuid())
        .send();

      assert.strictEqual(response.status, 401);
    });

    it("gets a 400 response when no userId provided", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);

      const response = await supertest(app.getHttpServer())
        .get("/api/reconversion-projects/list-by-site")
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send();

      assert.strictEqual(response.status, 400);
      // oxlint-disable-next-line typescript/no-unsafe-member-access
      const validationErrors = response.body.errors as ZodError[];
      assert.strictEqual(validationErrors.length, 1);
      assert.ok(validationErrors[0] !== undefined);
      // toMatchObject: check only the expected fields
      const firstError = validationErrors[0] as unknown as Record<string, unknown>;
      assert.ok("path" in firstError);
      assert.deepStrictEqual(firstError.path, ["userId"]);
      assert.strictEqual(firstError.message, "Invalid input: expected string, received undefined");
    });

    it("gets a 200 with list of reconversion projects grouped by site for given user", async () => {
      const userId = "71eeda1d-9688-455a-981a-1aca18fe00b0";
      const siteInDb1 = {
        id: uuid(),
        created_by: userId,
        nature: "AGRICULTURAL_OPERATION",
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
      const siteInDb2 = {
        id: uuid(),
        created_by: userId,
        name: "Site B",
        description: "Description of site",
        surface_area: 190000,
        owner_name: "Owner name",
        owner_structure_type: "company",
        tenant_name: "Tenant name",
        tenant_structure_type: "company",
        created_at: new Date("2024-02-01"),
        nature: "NATURAL_AREA",
      };
      const projectInDb1 = {
        id: uuid(),
        created_by: userId,
        name: "Centrale pv",
        related_site_id: siteInDb1.id,
        created_at: new Date(),
        creation_mode: "custom",
      };
      const projectInDb2 = {
        id: uuid(),
        created_by: userId,
        name: "Centrale pv",
        related_site_id: siteInDb1.id,
        created_at: new Date(),
        creation_mode: "express",
      };
      const siteOfAnotherUser = {
        id: uuid(),
        created_by: uuid(),
        name: "Site C",
        description: "Description of site",
        surface_area: 20000,
        owner_name: "Owner name",
        owner_structure_type: "company",
        tenant_name: "Tenant name",
        tenant_structure_type: "company",
        created_at: new Date("2024-02-15"),
      };

      await sqlConnection("sites").insert([siteInDb1, siteInDb2, siteOfAnotherUser]);
      await sqlConnection("reconversion_projects").insert([projectInDb1, projectInDb2]);
      await sqlConnection("reconversion_project_development_plans").insert([
        {
          id: uuid(),
          reconversion_project_id: projectInDb1.id,
          type: "PHOTOVOLTAIC_POWER_PLANT",
          features: {},
        },
        {
          id: uuid(),
          reconversion_project_id: projectInDb2.id,
          type: "URBAN_PROJECT",
          features: {},
        },
      ]);
      const user = new UserBuilder().withId(userId).asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);

      const response = await supertest(app.getHttpServer())
        .get("/api/reconversion-projects/list-by-site?userId=" + userId)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send();

      assert.strictEqual(response.status, 200);
      assert.deepStrictEqual(response.body, [
        {
          siteName: siteInDb1.name,
          siteId: siteInDb1.id,
          siteNature: siteInDb1.nature,
          isExpressSite: true,
          reconversionProjects: [
            {
              id: projectInDb1.id,
              name: projectInDb1.name,
              type: "PHOTOVOLTAIC_POWER_PLANT",
              isExpressProject: false,
            },
            {
              id: projectInDb2.id,
              name: projectInDb2.name,
              type: "URBAN_PROJECT",
              isExpressProject: true,
            },
          ],
        },
        {
          siteName: siteInDb2.name,
          siteId: siteInDb2.id,
          siteNature: siteInDb2.nature,
          isExpressSite: false,
          reconversionProjects: [],
        },
      ]);
    });
  });

  describe("GET /reconversion-projects/:reconversionProjectId/features", () => {
    it("responds with a 401 when no access token is provided", async () => {
      const response = await supertest(app.getHttpServer())
        .get(`/api/reconversion-projects/${uuid()}/features`)
        .send();

      assert.strictEqual(response.status, 401);
    });

    it("responds with a 404 when reconversion project does not exist", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);

      const response = await supertest(app.getHttpServer())
        .get(`/api/reconversion-projects/${uuid()}/features`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send();

      assert.strictEqual(response.status, 404);
    });

    it("returns urban project features with mixed buildings reuse and new construction", async () => {
      const authenticatedUser = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(authenticatedUser);
      const siteId = uuid();
      const reconversionProjectId = uuid();

      await sqlConnection("sites").insert({
        id: siteId,
        created_by: authenticatedUser.id,
        name: "Site name",
        surface_area: 14000,
        owner_structure_type: "company",
        created_at: new Date(),
      });

      const urbanProject = new UrbanProjectBuilder()
        .withId(reconversionProjectId)
        .withCreatedBy(authenticatedUser.id)
        .withRelatedSiteId(siteId)
        .withBuildingsReuse({
          buildingsFootprintToReuse: 1000,
          existingBuildingsUsesFloorSurfaceArea: {
            RESIDENTIAL: 4000,
            OFFICES: 2000,
          },
          newBuildingsUsesFloorSurfaceArea: {
            RESIDENTIAL: 2000,
            OFFICES: 0,
          },
          developerWillBeBuildingsConstructor: true,
          buildingsConstructionAndRehabilitationExpenses: [
            { purpose: "technical_studies_and_fees", amount: 1 },
            { purpose: "buildings_construction_works", amount: 2 },
            { purpose: "buildings_rehabilitation_works", amount: 3 },
            { purpose: "other_construction_expenses", amount: 4 },
          ],
        })
        .build();
      await app.get(SqlReconversionProjectRepository).save(urbanProject);

      const response = await supertest(app.getHttpServer())
        .get(`/api/reconversion-projects/${reconversionProjectId}/features`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send();

      assert.strictEqual(response.status, 200);
      assert.deepStrictEqual(response.body, {
        id: reconversionProjectId,
        name: "Centrale photovoltaique",
        description: "Description of reconversion project",
        isExpress: false,
        decontaminatedSoilSurface: 3000,
        firstYearOfOperation: 2029,
        developmentPlan: {
          type: "URBAN_PROJECT",
          developerName: "developer company name",
          installationCosts: [
            { amount: 130000, purpose: "development_works" },
            { amount: 59999, purpose: "technical_studies" },
          ],
          installationSchedule: {
            startDate: "2028-07-01T00:00:00.000Z",
            endDate: "2029-03-01T00:00:00.000Z",
          },
          buildingsFloorAreaDistribution: {
            RESIDENTIAL: 250,
            LOCAL_STORE: 250,
            ARTISANAL_OR_INDUSTRIAL_OR_SHIPPING_PREMISES: 250,
            MULTI_STORY_PARKING: 250,
          },
          buildingsFootprintToReuse: 1000,
          existingBuildingsUsesFloorSurfaceArea: {
            RESIDENTIAL: 4000,
            OFFICES: 2000,
          },
          newBuildingsUsesFloorSurfaceArea: {
            RESIDENTIAL: 2000,
            OFFICES: 0,
          },
          developerWillBeBuildingsConstructor: true,
          buildingsConstructionAndRehabilitationExpenses: [
            { purpose: "technical_studies_and_fees", amount: 1 },
            { purpose: "buildings_construction_works", amount: 2 },
            { purpose: "buildings_rehabilitation_works", amount: 3 },
            { purpose: "other_construction_expenses", amount: 4 },
          ],
        },
        soilsDistribution: [
          {
            soilType: "ARTIFICIAL_GRASS_OR_BUSHES_FILLED",
            surfaceArea: 1000,
            spaceCategory: "PUBLIC_SPACE",
          },
          {
            soilType: "ARTIFICIAL_TREE_FILLED",
            surfaceArea: 5000,
            spaceCategory: "PUBLIC_GREEN_SPACE",
          },
          {
            soilType: "BUILDINGS",
            surfaceArea: 1500,
            spaceCategory: "LIVING_AND_ACTIVITY_SPACE",
          },
        ],
        yearlyProjectedExpenses: [{ purpose: "rent", amount: 12000 }],
        yearlyProjectedRevenues: [{ source: "operations", amount: 13000 }],
        reinstatementContractOwner: "Reinstatement company",
        reinstatementSchedule: {
          startDate: "2025-02-01T00:00:00.000Z",
          endDate: "2028-06-30T00:00:00.000Z",
        },
        financialAssistanceRevenues: [
          { amount: 14000, source: "public_subsidies" },
          { amount: 999.99, source: "other" },
        ],
        reinstatementCosts: [
          { amount: 120000, purpose: "waste_collection" },
          { amount: 33333, purpose: "deimpermeabilization" },
          { amount: 44444, purpose: "sustainable_soils_reinstatement" },
          { amount: 1, purpose: "other_reinstatement" },
        ],
        sitePurchaseTotalAmount: 162000,
        siteResaleSellingPrice: 2000000,
        buildingsResaleSellingPrice: 149000,
      });
    });

    it("returns urban project features with full buildings reuse and no new construction", async () => {
      const authenticatedUser = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(authenticatedUser);
      const siteId = uuid();
      const reconversionProjectId = uuid();

      await sqlConnection("sites").insert({
        id: siteId,
        created_by: authenticatedUser.id,
        name: "Site name",
        surface_area: 14000,
        owner_structure_type: "company",
        created_at: new Date(),
      });

      const urbanProject = new UrbanProjectBuilder()
        .withId(reconversionProjectId)
        .withCreatedBy(authenticatedUser.id)
        .withRelatedSiteId(siteId)
        .withBuildingsReuse({
          buildingsFootprintToReuse: 1500,
          existingBuildingsUsesFloorSurfaceArea: { RESIDENTIAL: 3000, OFFICES: 1000 },
          developerWillBeBuildingsConstructor: false,
          buildingsConstructionAndRehabilitationExpenses: [
            { purpose: "buildings_rehabilitation_works", amount: 50000 },
          ],
        })
        .build();
      await app.get(SqlReconversionProjectRepository).save(urbanProject);

      const response = await supertest(app.getHttpServer())
        .get(`/api/reconversion-projects/${reconversionProjectId}/features`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send();

      assert.strictEqual(response.status, 200);
      const body = response.body as ReconversionProjectFeaturesView;
      // toMatchObject → assert only the expected partial fields
      assert.ok(body.developmentPlan !== undefined);
      assert.strictEqual(body.developmentPlan.type, "URBAN_PROJECT");
      assert.strictEqual(body.developmentPlan.developerName, "developer company name");
      assert.deepStrictEqual(body.developmentPlan.installationCosts, [
        { amount: 130000, purpose: "development_works" },
        { amount: 59999, purpose: "technical_studies" },
      ]);
      assert.deepStrictEqual(body.developmentPlan.installationSchedule, {
        startDate: "2028-07-01T00:00:00.000Z",
        endDate: "2029-03-01T00:00:00.000Z",
      });
      assert.strictEqual(body.developmentPlan.buildingsFootprintToReuse, 1500);
      assert.deepStrictEqual(body.developmentPlan.existingBuildingsUsesFloorSurfaceArea, {
        RESIDENTIAL: 3000,
        OFFICES: 1000,
      });
      assert.strictEqual(body.developmentPlan.developerWillBeBuildingsConstructor, false);
      assert.deepStrictEqual(body.developmentPlan.buildingsConstructionAndRehabilitationExpenses, [
        { purpose: "buildings_rehabilitation_works", amount: 50000 },
      ]);
    });

    it("returns urban project features with no buildings reuse data", async () => {
      const authenticatedUser = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(authenticatedUser);
      const siteId = uuid();
      const reconversionProjectId = uuid();

      await sqlConnection("sites").insert({
        id: siteId,
        created_by: authenticatedUser.id,
        name: "Site name",
        surface_area: 14000,
        owner_structure_type: "company",
        created_at: new Date(),
      });

      const urbanProject = new UrbanProjectBuilder()
        .withId(reconversionProjectId)
        .withCreatedBy(authenticatedUser.id)
        .withRelatedSiteId(siteId)
        .build();
      await app.get(SqlReconversionProjectRepository).save(urbanProject);

      const response = await supertest(app.getHttpServer())
        .get(`/api/reconversion-projects/${reconversionProjectId}/features`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send();

      assert.strictEqual(response.status, 200);
      const body = response.body as ReconversionProjectFeaturesView;
      assert.deepStrictEqual(body.developmentPlan, {
        type: "URBAN_PROJECT",
        developerName: "developer company name",
        installationCosts: [
          { amount: 130000, purpose: "development_works" },
          { amount: 59999, purpose: "technical_studies" },
        ],
        installationSchedule: {
          startDate: "2028-07-01T00:00:00.000Z",
          endDate: "2029-03-01T00:00:00.000Z",
        },
        buildingsFloorAreaDistribution: {
          RESIDENTIAL: 250,
          LOCAL_STORE: 250,
          ARTISANAL_OR_INDUSTRIAL_OR_SHIPPING_PREMISES: 250,
          MULTI_STORY_PARKING: 250,
        },
      });
    });

    it("returns photovoltaic power plant features", async () => {
      const authenticatedUser = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(authenticatedUser);
      const siteId = uuid();
      const reconversionProjectId = uuid();

      await sqlConnection("sites").insert({
        id: siteId,
        created_by: authenticatedUser.id,
        name: "Site name",
        surface_area: 14000,
        owner_structure_type: "company",
        created_at: new Date(),
      });

      const photovoltaicProject = buildReconversionProject({
        ...buildExhaustiveReconversionProjectProps(),
        id: reconversionProjectId,
        createdBy: authenticatedUser.id,
        relatedSiteId: siteId,
      });
      await app.get(SqlReconversionProjectRepository).save(photovoltaicProject);

      const response = await supertest(app.getHttpServer())
        .get(`/api/reconversion-projects/${reconversionProjectId}/features`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send();

      assert.strictEqual(response.status, 200);
      const body = response.body as ReconversionProjectFeaturesView;
      assert.deepStrictEqual(body.developmentPlan, {
        type: "PHOTOVOLTAIC_POWER_PLANT",
        developerName: "developer company name",
        electricalPowerKWc: 10000,
        surfaceArea: 1200,
        expectedAnnualProduction: 12000,
        contractDuration: 25,
        installationCosts: [
          { amount: 130000, purpose: "installation_works" },
          { amount: 59999, purpose: "technical_studies" },
        ],
        installationSchedule: {
          startDate: "2028-07-01T00:00:00.000Z",
          endDate: "2029-03-01T00:00:00.000Z",
        },
      });
    });
  });

  describe("GET /reconversion-projects/:reconversionProjectId/urban-sprawl-comparison", () => {
    for (const evaluationPeriodInYears of ["0", "51", "1.5", "1000000000"]) {
      it(`gets a 400 response when evaluationPeriodInYears is ${evaluationPeriodInYears}`, async () => {
        const response = await supertest(app.getHttpServer())
          .get(`/api/reconversion-projects/${uuid()}/urban-sprawl-comparison`)
          .query({ comparisonSiteNature: "AGRICULTURAL_OPERATION", evaluationPeriodInYears });

        assert.strictEqual(response.status, 400);
        const errorPaths = (response.body as BadRequestResponseBody).errors.map(({ path }) => path);
        assert.deepStrictEqual(errorPaths, [["evaluationPeriodInYears"]]);
      });
    }
  });

  describe("GET /reconversion-projects/:reconversionProjectId/impacts", () => {
    it("gets a 401 when not authenticated", async () => {
      const response = await supertest(app.getHttpServer())
        .get(`/api/reconversion-projects/${uuid()}/impacts`)
        .send();

      assert.strictEqual(response.status, 401);
    });

    it("gets a 200 with list of reconversion project impacts", async () => {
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
      const projectInDb = {
        id: uuid(),
        created_by: userId,
        name: "Projet urbain",
        related_site_id: siteInDb.id,
        created_at: new Date(),
        creation_mode: "custom",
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
      await sqlConnection("reconversion_projects").insert(projectInDb);
      await sqlConnection("reconversion_project_development_plans").insert({
        id: uuid(),
        reconversion_project_id: projectInDb.id,
        type: "URBAN_PROJECT",
        features: {
          buildingsFloorAreaDistribution: { RESIDENTIAL: 1000 },
        },
      });

      const user = new UserBuilder().withId(userId).asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);
      const response = await supertest(app.getHttpServer())
        .get(`/api/reconversion-projects/${projectInDb.id}/impacts`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send();

      assert.strictEqual(response.status, 200);
      assert.ok(response.body !== undefined);
      const result = response.body as GetReconversionProjectImpactsResultDto;
      assert.ok(result.developmentScore !== undefined);
      assert.ok(result.impacts !== undefined);
      assert.ok(result.contextData !== undefined);
    });

    // These tests boot their own app to set MOCK_OFGL_API. They don't close it: every app shares
    // the Knex pool singleton of SqlConnectionModule, which the outer after() hook destroys.
    describe("municipality capital expenditures", () => {
      const OFGL_URL =
        "https://data.ofgl.fr/api/explore/v2.1/catalog/datasets/ofgl-base-communes-consolidee/records";

      const insertUrbanProjectOnSite = async (db: Knex, userId: string) => {
        const siteId = uuid();
        const projectId = uuid();
        await db("sites").insert({
          id: siteId,
          created_by: userId,
          nature: "FRICHE",
          name: "Site A",
          surface_area: 14000,
          owner_structure_type: "company",
          created_at: new Date("2024-02-10"),
          creation_mode: "express",
        });
        await db("addresses").insert({
          id: uuid(),
          ban_id: "40192",
          value: "Mont-de-Marsan",
          city: "Mont-de-Marsan",
          city_code: "40192",
          post_code: "40000",
          lat: 43.891274,
          long: -0.50031,
          site_id: siteId,
        });
        await db("reconversion_projects").insert({
          id: projectId,
          created_by: userId,
          name: "Projet urbain",
          related_site_id: siteId,
          created_at: new Date("2024-03-01"),
          creation_mode: "custom",
        });
        await db("reconversion_project_development_plans").insert({
          id: uuid(),
          reconversion_project_id: projectId,
          type: "URBAN_PROJECT",
          features: { buildingsFloorAreaDistribution: { RESIDENTIAL: 1000 } },
        });
        return projectId;
      };

      it("uses the fake OFGL provider when MOCK_OFGL_API is true", async () => {
        const httpGet = mock.fn(() => {
          throw new Error("HTTP requests are not allowed in tests");
        });
        const mockedOfglApp = await createTestApp({
          configOverrides: { MOCK_OFGL_API: "true" },
          providerOverrides: [{ token: HttpService, useValue: { get: httpGet } }],
        });
        await mockedOfglApp.init();
        const userId = uuid();
        const projectId = await insertUrbanProjectOnSite(sqlConnection, userId);
        const user = new UserBuilder().withId(userId).asLocalAuthority().build();
        const { accessToken } = await authenticateUser(mockedOfglApp)(user);

        const response = await supertest(mockedOfglApp.getHttpServer())
          .get(`/api/reconversion-projects/${projectId}/impacts`)
          .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
          .send();

        assert.strictEqual(response.status, 200);
        const result = response.body as GetReconversionProjectImpactsResultDto;
        assert.deepStrictEqual(result.contextData.municipalityCapitalExpenditures, {
          amount: 8_000_000,
          referenceYear: "2025",
          accuracy: "city",
        });
        assert.strictEqual(httpGet.mock.callCount(), 0);
      });

      it("fetches them from the OFGL API when MOCK_OFGL_API is not true", async () => {
        const httpGet = mock.fn((_url: string) =>
          of({
            data: { total_count: 1, results: [{ montant: 1_234_567, annee_join: "2023" }] },
          }),
        );
        const realOfglApp = await createTestApp({
          configOverrides: { MOCK_OFGL_API: "false" },
          providerOverrides: [{ token: HttpService, useValue: { get: httpGet } }],
        });
        await realOfglApp.init();
        const userId = uuid();
        const projectId = await insertUrbanProjectOnSite(sqlConnection, userId);
        const user = new UserBuilder().withId(userId).asLocalAuthority().build();
        const { accessToken } = await authenticateUser(realOfglApp)(user);

        const response = await supertest(realOfglApp.getHttpServer())
          .get(`/api/reconversion-projects/${projectId}/impacts`)
          .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
          .send();

        assert.strictEqual(response.status, 200);
        const result = response.body as GetReconversionProjectImpactsResultDto;
        assert.deepStrictEqual(result.contextData.municipalityCapitalExpenditures, {
          amount: 1_234_567,
          referenceYear: "2023",
          accuracy: "city",
        });
        assert.deepStrictEqual(
          httpGet.mock.calls.map((call) => call.arguments[0]),
          [OFGL_URL],
        );
      });
    });
  });

  // "Supprimer le projet" / "Supprimer le site" archive the row (status = "archived") instead of
  // deleting it, and deleting a site also deletes its projects. Every read must then treat the
  // project as gone, even when its id is typed in the URL.
  describe("reading a deleted (archived) reconversion project", () => {
    const readEndpoints = [
      { name: "GET /reconversion-projects/:id", path: "" },
      { name: "GET /reconversion-projects/:id/features", path: "/features" },
      { name: "GET /reconversion-projects/:id/impacts", path: "/impacts" },
      {
        name: "GET /reconversion-projects/:id/urban-sprawl-comparison",
        path: "/urban-sprawl-comparison?comparisonSiteNature=AGRICULTURAL_OPERATION&evaluationPeriodInYears=10",
      },
    ];

    const seedPhotovoltaicProjectOnFriche = async ({
      userId,
      siteStatus,
      projectStatus,
    }: {
      userId: string;
      siteStatus: "active" | "archived";
      projectStatus: "active" | "archived";
    }) => {
      const siteId = uuid();
      const projectId = uuid();
      await sqlConnection("sites").insert({
        id: siteId,
        created_by: userId,
        nature: "FRICHE",
        name: "Site A",
        surface_area: 14000,
        owner_structure_type: "company",
        created_at: new Date("2024-02-10"),
        creation_mode: "custom",
        status: siteStatus,
      });
      await sqlConnection("addresses").insert({
        id: uuid(),
        ban_id: "40192",
        value: "Mont-de-Marsan",
        city: "Mont-de-Marsan",
        city_code: "40192",
        post_code: "40000",
        lat: 43.891274,
        long: -0.50031,
        site_id: siteId,
      });
      await app.get(SqlReconversionProjectRepository).save(
        buildReconversionProject({
          ...buildExhaustiveReconversionProjectProps(),
          id: projectId,
          createdBy: userId,
          relatedSiteId: siteId,
        }),
      );
      // save() always stores an active project: archive it the way "Supprimer le projet" does.
      await sqlConnection("reconversion_projects")
        .where({ id: projectId })
        .update({ status: projectStatus });
      return projectId;
    };

    for (const { name, path } of readEndpoints) {
      it(`${name} gets a 200 when the project and its site are active`, async () => {
        const user = new UserBuilder().asLocalAuthority().build();
        const { accessToken } = await authenticateUser(app)(user);
        const projectId = await seedPhotovoltaicProjectOnFriche({
          userId: user.id,
          siteStatus: "active",
          projectStatus: "active",
        });

        const response = await supertest(app.getHttpServer())
          .get(`/api/reconversion-projects/${projectId}${path}`)
          .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
          .send();

        assert.strictEqual(response.status, 200);
      });

      it(`${name} gets a 404 when the project is archived`, async () => {
        const user = new UserBuilder().asLocalAuthority().build();
        const { accessToken } = await authenticateUser(app)(user);
        const projectId = await seedPhotovoltaicProjectOnFriche({
          userId: user.id,
          siteStatus: "active",
          projectStatus: "archived",
        });

        const response = await supertest(app.getHttpServer())
          .get(`/api/reconversion-projects/${projectId}${path}`)
          .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
          .send();

        assert.strictEqual(response.status, 404);
      });

      it(`${name} gets a 404 when the project's site is archived`, async () => {
        const user = new UserBuilder().asLocalAuthority().build();
        const { accessToken } = await authenticateUser(app)(user);
        const projectId = await seedPhotovoltaicProjectOnFriche({
          userId: user.id,
          siteStatus: "archived",
          projectStatus: "active",
        });

        const response = await supertest(app.getHttpServer())
          .get(`/api/reconversion-projects/${projectId}${path}`)
          .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
          .send();

        assert.strictEqual(response.status, 404);
      });
    }
  });

  describe("POST /reconversion-projects/:reconversionProjectId/duplicate", () => {
    it("gets a 401 when not authenticated", async () => {
      const response = await supertest(app.getHttpServer())
        .post(`/api/reconversion-projects/${uuid()}/duplicate`)
        .send({ newProjectId: uuid() });

      assert.strictEqual(response.status, 401);
    });

    it("gets a 404 when project does not exist", async () => {
      const userId = uuid();
      const user = new UserBuilder().withId(userId).asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);

      const response = await supertest(app.getHttpServer())
        .post(`/api/reconversion-projects/${uuid()}/duplicate`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send({ newProjectId: uuid() });

      assert.strictEqual(response.status, 404);
    });

    it("gets a 400 when the project id is malformed", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);

      const response = await supertest(app.getHttpServer())
        .post(`/api/reconversion-projects/not-a-uuid/duplicate`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send({ newProjectId: uuid() });

      assert.strictEqual(response.status, 400);
      const { errors } = response.body as { errors: { code: string; path: string[] }[] };
      assert.deepStrictEqual(
        errors.map(({ code, path }) => ({ code, path })),
        [{ code: "invalid_format", path: [] }],
      );
    });

    it("gets a 403 when user is not the creator of the project", async () => {
      const siteId = uuid();

      const authenticatedUser = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(authenticatedUser);

      // Create a site
      await sqlConnection("sites").insert({
        id: siteId,
        created_by: authenticatedUser.id,
        name: "Site name",
        surface_area: 14000,
        owner_structure_type: "company",
        created_at: new Date(),
      });

      const anotherUserId = uuid();
      const urbanProject = new UrbanProjectBuilder()
        .withCreatedBy(anotherUserId)
        .withRelatedSiteId(siteId)
        .build();
      await app.get(SqlReconversionProjectRepository).save(urbanProject);

      const response = await supertest(app.getHttpServer())
        .post(`/api/reconversion-projects/${urbanProject.id}/duplicate`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send({ newProjectId: uuid() });

      assert.strictEqual(response.status, 403);
    });

    it("successfully duplicates a urban project", async () => {
      const siteId = uuid();
      const newProjectId = uuid();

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

      const sourceUrbanProject = new UrbanProjectBuilder()
        .withCreatedBy(authenticatedUser.id)
        .withRelatedSiteId(siteId)
        .withFutureOperator("Big real estate company", "company")
        .withDeveloper("Big real estate company", "company")
        .withFutureSiteOwner("Big real estate company", "company")
        .withYearlyExpenses([{ amount: 34_000, purpose: "maintenance" }])
        .withYearlyRevenues([{ amount: 50_000, source: "rent" }])
        .withSoilsDistribution([
          {
            soilType: "BUILDINGS",
            surfaceArea: 14_000,
            spaceCategory: "LIVING_AND_ACTIVITY_SPACE",
          },
          {
            soilType: "ARTIFICIAL_GRASS_OR_BUSHES_FILLED",
            surfaceArea: 25_000,
            spaceCategory: "LIVING_AND_ACTIVITY_SPACE",
          },
        ])
        .withReinstatement({
          contractOwner: { name: "City of Paris", structureType: "local_authority" },
          costs: [{ amount: 95_000, purpose: "demolition" }],
          schedule: { startDate: new Date("2032-06-01"), endDate: new Date("2032-12-31") },
        })
        .withBuildingsReuse({
          buildingsFootprintToReuse: 900,
          existingBuildingsUsesFloorSurfaceArea: { RESIDENTIAL: 500, LOCAL_STORE: 300 },
          newBuildingsUsesFloorSurfaceArea: { OFFICES: 400 },
          developerWillBeBuildingsConstructor: true,
          buildingsConstructionAndRehabilitationExpenses: [
            { purpose: "buildings_construction_works", amount: 200000 },
            { purpose: "buildings_rehabilitation_works", amount: 100000 },
          ],
        })
        .build();
      await app.get(SqlReconversionProjectRepository).save(sourceUrbanProject);

      const response = await supertest(app.getHttpServer())
        .post(`/api/reconversion-projects/${sourceUrbanProject.id}/duplicate`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send({ newProjectId });

      assert.strictEqual(response.status, 201);

      const duplicatedProjects = await sqlConnection("reconversion_projects")
        .where({ id: newProjectId })
        .select("*");

      assert.strictEqual(duplicatedProjects.length, 1);
      assert.ok(duplicatedProjects[0]);
      assertShapeEquals(
        duplicatedProjects[0] as Record<string, unknown>,
        {
          id: newProjectId,
          name: "Copie de " + sourceUrbanProject.name,
          creation_mode: "duplicated",
          status: "active",
          updated_at: sourceUrbanProject.updatedAt ?? null,
          description: sourceUrbanProject.description!,
          created_by: authenticatedUser.id,
          related_site_id: siteId,
          project_phase: sourceUrbanProject.projectPhase,
          // stakeholders
          future_operator_name: sourceUrbanProject.futureOperator!.name,
          future_operator_structure_type: sourceUrbanProject.futureOperator!.structureType,
          future_site_owner_name: sourceUrbanProject.futureSiteOwner!.name,
          future_site_owner_structure_type: sourceUrbanProject.futureSiteOwner!.structureType,
          // reinstatement
          involves_reinstatement: true,
          reinstatement_contract_owner_name: sourceUrbanProject.reinstatementContractOwner!.name,
          reinstatement_contract_owner_structure_type:
            sourceUrbanProject.reinstatementContractOwner!.structureType,
          reinstatement_schedule_end_date: sourceUrbanProject.reinstatementSchedule!.endDate,
          reinstatement_schedule_start_date: sourceUrbanProject.reinstatementSchedule!.startDate,
          friche_decontaminated_soil_surface_area: sourceUrbanProject.decontaminatedSoilSurface!,
          operations_first_year: sourceUrbanProject.operationsFirstYear!,
          // buildings and site resale
          buildings_resale_expected_property_transfer_duties:
            sourceUrbanProject.buildingsResaleExpectedPropertyTransferDuties!,
          buildings_resale_expected_selling_price:
            sourceUrbanProject.buildingsResaleExpectedSellingPrice!,
          site_resale_expected_selling_price: sourceUrbanProject.siteResaleExpectedSellingPrice!,
          site_resale_expected_property_transfer_duties:
            sourceUrbanProject.siteResaleExpectedPropertyTransferDuties!,
          site_purchase_selling_price: sourceUrbanProject.sitePurchaseSellingPrice!,
          site_purchase_property_transfer_duties:
            sourceUrbanProject.sitePurchasePropertyTransferDuties!,
        } satisfies Omit<SqlReconversionProject, "created_at">,
        { created_at: isDate },
      );

      // development plan
      const duplicatedDevelopmentPlans = await sqlConnection(
        "reconversion_project_development_plans",
      )
        .where({ reconversion_project_id: newProjectId })
        .select("*");
      assert.strictEqual(duplicatedDevelopmentPlans.length, 1);
      assert.ok(duplicatedDevelopmentPlans[0]);
      assertShapeEquals(
        duplicatedDevelopmentPlans[0] as Record<string, unknown>,
        {
          type: "URBAN_PROJECT",
          developer_name: sourceUrbanProject.developmentPlan.developer.name,
          developer_structure_type: sourceUrbanProject.developmentPlan.developer.structureType,
          reconversion_project_id: newProjectId,
          features: {
            ...sourceUrbanProject.developmentPlan.features,
            buildingsFootprintToReuse: sourceUrbanProject.buildingsFootprintToReuse,
            existingBuildingsUsesFloorSurfaceArea:
              sourceUrbanProject.existingBuildingsUsesFloorSurfaceArea,
            newBuildingsUsesFloorSurfaceArea: sourceUrbanProject.newBuildingsUsesFloorSurfaceArea,
          },
          schedule_end_date: sourceUrbanProject.developmentPlan.installationSchedule!.endDate,
          schedule_start_date: sourceUrbanProject.developmentPlan.installationSchedule!.startDate,
          developer_will_be_buildings_constructor:
            sourceUrbanProject.developerWillBeBuildingsConstructor ?? null,
        } satisfies Omit<SqlDevelopmentPlan, "id">,
        { id: (v) => typeof v === "string" },
      );
      // development plan costs
      const duplicatedDevelopmentPlanCosts = await sqlConnection(
        "reconversion_project_development_plan_costs",
      )
        .where("development_plan_id", duplicatedDevelopmentPlans[0]?.id)
        .select("amount", "purpose");
      assert.deepStrictEqual(
        duplicatedDevelopmentPlanCosts,
        sourceUrbanProject.developmentPlan.costs,
      );
      // buildings construction costs
      const duplicatedBuildingsConstructionCosts = await sqlConnection(
        "reconversion_project_buildings_construction_costs",
      )
        .where("development_plan_id", duplicatedDevelopmentPlans[0]?.id)
        .select("amount", "purpose");
      assert.deepStrictEqual(
        duplicatedBuildingsConstructionCosts,
        sourceUrbanProject.buildingsConstructionAndRehabilitationExpenses,
      );
      // reinstatement costs
      const duplicatedReinstatementCosts = await sqlConnection(
        "reconversion_project_reinstatement_costs",
      )
        .where({ reconversion_project_id: newProjectId })
        .select("amount", "purpose");
      assert.deepStrictEqual(duplicatedReinstatementCosts, sourceUrbanProject.reinstatementCosts);
      // yearly expenses
      const duplicatedYearlyExpenses = await sqlConnection("reconversion_project_yearly_expenses")
        .where({ reconversion_project_id: newProjectId })
        .select("amount", "purpose");
      assert.deepStrictEqual(duplicatedYearlyExpenses, [{ amount: 34000, purpose: "maintenance" }]);
      // yearly revenues
      const duplicatedYearlyRevenues = await sqlConnection("reconversion_project_yearly_revenues")
        .where({ reconversion_project_id: newProjectId })
        .select("amount", "source");
      assert.deepStrictEqual(duplicatedYearlyRevenues, [{ amount: 50000, source: "rent" }]);
      // soil distributions
      const duplicatedSoilDistributions = await sqlConnection(
        "reconversion_project_soils_distributions",
      )
        .where({ reconversion_project_id: newProjectId })
        .select(
          "soil_type as soilType",
          "surface_area as surfaceArea",
          "space_category as spaceCategory",
        );
      assert.deepStrictEqual(duplicatedSoilDistributions, sourceUrbanProject.soilsDistribution);
    });

    it("successfully duplicates a urban project with very little information", async () => {
      const siteId = uuid();
      const newProjectId = uuid();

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

      const sourceUrbanProject: ReconversionProjectSaveDto = {
        id: uuid(),
        relatedSiteId: siteId,
        createdAt: new Date(),
        status: "active",
        creationMode: "custom",
        name: "ébauche projet urbain",
        involvesReinstatement: false,
        createdBy: authenticatedUser.id,
        developmentPlan: {
          type: "URBAN_PROJECT",
          developer: { name: "Aménageur", structureType: "unknown" },
          costs: [],
          installationSchedule: {
            startDate: new Date("2027-10-17T00:00:00.000Z"),
            endDate: new Date("2028-10-17T00:00:00.000Z"),
          },
          features: {
            buildingsFloorAreaDistribution: {},
          },
        },
        decontaminatedSoilSurface: 0,
        financialAssistanceRevenues: [],
        yearlyProjectedCosts: [],
        yearlyProjectedRevenues: [],
        operationsFirstYear: 2028,
        projectPhase: "setup",
        soilsDistribution: [
          {
            soilType: "ARTIFICIAL_GRASS_OR_BUSHES_FILLED",
            spaceCategory: "PUBLIC_GREEN_SPACE",
            surfaceArea: 13917.6,
          },
          {
            soilType: "ARTIFICIAL_TREE_FILLED",
            spaceCategory: "PUBLIC_GREEN_SPACE",
            surfaceArea: 20876.4,
          },
        ],
      };
      await app.get(SqlReconversionProjectRepository).save(sourceUrbanProject);

      const response = await supertest(app.getHttpServer())
        .post(`/api/reconversion-projects/${sourceUrbanProject.id}/duplicate`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send({ newProjectId });

      assert.strictEqual(response.status, 201);

      const duplicatedProjects = await sqlConnection("reconversion_projects")
        .where({ id: newProjectId })
        .select("*");

      assert.strictEqual(duplicatedProjects.length, 1);
      assert.ok(duplicatedProjects[0]);
      assertShapeEquals(
        duplicatedProjects[0] as Record<string, unknown>,
        {
          id: newProjectId,
          name: "Copie de " + sourceUrbanProject.name,
          creation_mode: "duplicated",
          status: "active",
          updated_at: sourceUrbanProject.updatedAt ?? null,
          description: null,
          created_by: authenticatedUser.id,
          related_site_id: siteId,
          project_phase: sourceUrbanProject.projectPhase,
          // stakeholders
          future_operator_name: null,
          future_operator_structure_type: null,
          future_site_owner_name: null,
          future_site_owner_structure_type: null,
          // reinstatement
          involves_reinstatement: sourceUrbanProject.involvesReinstatement,
          reinstatement_contract_owner_name: null,
          reinstatement_contract_owner_structure_type: null,
          reinstatement_schedule_end_date: null,
          reinstatement_schedule_start_date: null,
          friche_decontaminated_soil_surface_area: 0,
          operations_first_year: sourceUrbanProject.operationsFirstYear,
          // buildings and site resale
          buildings_resale_expected_property_transfer_duties: null,
          buildings_resale_expected_selling_price: null,
          site_resale_expected_selling_price: null,
          site_resale_expected_property_transfer_duties: null,
          site_purchase_selling_price: null,
          site_purchase_property_transfer_duties: null,
        },
        { created_at: isDate },
      );

      // development plan
      const duplicatedDevelopmentPlans = await sqlConnection(
        "reconversion_project_development_plans",
      )
        .where({ reconversion_project_id: newProjectId })
        .select("*");
      assert.strictEqual(duplicatedDevelopmentPlans.length, 1);
      assert.ok(duplicatedDevelopmentPlans[0]);
      assertShapeEquals(
        duplicatedDevelopmentPlans[0] as Record<string, unknown>,
        {
          type: "URBAN_PROJECT",
          developer_name: sourceUrbanProject.developmentPlan.developer.name,
          developer_structure_type: sourceUrbanProject.developmentPlan.developer.structureType,
          reconversion_project_id: newProjectId,
          features: sourceUrbanProject.developmentPlan.features,
          schedule_end_date:
            sourceUrbanProject.developmentPlan.installationSchedule?.endDate ?? null,
          schedule_start_date:
            sourceUrbanProject.developmentPlan.installationSchedule?.startDate ?? null,
          developer_will_be_buildings_constructor: null,
        } satisfies Omit<SqlDevelopmentPlan, "id">,
        { id: (v) => typeof v === "string" },
      );
      // development plan costs
      const duplicatedDevelopmentPlanCosts = await sqlConnection(
        "reconversion_project_development_plan_costs",
      )
        .where("development_plan_id", duplicatedDevelopmentPlans[0]?.id)
        .select("amount", "purpose");
      assert.deepStrictEqual(
        duplicatedDevelopmentPlanCosts,
        sourceUrbanProject.developmentPlan.costs,
      );
      // buildings construction costs (none for minimal project)
      const duplicatedBuildingsConstructionCosts = await sqlConnection(
        "reconversion_project_buildings_construction_costs",
      )
        .where("development_plan_id", duplicatedDevelopmentPlans[0]?.id)
        .select("amount", "purpose");
      assert.deepStrictEqual(duplicatedBuildingsConstructionCosts, []);
      // reinstatement costs
      const duplicatedReinstatementCosts = await sqlConnection(
        "reconversion_project_reinstatement_costs",
      )
        .where({ reconversion_project_id: newProjectId })
        .select("amount", "purpose");
      assert.deepStrictEqual(duplicatedReinstatementCosts, []);
      // yearly expenses
      const duplicatedYearlyExpenses = await sqlConnection("reconversion_project_yearly_expenses")
        .where({ reconversion_project_id: newProjectId })
        .select("amount", "purpose");
      assert.deepStrictEqual(duplicatedYearlyExpenses, []);
      // yearly revenues
      const duplicatedYearlyRevenues = await sqlConnection("reconversion_project_yearly_revenues")
        .where({ reconversion_project_id: newProjectId })
        .select("*");
      assert.deepStrictEqual(duplicatedYearlyRevenues, []);
      // soil distributions
      const duplicatedSoilDistributions = await sqlConnection(
        "reconversion_project_soils_distributions",
      )
        .where({ reconversion_project_id: newProjectId })
        .select(
          "soil_type as soilType",
          "surface_area as surfaceArea",
          "space_category as spaceCategory",
        );
      assert.deepStrictEqual(duplicatedSoilDistributions, sourceUrbanProject.soilsDistribution);
    });
  });

  describe("PUT /reconversion-projects", () => {
    const baseUpdateReconversionProjectProps = {
      name: "Centrale photovoltaique",
      involvesReinstatement: true,
      developmentPlan: {
        type: "PHOTOVOLTAIC_POWER_PLANT",
        costs: [{ amount: 130000, purpose: "installation_works" }],
        developer: {
          structureType: "company",
          name: "Terre cuite d'occitanie",
        },
        features: {
          surfaceArea: 1200,
          contractDuration: 25,
          electricalPowerKWc: 10000,
          expectedAnnualProduction: 12000,
        },
      },

      soilsDistribution: [
        {
          soilType: "BUILDINGS",
          surfaceArea: 3000,
        },
        {
          soilType: "ARTIFICIAL_TREE_FILLED",
          surfaceArea: 5000,
        },
        {
          soilType: "FOREST_MIXED",
          surfaceArea: 60000,
        },
        {
          soilType: "MINERAL_SOIL",
          surfaceArea: 5000,
        },
        {
          soilType: "IMPERMEABLE_SOILS",
          surfaceArea: 1300,
        },
      ],
      yearlyProjectedCosts: [{ purpose: "rent", amount: 12000 }],
      yearlyProjectedRevenues: [{ source: "operations", amount: 13000 }],
      projectPhase: "planning",
    } as const satisfies ReconversionProjectUpdatePropsDto;
    describe("error cases", () => {
      it("gets a 401 when not authenticated", async () => {
        const response = await supertest(app.getHttpServer())
          .put(`/api/reconversion-projects/${uuid()}`)
          .send(baseUpdateReconversionProjectProps);

        assert.strictEqual(response.status, 401);
      });

      it("gets a 404 when project does not exist", async () => {
        const userId = uuid();
        const user = new UserBuilder().withId(userId).asLocalAuthority().build();
        const { accessToken } = await authenticateUser(app)(user);

        const response = await supertest(app.getHttpServer())
          .put(`/api/reconversion-projects/${uuid()}`)
          .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
          .send(baseUpdateReconversionProjectProps);

        assert.strictEqual(response.status, 404);
      });

      it("gets a 400 when the project id is malformed", async () => {
        const user = new UserBuilder().asLocalAuthority().build();
        const { accessToken } = await authenticateUser(app)(user);

        const response = await supertest(app.getHttpServer())
          .put(`/api/reconversion-projects/not-a-uuid`)
          .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
          .send(baseUpdateReconversionProjectProps);

        assert.strictEqual(response.status, 400);
        const { errors } = response.body as { errors: { code: string; path: string[] }[] };
        assert.deepStrictEqual(
          errors.map(({ code, path }) => ({ code, path })),
          [{ code: "invalid_format", path: [] }],
        );
      });

      it("gets a 403 when user is not the creator of the project", async () => {
        const siteId = uuid();

        const authenticatedUser = new UserBuilder().asLocalAuthority().build();
        const { accessToken } = await authenticateUser(app)(authenticatedUser);

        // Create a site
        await sqlConnection("sites").insert({
          id: siteId,
          created_by: authenticatedUser.id,
          name: "Site name",
          surface_area: 14000,
          owner_structure_type: "company",
          created_at: new Date(),
        });

        const anotherUserId = uuid();
        const urbanProject = new UrbanProjectBuilder()
          .withCreatedBy(anotherUserId)
          .withRelatedSiteId(siteId)
          .build();
        await app.get(SqlReconversionProjectRepository).save(urbanProject);

        const response = await supertest(app.getHttpServer())
          .put(`/api/reconversion-projects/${urbanProject.id}`)
          .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
          .send(baseUpdateReconversionProjectProps);

        assert.strictEqual(response.status, 403);
      });
    });

    it("get a 200 response and reconversion project name is updated", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);

      const siteId = uuid();
      await sqlConnection("sites").insert({
        id: siteId,
        created_by: user.id,
        name: "Site name",
        surface_area: 14000,
        owner_structure_type: "company",
        created_at: new Date(),
      });

      const sourceUrbanProject = new UrbanProjectBuilder()
        .withCreatedBy(user.id)
        .withRelatedSiteId(siteId)
        .withFutureOperator("Big real estate company", "company")
        .withDeveloper("Big real estate company", "company")
        .withFutureSiteOwner("Big real estate company", "company")
        .withYearlyExpenses([{ amount: 34_000, purpose: "maintenance" }])
        .withYearlyRevenues([{ amount: 50_000, source: "rent" }])
        .withSoilsDistribution([
          {
            soilType: "BUILDINGS",
            surfaceArea: 14_000,
            spaceCategory: "LIVING_AND_ACTIVITY_SPACE",
          },
          {
            soilType: "ARTIFICIAL_GRASS_OR_BUSHES_FILLED",
            surfaceArea: 25_000,
            spaceCategory: "LIVING_AND_ACTIVITY_SPACE",
          },
        ])
        .withReinstatement({
          contractOwner: { name: "City of Paris", structureType: "local_authority" },
          costs: [{ amount: 95_000, purpose: "demolition" }],
          schedule: { startDate: new Date("2032-06-01"), endDate: new Date("2032-12-31") },
        })
        .build();

      await app.get(SqlReconversionProjectRepository).save(sourceUrbanProject);

      const response = await supertest(app.getHttpServer())
        .put(`/api/reconversion-projects/${sourceUrbanProject.id}`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send({ ...sourceUrbanProject, name: "New project name" });

      assert.strictEqual(response.status, 200);

      const reconversionProjectsInDb = await sqlConnection("reconversion_projects").select(
        "id",
        "name",
        "project_phase",
        "creation_mode",
      );
      assert.strictEqual(reconversionProjectsInDb.length, 1);
      assert.deepStrictEqual(reconversionProjectsInDb[0], {
        id: sourceUrbanProject.id,
        name: "New project name",
        project_phase: sourceUrbanProject.projectPhase,
        creation_mode: "custom",
      });
    });

    it("get a 200 response and reconversion project is updated", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);

      const siteId = uuid();
      await sqlConnection("sites").insert({
        id: siteId,
        created_by: user.id,
        name: "Site name",
        surface_area: 14000,
        owner_structure_type: "company",
        created_at: new Date(),
      });

      const sourceUrbanProject = new UrbanProjectBuilder()
        .withCreatedBy(user.id)
        .withRelatedSiteId(siteId)
        .build();

      await app.get(SqlReconversionProjectRepository).save(sourceUrbanProject);

      const { status: _, ...updateProps } = new UrbanProjectBuilder()
        .withCreatedBy(user.id)
        .withRelatedSiteId(siteId)
        .withFutureOperator("Big real estate company", "company")
        .withDeveloper("Big real estate company", "company")
        .withFutureSiteOwner("Big real estate company", "company")
        .withYearlyExpenses([{ amount: 34_000, purpose: "maintenance" }])
        .withYearlyRevenues([{ amount: 50_000, source: "rent" }])
        .withSoilsDistribution([
          {
            soilType: "BUILDINGS",
            surfaceArea: 14_000,
            spaceCategory: "LIVING_AND_ACTIVITY_SPACE",
          },
          {
            soilType: "ARTIFICIAL_GRASS_OR_BUSHES_FILLED",
            surfaceArea: 25_000,
            spaceCategory: "LIVING_AND_ACTIVITY_SPACE",
          },
        ])
        .withReinstatement({
          contractOwner: { name: "City of Paris", structureType: "local_authority" },
          costs: [{ amount: 95_000, purpose: "demolition" }],
          schedule: { startDate: new Date("2032-06-01"), endDate: new Date("2032-12-31") },
        })
        .buildWithDateString();

      const response = await supertest(app.getHttpServer())
        .put(`/api/reconversion-projects/${sourceUrbanProject.id}`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send(updateProps);

      assert.strictEqual(response.status, 200);

      const reconversionProjectUpdated = await app
        .get(SqlReconversionProjectRepository)
        .getById(sourceUrbanProject.id);

      assert.ok(reconversionProjectUpdated !== undefined);
      // Note: the original Vitest assertion was a latent no-op — it compared two un-awaited Promises,
      // so it always passed. This port awaits both schemas before comparing, making the round-trip load-bearing.
      // Use JSON round-trip to strip undefined-valued keys before comparing
      // (Vitest toEqual ignores undefined values; deepStrictEqual does not)
      const actualParsed = JSON.parse(
        JSON.stringify(
          await domainSaveReconversionProjectPropsSchema.parseAsync(reconversionProjectUpdated),
        ),
      ) as unknown;
      const expectedParsed = JSON.parse(
        JSON.stringify(await httpSaveReconversionProjectPropsSchema.parseAsync(updateProps)),
      ) as unknown;
      assert.deepStrictEqual(actualParsed, expectedParsed);
    });
  });

  describe("POST /reconversion-projects/:reconversionProjectId/archive", () => {
    it("gets a 401 when not authenticated", async () => {
      const response = await supertest(app.getHttpServer())
        .post(`/api/reconversion-projects/${uuid()}/archive`)
        .send();

      assert.strictEqual(response.status, 401);
    });

    it("gets a 404 when project does not exist", async () => {
      const userId = uuid();
      const user = new UserBuilder().withId(userId).asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);

      const response = await supertest(app.getHttpServer())
        .post(`/api/reconversion-projects/${uuid()}/archive`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send();

      assert.strictEqual(response.status, 404);
    });

    it("gets a 403 when user is not the creator of the project", async () => {
      const siteId = uuid();

      const authenticatedUser = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(authenticatedUser);

      // Create a site
      await sqlConnection("sites").insert({
        id: siteId,
        created_by: authenticatedUser.id,
        name: "Site name",
        surface_area: 14000,
        owner_structure_type: "company",
        created_at: new Date(),
      });

      const anotherUserId = uuid();
      const urbanProject = new UrbanProjectBuilder()
        .withCreatedBy(anotherUserId)
        .withRelatedSiteId(siteId)
        .build();
      await app.get(SqlReconversionProjectRepository).save(urbanProject);

      const response = await supertest(app.getHttpServer())
        .post(`/api/reconversion-projects/${urbanProject.id}/archive`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send();

      assert.strictEqual(response.status, 403);
    });

    it("successfully archive a project", async () => {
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

      const urbanProject = new UrbanProjectBuilder()
        .withCreatedBy(authenticatedUser.id)
        .withRelatedSiteId(siteId)
        .withFutureOperator("Big real estate company", "company")
        .withDeveloper("Big real estate company", "company")
        .withFutureSiteOwner("Big real estate company", "company")
        .withYearlyExpenses([{ amount: 34_000, purpose: "maintenance" }])
        .withYearlyRevenues([{ amount: 50_000, source: "rent" }])
        .withSoilsDistribution([
          {
            soilType: "BUILDINGS",
            surfaceArea: 14_000,
            spaceCategory: "LIVING_AND_ACTIVITY_SPACE",
          },
          {
            soilType: "ARTIFICIAL_GRASS_OR_BUSHES_FILLED",
            surfaceArea: 25_000,
            spaceCategory: "LIVING_AND_ACTIVITY_SPACE",
          },
        ])
        .withReinstatement({
          contractOwner: { name: "City of Paris", structureType: "local_authority" },
          costs: [{ amount: 95_000, purpose: "demolition" }],
          schedule: { startDate: new Date("2032-06-01"), endDate: new Date("2032-12-31") },
        })
        .build();
      await app.get(SqlReconversionProjectRepository).save(urbanProject);

      const response = await supertest(app.getHttpServer())
        .post(`/api/reconversion-projects/${urbanProject.id}/archive`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send();

      assert.strictEqual(response.status, 201);

      const projects = await sqlConnection("reconversion_projects")
        .where({ id: urbanProject.id })
        .select("*");

      assert.strictEqual(projects.length, 1);
      assert.strictEqual(projects[0]?.status, "archived");
    });
  });

  describe("POST /reconversion-projects/:reconversionProjectId/report-impacts-exported", () => {
    const sections = {
      siteFeatures: true,
      projectFeatures: true,
      economicBalance: false,
      socioEconomicImpacts: true,
      socialImpacts: false,
      environmentalImpacts: true,
      aboutBenefriches: false,
    };

    const insertProjectCreatedBy = async (creatorId: string) => {
      const siteId = uuid();
      await sqlConnection("sites").insert({
        id: siteId,
        created_by: creatorId,
        name: "Site name",
        surface_area: 14000,
        owner_structure_type: "company",
        created_at: new Date(),
      });
      const project = new UrbanProjectBuilder()
        .withCreatedBy(creatorId)
        .withRelatedSiteId(siteId)
        .build();
      await app.get(SqlReconversionProjectRepository).save(project);
      return project.id;
    };

    it("gets a 401 when not authenticated", async () => {
      const response = await supertest(app.getHttpServer())
        .post(`/api/reconversion-projects/${uuid()}/report-impacts-exported`)
        .send({ format: "pdf", document: "detailed_report", sections });

      assert.strictEqual(response.status, 401);
    });

    it("gets a 404 and records nothing when the project does not exist", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);

      const response = await supertest(app.getHttpServer())
        .post(`/api/reconversion-projects/${uuid()}/report-impacts-exported`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send({ format: "pdf", document: "detailed_report", sections });

      assert.strictEqual(response.status, 404);
      assert.deepStrictEqual(
        await sqlConnection("domain_events").where("name", "reconversion-project.impacts-exported"),
        [],
      );
    });

    it("gets a 400 when the project id is malformed", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);

      const response = await supertest(app.getHttpServer())
        .post("/api/reconversion-projects/not-a-uuid/report-impacts-exported")
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send({ format: "pdf", document: "detailed_report", sections });

      assert.strictEqual(response.status, 400);
      const { errors } = response.body as BadRequestResponseBody;
      assert.deepStrictEqual(
        errors.map(({ path }) => path),
        [[]],
      );
    });

    it("gets a 400 when the format is not supported", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);
      const projectId = await insertProjectCreatedBy(user.id);

      const response = await supertest(app.getHttpServer())
        .post(`/api/reconversion-projects/${projectId}/report-impacts-exported`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send({ format: "xlsx", document: "detailed_report", sections });

      assert.strictEqual(response.status, 400);
      const { errors } = response.body as BadRequestResponseBody;
      assert.deepStrictEqual(
        errors.map(({ path }) => path),
        [["format"]],
      );
    });

    it("gets a 400 when the document is not supported", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);
      const projectId = await insertProjectCreatedBy(user.id);

      const response = await supertest(app.getHttpServer())
        .post(`/api/reconversion-projects/${projectId}/report-impacts-exported`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send({ format: "pdf", document: "summary", sections });

      assert.strictEqual(response.status, 400);
      const { errors } = response.body as BadRequestResponseBody;
      assert.deepStrictEqual(
        errors.map(({ path }) => path),
        [["document"]],
      );
    });

    it("gets a 400 when a detailed report export has no sections", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);
      const projectId = await insertProjectCreatedBy(user.id);

      const response = await supertest(app.getHttpServer())
        .post(`/api/reconversion-projects/${projectId}/report-impacts-exported`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send({ format: "pdf", document: "detailed_report" });

      assert.strictEqual(response.status, 400);
      const { errors } = response.body as BadRequestResponseBody;
      assert.deepStrictEqual(
        errors.map(({ path }) => path),
        [["sections"]],
      );
    });

    it("gets a 400 when a section is missing from the selection", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);
      const projectId = await insertProjectCreatedBy(user.id);
      const { aboutBenefriches: _omitted, ...incompleteSections } = sections;

      const response = await supertest(app.getHttpServer())
        .post(`/api/reconversion-projects/${projectId}/report-impacts-exported`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send({ format: "pdf", document: "detailed_report", sections: incompleteSections });

      assert.strictEqual(response.status, 400);
      const { errors } = response.body as BadRequestResponseBody;
      assert.deepStrictEqual(
        errors.map(({ path }) => path),
        [["sections", "aboutBenefriches"]],
      );
    });

    it("gets a 400 when a section is not a boolean", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);
      const projectId = await insertProjectCreatedBy(user.id);

      const response = await supertest(app.getHttpServer())
        .post(`/api/reconversion-projects/${projectId}/report-impacts-exported`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send({
          format: "pdf",
          document: "detailed_report",
          sections: { ...sections, siteFeatures: "yes" },
        });

      assert.strictEqual(response.status, 400);
      const { errors } = response.body as BadRequestResponseBody;
      assert.deepStrictEqual(
        errors.map(({ path }) => path),
        [["sections", "siteFeatures"]],
      );
    });

    it("gets a 204 and records the detailed report export, with its sections, for the authenticated user", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);
      const projectId = await insertProjectCreatedBy(user.id);

      const response = await supertest(app.getHttpServer())
        .post(`/api/reconversion-projects/${projectId}/report-impacts-exported`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send({ format: "pdf", document: "detailed_report", sections });

      assert.strictEqual(response.status, 204);
      assert.deepStrictEqual(
        await sqlConnection("domain_events")
          .select("name", "payload")
          .where("name", "reconversion-project.impacts-exported"),
        [
          {
            name: "reconversion-project.impacts-exported",
            payload: {
              userId: user.id,
              reconversionProjectId: projectId,
              format: "pdf",
              document: "detailed_report",
              sections,
            },
          },
        ],
      );
    });

    it("gets a 204 and records the synthesis export, without sections", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);
      const projectId = await insertProjectCreatedBy(user.id);

      const response = await supertest(app.getHttpServer())
        .post(`/api/reconversion-projects/${projectId}/report-impacts-exported`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send({ format: "pdf", document: "synthesis" });

      assert.strictEqual(response.status, 204);
      assert.deepStrictEqual(
        await sqlConnection("domain_events")
          .select("name", "payload")
          .where("name", "reconversion-project.impacts-exported"),
        [
          {
            name: "reconversion-project.impacts-exported",
            payload: {
              userId: user.id,
              reconversionProjectId: projectId,
              format: "pdf",
              document: "synthesis",
            },
          },
        ],
      );
    });

    // A web client loaded before the synthesis existed sends no document.
    it("records an export sent without document as a detailed report", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);
      const projectId = await insertProjectCreatedBy(user.id);

      const response = await supertest(app.getHttpServer())
        .post(`/api/reconversion-projects/${projectId}/report-impacts-exported`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send({ format: "pdf", sections });

      assert.strictEqual(response.status, 204);
      assert.deepStrictEqual(
        await sqlConnection("domain_events")
          .select("name", "payload")
          .where("name", "reconversion-project.impacts-exported"),
        [
          {
            name: "reconversion-project.impacts-exported",
            payload: {
              userId: user.id,
              reconversionProjectId: projectId,
              format: "pdf",
              document: "detailed_report",
              sections,
            },
          },
        ],
      );
    });

    it("records the impacts export when the authenticated user is not the project's creator", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);
      const projectId = await insertProjectCreatedBy(uuid());

      const response = await supertest(app.getHttpServer())
        .post(`/api/reconversion-projects/${projectId}/report-impacts-exported`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send({ format: "pdf", document: "detailed_report", sections });

      assert.strictEqual(response.status, 204);
      assert.deepStrictEqual(
        await sqlConnection("domain_events")
          .select("name", "payload")
          .where("name", "reconversion-project.impacts-exported"),
        [
          {
            name: "reconversion-project.impacts-exported",
            payload: {
              userId: user.id,
              reconversionProjectId: projectId,
              format: "pdf",
              document: "detailed_report",
              sections,
            },
          },
        ],
      );
    });

    it("records the authenticated user, ignoring a userId sent in the body", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);
      const projectId = await insertProjectCreatedBy(user.id);

      const response = await supertest(app.getHttpServer())
        .post(`/api/reconversion-projects/${projectId}/report-impacts-exported`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send({ format: "pdf", document: "detailed_report", sections, userId: uuid() });

      assert.strictEqual(response.status, 204);
      assert.deepStrictEqual(
        await sqlConnection("domain_events")
          .select("name", "payload")
          .where("name", "reconversion-project.impacts-exported"),
        [
          {
            name: "reconversion-project.impacts-exported",
            payload: {
              userId: user.id,
              reconversionProjectId: projectId,
              format: "pdf",
              document: "detailed_report",
              sections,
            },
          },
        ],
      );
    });

    it("records the authenticated user for a synthesis export, ignoring a userId sent in the body", async () => {
      const user = new UserBuilder().asLocalAuthority().build();
      const { accessToken } = await authenticateUser(app)(user);
      const projectId = await insertProjectCreatedBy(user.id);

      const response = await supertest(app.getHttpServer())
        .post(`/api/reconversion-projects/${projectId}/report-impacts-exported`)
        .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
        .send({ format: "pdf", document: "synthesis", userId: uuid() });

      assert.strictEqual(response.status, 204);
      assert.deepStrictEqual(
        await sqlConnection("domain_events")
          .select("name", "payload")
          .where("name", "reconversion-project.impacts-exported"),
        [
          {
            name: "reconversion-project.impacts-exported",
            payload: {
              userId: user.id,
              reconversionProjectId: projectId,
              format: "pdf",
              document: "synthesis",
            },
          },
        ],
      );
    });
  });

  describe("routes taking a reconversion project id in their path", () => {
    const malformedProjectIdRequests = [
      { method: "get", path: "/api/reconversion-projects/not-a-uuid" },
      { method: "get", path: "/api/reconversion-projects/not-a-uuid/impacts" },
      { method: "get", path: "/api/reconversion-projects/abc/impacts" },
      { method: "get", path: "/api/reconversion-projects/not-a-uuid/features" },
      {
        method: "get",
        path: "/api/reconversion-projects/not-a-uuid/urban-sprawl-comparison?comparisonSiteNature=AGRICULTURAL_OPERATION&evaluationPeriodInYears=20",
      },
      { method: "post", path: "/api/reconversion-projects/not-a-uuid/archive" },
    ] as const;

    for (const { method, path } of malformedProjectIdRequests) {
      it(`gets a 400 for ${method.toUpperCase()} ${path} with a malformed project id`, async () => {
        const user = new UserBuilder().asLocalAuthority().build();
        const { accessToken } = await authenticateUser(app)(user);

        const request = supertest(app.getHttpServer());
        const response = await request[method](path)
          .set("Cookie", `${ACCESS_TOKEN_COOKIE_KEY}=${accessToken}`)
          .send();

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
