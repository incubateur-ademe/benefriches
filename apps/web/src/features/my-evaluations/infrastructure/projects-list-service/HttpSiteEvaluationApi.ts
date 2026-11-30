import type { GetUserSiteEvaluationsResponseDto } from "shared";

import type { SiteEvaluationGateway } from "../../application/evaluationsList.actions";
import type { UserSiteEvaluation } from "../../core/types";

export class HttpSiteEvaluationApi implements SiteEvaluationGateway {
  async getUserList(): Promise<UserSiteEvaluation[]> {
    const response = await fetch(`/api/site-evaluations`);

    if (!response.ok) throw new Error(`Error while fetching site evaluation list`);

    const jsonResponse = (await response.json()) as GetUserSiteEvaluationsResponseDto;
    return jsonResponse;
  }
}
