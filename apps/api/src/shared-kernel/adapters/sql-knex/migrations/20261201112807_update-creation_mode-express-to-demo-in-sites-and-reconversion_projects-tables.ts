import type { Knex } from "knex";

// The creation mode of sites and projects generated from defaults was called "express";
// it is now "demo" (Demo site, Demo project).
const TABLES = ["sites", "reconversion_projects"] as const;

export async function up(knex: Knex): Promise<void> {
  for (const table of TABLES) {
    await knex(table).where("creation_mode", "express").update({ creation_mode: "demo" });
  }
}

export async function down(knex: Knex): Promise<void> {
  for (const table of TABLES) {
    await knex(table).where("creation_mode", "demo").update({ creation_mode: "express" });
  }
}
