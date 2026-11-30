import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";

import { FailureResult, SuccessResult } from "src/shared-kernel/result";
import { InMemorySiteEvaluationQuery } from "src/site-evaluations/adapters/secondary/queries/InMemorySiteEvaluationQuery";

import { SiteEvaluationDataView } from "../gateways/SiteEvaluationQuery";
import {
  GetUserSiteEvaluationsUseCase,
  UserSiteEvaluation,
} from "./getUserSiteEvaluations.usecase";

describe("GetUserSiteEvaluationsUseCase", () => {
  const userId = "0918223a-4d05-43a3-ad15-ccac704f7998";

  it("Fails when userId is not provided", async () => {
    const usecase = new GetUserSiteEvaluationsUseCase(new InMemorySiteEvaluationQuery());

    // @ts-expect-error userId is required
    const result = await usecase.execute({ userId: undefined });
    assert.strictEqual(result.isFailure(), true);
    assert.strictEqual((result as FailureResult<"UserIdRequired">).getError(), "UserIdRequired");
  });

  it("returns every project of each site, newest first, with no compatibility evaluation", async () => {
    const siteEvaluations: SiteEvaluationDataView[] = [
      {
        siteId: "a8fd7736-5836-4172-9811-ca71555dbbcc",
        siteName: "Site 1",
        siteNature: "NATURAL_AREA",
        isExpressSite: false,
        siteCreatedBy: userId,
        siteCreationMode: "custom",
        reconversionProjects: [],
      },
      {
        siteId: "7915a3dc-6928-46c8-81f0-41c5c6dde8f3",
        siteName: "Site 2",
        siteNature: "FRICHE",
        isExpressSite: false,
        siteCreatedBy: userId,
        siteCreationMode: "custom",
        reconversionProjects: [
          {
            id: "78330779-017d-49b3-bb3e-8b5724aaf56f",
            name: "Newest project",
            projectType: "URBAN_PROJECT",
            isExpressProject: true,
          },
          {
            id: "b0f734d3-27f0-4876-a73a-637be27d12d2",
            name: "Third newest project",
            projectType: "PHOTOVOLTAIC_POWER_PLANT",
            isExpressProject: false,
          },
          {
            id: "0c4b8a43-1b0d-4d55-9a2e-6a1f0f3f7c21",
            name: "Second oldest project",
            projectType: "URBAN_PROJECT",
            isExpressProject: false,
          },
          {
            id: "e2a0f1c6-7d4b-4a6f-8b0e-3c9d2f1a5b47",
            name: "Oldest project",
            projectType: "PHOTOVOLTAIC_POWER_PLANT",
            isExpressProject: false,
          },
        ],
      },
    ];
    const evalutionQuery = new InMemorySiteEvaluationQuery(siteEvaluations);
    const evaluationSpy = mock.method(evalutionQuery, "getUserSiteEvaluations");
    const usecase = new GetUserSiteEvaluationsUseCase(evalutionQuery);

    const result = await usecase.execute({ userId });

    assert.strictEqual(result.isSuccess(), true);
    assert.deepStrictEqual((result as SuccessResult<UserSiteEvaluation[]>).getData(), [
      {
        siteId: "a8fd7736-5836-4172-9811-ca71555dbbcc",
        siteName: "Site 1",
        siteNature: "NATURAL_AREA",
        isExpressSite: false,
        reconversionProjects: [],
        isEditable: true,
        notEditableReason: null,
      },
      {
        siteId: "7915a3dc-6928-46c8-81f0-41c5c6dde8f3",
        siteName: "Site 2",
        siteNature: "FRICHE",
        isExpressSite: false,
        isEditable: false,
        notEditableReason: "ACTIVE_RECONVERSION_PROJECT",
        reconversionProjects: [
          {
            id: "78330779-017d-49b3-bb3e-8b5724aaf56f",
            name: "Newest project",
            projectType: "URBAN_PROJECT",
            isExpressProject: true,
          },
          {
            id: "b0f734d3-27f0-4876-a73a-637be27d12d2",
            name: "Third newest project",
            projectType: "PHOTOVOLTAIC_POWER_PLANT",
            isExpressProject: false,
          },
          {
            id: "0c4b8a43-1b0d-4d55-9a2e-6a1f0f3f7c21",
            name: "Second oldest project",
            projectType: "URBAN_PROJECT",
            isExpressProject: false,
          },
          {
            id: "e2a0f1c6-7d4b-4a6f-8b0e-3c9d2f1a5b47",
            name: "Oldest project",
            projectType: "PHOTOVOLTAIC_POWER_PLANT",
            isExpressProject: false,
          },
        ],
      },
    ] satisfies UserSiteEvaluation[]);
    assert.deepStrictEqual(evaluationSpy.mock.calls[0]?.arguments, [userId]);
  });

  it("marks a custom site with no active reconversion project as editable", async () => {
    const siteEvaluations: SiteEvaluationDataView[] = [
      {
        siteId: "a8fd7736-5836-4172-9811-ca71555dbbcc",
        siteName: "Editable site",
        siteNature: "NATURAL_AREA",
        isExpressSite: false,
        siteCreatedBy: userId,
        siteCreationMode: "custom",
        reconversionProjects: [],
      },
    ];
    const usecase = new GetUserSiteEvaluationsUseCase(
      new InMemorySiteEvaluationQuery(siteEvaluations),
    );

    const result = await usecase.execute({ userId });

    assert.strictEqual(result.isSuccess(), true);
    const [row] = (result as SuccessResult<UserSiteEvaluation[]>).getData();
    assert.strictEqual(row?.isEditable, true);
    assert.strictEqual(row?.notEditableReason, null);
  });

  it("marks a site with active reconversion projects as not editable", async () => {
    const siteEvaluations: SiteEvaluationDataView[] = [
      {
        siteId: "a8fd7736-5836-4172-9811-ca71555dbbcc",
        siteName: "Site with active projects",
        siteNature: "NATURAL_AREA",
        isExpressSite: false,
        siteCreatedBy: userId,
        siteCreationMode: "custom",
        reconversionProjects: [
          {
            id: "78330779-017d-49b3-bb3e-8b5724aaf56f",
            name: "Active project",
            projectType: "URBAN_PROJECT",
            isExpressProject: false,
          },
        ],
      },
    ];
    const usecase = new GetUserSiteEvaluationsUseCase(
      new InMemorySiteEvaluationQuery(siteEvaluations),
    );

    const result = await usecase.execute({ userId });

    assert.strictEqual(result.isSuccess(), true);
    const [row] = (result as SuccessResult<UserSiteEvaluation[]>).getData();
    assert.strictEqual(row?.isEditable, false);
    assert.strictEqual(row?.notEditableReason, "ACTIVE_RECONVERSION_PROJECT");
  });

  it("marks a csv-imported site as not editable even though it is not an express site", async () => {
    const siteEvaluations: SiteEvaluationDataView[] = [
      {
        siteId: "a8fd7736-5836-4172-9811-ca71555dbbcc",
        siteName: "Csv-imported site",
        siteNature: "NATURAL_AREA",
        isExpressSite: false,
        siteCreatedBy: userId,
        siteCreationMode: "csv-import",
        reconversionProjects: [],
      },
    ];
    const usecase = new GetUserSiteEvaluationsUseCase(
      new InMemorySiteEvaluationQuery(siteEvaluations),
    );

    const result = await usecase.execute({ userId });

    assert.strictEqual(result.isSuccess(), true);
    const [row] = (result as SuccessResult<UserSiteEvaluation[]>).getData();
    assert.strictEqual(row?.isExpressSite, false);
    assert.strictEqual(row?.isEditable, false);
    assert.strictEqual(row?.notEditableReason, "NOT_CUSTOM");
  });
});
