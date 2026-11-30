import { render, screen, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";

import { RouteProvider } from "@/app/router";
import { createStore, type RootState } from "@/app/store/store";
import { getTestAppDependencies } from "@/test/testAppDependencies";

import type { UserSiteEvaluation } from "../../core/types";
import { InMemorySiteEvaluationService } from "../../infrastructure/projects-list-service/InMemorySiteEvaluationsService";
import MyEvaluationsPageContainer from "./index";

const currentUser = {
  currentUser: {
    id: "user-1",
    email: "user@example.com",
    firstName: "John",
    lastName: "Doe",
    structureType: "local_authority",
    structureActivity: "municipality",
    isAdmin: false,
  },
  currentUserState: "authenticated",
  createUserState: "idle",
} satisfies RootState["currentUser"];

const projects = [
  { id: "p1", name: "Projet 1", projectType: "URBAN_PROJECT", isExpressProject: false },
  { id: "p2", name: "Projet 2", projectType: "PHOTOVOLTAIC_POWER_PLANT", isExpressProject: false },
  { id: "p3", name: "Projet 3", projectType: "URBAN_PROJECT", isExpressProject: true },
  { id: "p4", name: "Projet 4", projectType: "URBAN_PROJECT", isExpressProject: false },
  { id: "p5", name: "Projet 5", projectType: "PHOTOVOLTAIC_POWER_PLANT", isExpressProject: false },
] as const;

function buildSiteEvaluation(
  reconversionProjects: UserSiteEvaluation["reconversionProjects"],
): UserSiteEvaluation {
  return {
    siteId: "site-1",
    siteName: "Mon site",
    siteNature: "FRICHE",
    isExpressSite: false,
    isEditable: false,
    notEditableReason: "ACTIVE_RECONVERSION_PROJECT",
    reconversionProjects,
  };
}

function renderMyEvaluationsPage(siteEvaluations: UserSiteEvaluation[]) {
  const store = createStore(
    getTestAppDependencies({
      siteEvaluationService: new InMemorySiteEvaluationService(siteEvaluations),
    }),
    { currentUser },
  );
  render(
    <Provider store={store}>
      <RouteProvider>
        <MyEvaluationsPageContainer />
      </RouteProvider>
    </Provider>,
  );
}

describe("MyEvaluationsPage", () => {
  it("shows every project of a site, including a 4th one", async () => {
    renderMyEvaluationsPage([buildSiteEvaluation(projects.slice(0, 4))]);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Mon site" })).toBeInTheDocument();
    });
    expect(
      screen
        .getAllByRole("heading", { name: /^Évaluation de « / })
        .map((heading) => heading.getAttribute("aria-label")),
    ).toEqual([
      "Évaluation de « Projet 1 » sur « Mon site »",
      "Évaluation de « Projet 2 » sur « Mon site »",
      "Évaluation de « Projet 3 » sur « Mon site »",
      "Évaluation de « Projet 4 » sur « Mon site »",
    ]);
  });

  it("shows no tile counting the other projects of a site", async () => {
    renderMyEvaluationsPage([buildSiteEvaluation([...projects])]);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Mon site" })).toBeInTheDocument();
    });
    expect(screen.queryByText(/autres? projets?/)).not.toBeInTheDocument();
  });

  it("shows no compatibility result chart", async () => {
    renderMyEvaluationsPage([buildSiteEvaluation(projects.slice(0, 1))]);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Mon site" })).toBeInTheDocument();
    });
    expect(
      screen.queryByRole("heading", { name: "Résultat de compatibilité" }),
    ).not.toBeInTheDocument();
  });
});
