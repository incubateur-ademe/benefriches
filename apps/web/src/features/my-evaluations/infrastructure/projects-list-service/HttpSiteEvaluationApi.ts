import { getUserSiteEvaluationsResponseDtoSchema } from "shared";

import type { SiteEvaluationGateway } from "../../application/evaluationsList.actions";
import type { UserSiteEvaluation } from "../../core/types";

export class HttpSiteEvaluationApi implements SiteEvaluationGateway {
  async getUserList(): Promise<UserSiteEvaluation[]> {
    const response = await fetch(`/api/site-evaluations`);

    if (!response.ok) throw new Error(`Error while fetching site evaluation list`);

    const jsonResponse: unknown = await response.json();
    const result = getUserSiteEvaluationsResponseDtoSchema.safeParse(jsonResponse);

    if (!result.success) {
      throw new Error("HttpSiteEvaluationApi: Invalid response format");
    }

    return result.data;
  }
}
