import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";

import { AuthModule } from "src/auth/adapters/auth.module";
import { SiteEvaluationQuery } from "src/site-evaluations/core/gateways/SiteEvaluationQuery";
import { GetUserSiteEvaluationsUseCase } from "src/site-evaluations/core/usecases/getUserSiteEvaluations.usecase";

import { SqlSiteEvaluationQuery } from "../secondary/queries/SqlSiteEvaluationQuery";
import { SiteEvaluationController } from "./siteEvaluations.controller";

@Module({
  imports: [AuthModule, ConfigModule],
  controllers: [SiteEvaluationController],
  providers: [
    {
      provide: GetUserSiteEvaluationsUseCase,
      useFactory: (siteEvaluationQuery: SiteEvaluationQuery) =>
        new GetUserSiteEvaluationsUseCase(siteEvaluationQuery),
      inject: [SqlSiteEvaluationQuery],
    },
    SqlSiteEvaluationQuery,
  ],
})
export class SiteEvaluationsModule {}
