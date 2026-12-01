import knex, { type Knex } from "knex";
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import knexConfig from "src/shared-kernel/adapters/sql-knex/knexConfig";

import {
  down,
  up,
} from "./migrations/20261201112807_update-creation_mode-express-to-demo-in-sites-and-reconversion_projects-tables";

const USER_ID = "00000000-0000-4000-8000-000000000000";

type CreationModeRow = { id: string; creation_mode: string };

const insertSites = async (trx: Knex.Transaction, rows: CreationModeRow[]): Promise<void> => {
  await trx("sites").insert(
    rows.map(({ id, creation_mode }) => ({
      id,
      creation_mode,
      created_by: USER_ID,
      name: "Site name",
      surface_area: 20000,
      owner_structure_type: "company",
      created_at: new Date("2026-01-01T00:00:00.000Z"),
    })),
  );
};

const insertProjects = async (
  trx: Knex.Transaction,
  relatedSiteId: string,
  rows: CreationModeRow[],
): Promise<void> => {
  await trx("reconversion_projects").insert(
    rows.map(({ id, creation_mode }) => ({
      id,
      creation_mode,
      name: "Project",
      created_by: USER_ID,
      related_site_id: relatedSiteId,
      created_at: new Date("2026-01-01T00:00:00.000Z"),
    })),
  );
};

const selectCreationModes = (
  trx: Knex.Transaction,
  table: "sites" | "reconversion_projects",
): Promise<CreationModeRow[]> => trx(table).select("id", "creation_mode").orderBy("id");

// The test database is already migrated to latest: each test seeds rows inside a transaction
// it rolls back, so the database is left as it was.
describe("migration 20261201112807 update creation_mode express to demo in sites and reconversion_projects", () => {
  let sqlConnection: Knex;

  before(() => {
    sqlConnection = knex(knexConfig);
  });

  after(async () => {
    await sqlConnection.destroy();
  });

  it("up rewrites creation_mode 'express' to 'demo' on sites and reconversion projects and leaves other modes untouched", async () => {
    const trx = await sqlConnection.transaction();
    try {
      await down(trx);
      await insertSites(trx, [
        { id: "11111111-1111-4111-8111-111111111111", creation_mode: "express" },
        { id: "11111111-1111-4111-8111-111111111112", creation_mode: "custom" },
        { id: "11111111-1111-4111-8111-111111111113", creation_mode: "csv-import" },
      ]);
      await insertProjects(trx, "11111111-1111-4111-8111-111111111111", [
        { id: "22222222-2222-4222-8222-222222222221", creation_mode: "express" },
        { id: "22222222-2222-4222-8222-222222222222", creation_mode: "custom" },
        { id: "22222222-2222-4222-8222-222222222223", creation_mode: "duplicated" },
      ]);

      await up(trx);

      assert.deepStrictEqual(await selectCreationModes(trx, "sites"), [
        { id: "11111111-1111-4111-8111-111111111111", creation_mode: "demo" },
        { id: "11111111-1111-4111-8111-111111111112", creation_mode: "custom" },
        { id: "11111111-1111-4111-8111-111111111113", creation_mode: "csv-import" },
      ] satisfies CreationModeRow[]);
      assert.deepStrictEqual(await selectCreationModes(trx, "reconversion_projects"), [
        { id: "22222222-2222-4222-8222-222222222221", creation_mode: "demo" },
        { id: "22222222-2222-4222-8222-222222222222", creation_mode: "custom" },
        { id: "22222222-2222-4222-8222-222222222223", creation_mode: "duplicated" },
      ] satisfies CreationModeRow[]);
    } finally {
      await trx.rollback();
    }
  });

  it("down rewrites creation_mode 'demo' back to 'express' on sites and reconversion projects and leaves other modes untouched", async () => {
    const trx = await sqlConnection.transaction();
    try {
      await insertSites(trx, [
        { id: "33333333-3333-4333-8333-333333333331", creation_mode: "demo" },
        { id: "33333333-3333-4333-8333-333333333332", creation_mode: "custom" },
        { id: "33333333-3333-4333-8333-333333333333", creation_mode: "csv-import" },
      ]);
      await insertProjects(trx, "33333333-3333-4333-8333-333333333331", [
        { id: "44444444-4444-4444-8444-444444444441", creation_mode: "demo" },
        { id: "44444444-4444-4444-8444-444444444442", creation_mode: "custom" },
        { id: "44444444-4444-4444-8444-444444444443", creation_mode: "duplicated" },
      ]);

      await down(trx);

      assert.deepStrictEqual(await selectCreationModes(trx, "sites"), [
        { id: "33333333-3333-4333-8333-333333333331", creation_mode: "express" },
        { id: "33333333-3333-4333-8333-333333333332", creation_mode: "custom" },
        { id: "33333333-3333-4333-8333-333333333333", creation_mode: "csv-import" },
      ] satisfies CreationModeRow[]);
      assert.deepStrictEqual(await selectCreationModes(trx, "reconversion_projects"), [
        { id: "44444444-4444-4444-8444-444444444441", creation_mode: "express" },
        { id: "44444444-4444-4444-8444-444444444442", creation_mode: "custom" },
        { id: "44444444-4444-4444-8444-444444444443", creation_mode: "duplicated" },
      ] satisfies CreationModeRow[]);
    } finally {
      await trx.rollback();
    }
  });
});
