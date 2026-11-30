import { TResult, fail, success } from "src/shared-kernel/result";
import { UseCase } from "src/shared-kernel/usecase";
import { getSiteEditability, SiteEditability } from "src/sites/core/models/siteEditability";

import { SiteEvaluationDataView, SiteEvaluationQuery } from "../gateways/SiteEvaluationQuery";

export type UserSiteEvaluation = Pick<
  SiteEvaluationDataView,
  "reconversionProjects" | "isExpressSite" | "siteId" | "siteName" | "siteNature"
> &
  SiteEditability;

type Request = {
  userId: string;
};

type UserSiteEvaluationResult = TResult<UserSiteEvaluation[], "UserIdRequired">;

export class GetUserSiteEvaluationsUseCase implements UseCase<Request, UserSiteEvaluationResult> {
  private readonly siteEvaluationQuery: SiteEvaluationQuery;
  constructor(siteEvaluationQuery: SiteEvaluationQuery) {
    this.siteEvaluationQuery = siteEvaluationQuery;
  }

  async execute({ userId }: Request): Promise<UserSiteEvaluationResult> {
    if (!userId) {
      return fail("UserIdRequired");
    }

    const result = await this.siteEvaluationQuery.getUserSiteEvaluations(userId);

    return success(result.map((evaluation) => this.toUserSiteEvaluation(evaluation, userId)));
  }

  private toUserSiteEvaluation(
    evaluation: SiteEvaluationDataView,
    userId: string,
  ): UserSiteEvaluation {
    // The definition of "has an active reconversion project" must stay identical across the
    // read and write paths — `reconversionProjects` here already holds only status = 'active'
    // projects (see SqlSiteEvaluationQuery), so reusing it is what guarantees this response
    // can't disagree with the update endpoint's own check.
    const editability = getSiteEditability(
      {
        createdBy: evaluation.siteCreatedBy,
        creationMode: evaluation.siteCreationMode,
        hasActiveReconversionProject: evaluation.reconversionProjects.length > 0,
      },
      userId,
    );

    return {
      siteId: evaluation.siteId,
      siteName: evaluation.siteName,
      isExpressSite: evaluation.isExpressSite,
      siteNature: evaluation.siteNature,
      reconversionProjects: evaluation.reconversionProjects,
      ...editability,
    };
  }
}
