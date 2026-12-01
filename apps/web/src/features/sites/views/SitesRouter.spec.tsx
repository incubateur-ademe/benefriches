import { fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";

import { RouteProvider, routes } from "@/app/router";
import { createStore } from "@/app/store/store";
import { getTestAppDependencies } from "@/test/testAppDependencies";

import type { SiteView } from "../core/site.types";
import { InMemorySiteService } from "../infra/site-service/InMemorySiteService";
import SitesRouter from "./index";

function renderSiteEvaluatedProjectsPage(reconversionProjects: SiteView["reconversionProjects"]) {
  const siteService = new InMemorySiteService();
  siteService.setSiteView({ ...siteService.siteView, id: "site-1", reconversionProjects });
  const store = createStore(getTestAppDependencies({ siteService }));
  routes.siteEvaluatedProjects({ siteId: "site-1" }).replace();

  render(
    <Provider store={store}>
      <RouteProvider>
        <SitesRouter />
      </RouteProvider>
    </Provider>,
  );
}

const ECOQUARTIER = {
  id: "project-1",
  name: "Écoquartier",
  type: "URBAN_PROJECT",
  express: false,
} as const;

const DEMO_SOLAR_PLANT = {
  id: "project-2",
  name: "Centrale photovoltaïque",
  type: "PHOTOVOLTAIC_POWER_PLANT",
  express: true,
} as const;

describe("Site page, evaluated projects", () => {
  it("shows « Voir l'évaluation » on each project tile and « Modifier », returning to the site, on non-demo ones", async () => {
    renderSiteEvaluatedProjectsPage([ECOQUARTIER, DEMO_SOLAR_PLANT]);

    await screen.findByRole("heading", { name: "Projets évalués" });
    expect(
      screen
        .getAllByRole("link", { name: /^(Voir l'évaluation|Modifier le projet)/ })
        .map((link) => ({ name: link.textContent, href: link.getAttribute("href") })),
    ).toEqual([
      { name: "Voir l'évaluation du projet Écoquartier", href: "/mes-projets/project-1/apercu" },
      {
        name: "Modifier le projet Écoquartier",
        href: "/mes-projets/project-1/modifier?from=%22site%22",
      },
      {
        name: "Voir l'évaluation du projet Centrale photovoltaïque",
        href: "/mes-projets/project-2/apercu",
      },
    ]);
  });

  it('offers « Évaluer une variante » and « Supprimer » in the project tile\'s "•••" menu', async () => {
    renderSiteEvaluatedProjectsPage([ECOQUARTIER]);

    fireEvent.click(
      await screen.findByRole("button", { name: "Plus d'actions sur le projet Écoquartier" }),
    );

    expect(screen.getAllByRole("menuitem").map((item) => item.textContent)).toEqual([
      "Évaluer une variante du projet Écoquartier",
      "Supprimer le projet Écoquartier",
    ]);
  });
});
