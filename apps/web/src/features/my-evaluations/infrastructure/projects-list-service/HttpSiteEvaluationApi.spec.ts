import { afterEach, describe, expect, it, vi } from "vitest";

import { createStore } from "@/app/store/store";
import { getTestAppDependencies } from "@/test/testAppDependencies";

import { fetchUserSiteEvaluations } from "../../application/evaluationsList.actions";
import { HttpSiteEvaluationApi } from "./HttpSiteEvaluationApi";

describe("HttpSiteEvaluationApi", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("loads the site evaluations when the API response matches the expected shape", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve(
          Response.json([
            {
              siteId: "site-1",
              siteName: "Friche de Blajan",
              siteNature: "FRICHE",
              isDemoSite: false,
              isEditable: true,
              notEditableReason: null,
              reconversionProjects: [
                {
                  id: "project-1",
                  name: "Écoquartier",
                  projectType: "URBAN_PROJECT",
                  isDemoProject: false,
                },
              ],
            },
          ]),
        ),
      ),
    );
    const store = createStore(
      getTestAppDependencies({ siteEvaluationService: new HttpSiteEvaluationApi() }),
    );

    await store.dispatch(fetchUserSiteEvaluations());

    expect(store.getState().evaluationsList).toEqual({
      loadingState: "success",
      siteEvaluations: [
        {
          siteId: "site-1",
          siteName: "Friche de Blajan",
          siteNature: "FRICHE",
          isDemoSite: false,
          isEditable: true,
          notEditableReason: null,
          reconversionProjects: [
            {
              id: "project-1",
              name: "Écoquartier",
              projectType: "URBAN_PROJECT",
              isDemoProject: false,
            },
          ],
        },
      ],
    });
  });

  it("ends in the error loading state when the API response does not match the expected shape", async () => {
    // the pre-BEN-113 shape: projects as { total, lastProjects } instead of a plain list
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve(
          Response.json([
            {
              siteId: "site-1",
              siteName: "Friche de Blajan",
              siteNature: "FRICHE",
              isDemoSite: false,
              isEditable: true,
              notEditableReason: null,
              reconversionProjects: {
                total: 1,
                lastProjects: [
                  {
                    id: "project-1",
                    name: "Écoquartier",
                    projectType: "URBAN_PROJECT",
                    isDemoProject: false,
                  },
                ],
              },
            },
          ]),
        ),
      ),
    );
    const store = createStore(
      getTestAppDependencies({ siteEvaluationService: new HttpSiteEvaluationApi() }),
    );

    await store.dispatch(fetchUserSiteEvaluations());

    expect(store.getState().evaluationsList).toEqual({
      loadingState: "error",
      siteEvaluations: [],
    });
  });
});
