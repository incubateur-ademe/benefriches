import { Inject } from "@nestjs/common";
import type { Knex } from "knex";

import { SqlConnection } from "src/shared-kernel/adapters/sql-knex/sqlConnection.module";
import {
  SiteEvaluationDataView,
  SiteEvaluationQuery,
} from "src/site-evaluations/core/gateways/SiteEvaluationQuery";

export class SqlSiteEvaluationQuery implements SiteEvaluationQuery {
  private readonly sqlConnection: Knex;
  constructor(@Inject(SqlConnection) sqlConnection: Knex) {
    this.sqlConnection = sqlConnection;
  }
  async getUserSiteEvaluations(userId: string): Promise<SiteEvaluationDataView[]> {
    const result: SiteEvaluationDataView[] = await this.sqlConnection("sites")
      .where("sites.created_by", userId)
      .where("sites.status", "=", "active")
      .select(
        "sites.id as siteId",
        "sites.name as siteName",
        "sites.nature as siteNature",
        "sites.created_by as siteCreatedBy",
        "sites.creation_mode as siteCreationMode",
        this.sqlConnection.raw(
          `COALESCE(sites.creation_mode = 'express', false) as "isExpressSite"`,
        ),
        this.sqlConnection.raw(`
      COALESCE(
        (
          SELECT json_agg(
            json_build_object(
              'id', rp.id,
              'name', rp.name,
              'projectType', rpdp.type,
              'isExpressProject', rp.creation_mode = 'express'
            )
            ORDER BY rp.created_at DESC
          )
          FROM reconversion_projects as rp
          LEFT JOIN reconversion_project_development_plans as rpdp
            ON rp.id = rpdp.reconversion_project_id
          WHERE rp.related_site_id = sites.id and rp.status = 'active'
        ),
        '[]'::json
      ) as "reconversionProjects"
    `),
      )
      .orderBy("sites.created_at", "desc");

    return result;
  }
}
