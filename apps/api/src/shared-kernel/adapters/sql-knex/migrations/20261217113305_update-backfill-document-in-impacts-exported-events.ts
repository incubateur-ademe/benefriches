import type { Knex } from "knex";

// Impacts exports recorded before the synthesis existed were all detailed reports.
export async function up(knex: Knex): Promise<void> {
  await knex("domain_events")
    .where("name", "reconversion-project.impacts-exported")
    .whereRaw("NOT jsonb_exists(payload, 'document')")
    .update({
      payload: knex.raw(`payload || '{"document": "detailed_report"}'::jsonb`),
    });
}

// Not reversible: backfilled events cannot be told apart from detailed reports exported later.
export function down(): Promise<void> {
  return Promise.resolve();
}
