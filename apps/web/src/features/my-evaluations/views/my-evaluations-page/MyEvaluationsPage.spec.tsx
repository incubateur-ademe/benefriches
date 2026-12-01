import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { Provider } from "react-redux";

import { RouteProvider } from "@/app/router";
import { createStore, type AppDependencies, type RootState } from "@/app/store/store";
import { InMemoryDuplicateProjectService } from "@/shared/infrastructure/duplicate-project-service/InMemoryDuplicateProjectService";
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

const ECOQUARTIER = {
  id: "project-1",
  name: "Écoquartier",
  projectType: "URBAN_PROJECT",
  isDemoProject: false,
} as const;

const DEMO_SOLAR_PLANT = {
  id: "project-2",
  name: "Centrale photovoltaïque",
  projectType: "PHOTOVOLTAIC_POWER_PLANT",
  isDemoProject: true,
} as const;

function buildSiteEvaluation(
  reconversionProjects: UserSiteEvaluation["reconversionProjects"],
  site: Partial<UserSiteEvaluation> = {},
): UserSiteEvaluation {
  return {
    siteId: "site-1",
    siteName: "Friche de Coutances",
    siteNature: "FRICHE",
    isDemoSite: false,
    isEditable: true,
    notEditableReason: null,
    reconversionProjects,
    ...site,
  };
}

function renderMyEvaluationsPage(
  siteEvaluations: UserSiteEvaluation[],
  depsOverride: Partial<AppDependencies> = {},
) {
  const store = createStore(
    getTestAppDependencies({
      siteEvaluationService: new InMemorySiteEvaluationService(siteEvaluations),
      ...depsOverride,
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

async function renderLoadedMyEvaluationsPage(
  siteEvaluations: UserSiteEvaluation[],
  depsOverride: Partial<AppDependencies> = {},
) {
  renderMyEvaluationsPage(siteEvaluations, depsOverride);
  await waitFor(() => {
    expect(screen.getAllByRole("heading", { level: 2 }).length).toBeGreaterThan(1);
  });
}

function getProjectsSection(siteName: string) {
  const siteCard = screen
    .getAllByRole("article")
    .find((article) => within(article).queryByRole("heading", { level: 2, name: siteName }));
  return within(siteCard!).getByRole("region", { name: "Projets évalués" });
}

describe("MyEvaluationsPage", () => {
  describe("page header", () => {
    it("links « Évaluer un nouveau site » to the custom site creation", async () => {
      await renderLoadedMyEvaluationsPage([buildSiteEvaluation([ECOQUARTIER])]);

      expect(screen.getByRole("link", { name: "Évaluer un nouveau site" })).toHaveAttribute(
        "href",
        "/creer-site-foncier/custom",
      );
    });

    it("offers « Évaluer un site démo » in its menu", async () => {
      await renderLoadedMyEvaluationsPage([buildSiteEvaluation([ECOQUARTIER])]);

      fireEvent.click(screen.getByRole("button", { name: "Voir plus d'options" }));

      expect(
        screen.getAllByRole("menuitem").map((item) => ({
          name: item.textContent,
          href: item.getAttribute("href"),
        })),
      ).toEqual([{ name: "Évaluer un site démo", href: "/creer-site-foncier/demo" }]);
    });
  });

  describe("empty state", () => {
    it("offers to evaluate my site and to evaluate a demo site and project", async () => {
      renderMyEvaluationsPage([]);

      await waitFor(() => {
        expect(screen.getByText("Vous n'avez pas encore d'évaluation.")).toBeInTheDocument();
      });
      expect(
        screen.getAllByRole("link").map((link) => ({
          name: link.textContent,
          href: link.getAttribute("href"),
        })),
      ).toEqual([
        {
          name: "Évaluer mon siteAnalyse des impacts socio-économiques",
          href: "/creer-site-foncier/custom",
        },
        {
          name: "Évaluer un site et un projet démoDécouverte de l’outil en 30 secondes",
          href: "/creer-site-foncier/demo",
        },
      ]);
    });
  });

  describe("site card", () => {
    it("shows the site name as a heading linking to the site page", async () => {
      await renderLoadedMyEvaluationsPage([buildSiteEvaluation([])]);

      const siteHeading = screen.getByRole("heading", { level: 2, name: "Friche de Coutances" });
      expect(
        within(siteHeading).getByRole("link", { name: "Friche de Coutances" }),
      ).toHaveAttribute("href", "/sites/site-1/suivi-du-site");
    });

    it("links « Voir toutes les données du site » to the site features", async () => {
      await renderLoadedMyEvaluationsPage([buildSiteEvaluation([])]);

      expect(screen.getByRole("link", { name: "Voir toutes les données du site" })).toHaveAttribute(
        "href",
        "/sites/site-1/caracteristiques",
      );
    });

    it("shows the « Site démo » badge only on a demo site", async () => {
      await renderLoadedMyEvaluationsPage(
        [
          buildSiteEvaluation([], { siteId: "site-1", siteName: "Site démo de Blajan" }),
          buildSiteEvaluation([], { siteId: "site-2", siteName: "Friche de Segré" }),
        ].map((site, index) => ({ ...site, isDemoSite: index === 0 })),
      );

      const [demoSiteCard, customSiteCard] = screen.getAllByRole("article");
      expect(within(demoSiteCard!).getByText("Site démo")).toBeInTheDocument();
      expect(within(customSiteCard!).queryByText("Site démo")).not.toBeInTheDocument();
    });

    it("offers to update and to delete the site in the site menu", async () => {
      await renderLoadedMyEvaluationsPage([buildSiteEvaluation([])]);

      fireEvent.click(
        screen.getByRole("button", { name: "Plus d'actions sur le site Friche de Coutances" }),
      );

      expect(
        screen.getAllByRole("menuitem").map((item) => ({
          name: item.textContent,
          href: item.getAttribute("href"),
        })),
      ).toEqual([
        { name: "Modifier le site", href: "/sites/site-1/modifier?from=%22evaluations%22" },
        { name: "Supprimer le site", href: null },
      ]);
    });

    it("shows « Modifier le site » disabled with its reason when the site cannot be modified", async () => {
      await renderLoadedMyEvaluationsPage([
        buildSiteEvaluation([], { isEditable: false, notEditableReason: "NOT_CUSTOM" }),
      ]);

      fireEvent.click(
        screen.getByRole("button", { name: "Plus d'actions sur le site Friche de Coutances" }),
      );

      const updateMenuItem = screen.getByRole("menuitem", { name: /Modifier le site/ });
      expect(updateMenuItem).toHaveAttribute("aria-disabled", "true");
      expect(
        screen.getByText("Ce site n'a pas été créé manuellement et ne peut pas être modifié ici."),
      ).toBeInTheDocument();
    });

    it("shows no compatibility result chart", async () => {
      await renderLoadedMyEvaluationsPage([buildSiteEvaluation([ECOQUARTIER])]);

      expect(
        screen.queryByRole("heading", { name: "Résultat de compatibilité" }),
      ).not.toBeInTheDocument();
    });
  });

  describe("evaluated projects", () => {
    it("shows every project of a site, including a 4th one, then the new-project tile", async () => {
      await renderLoadedMyEvaluationsPage([
        buildSiteEvaluation([
          { id: "p-4", name: "Projet 4", projectType: "URBAN_PROJECT", isDemoProject: false },
          { id: "p-3", name: "Projet 3", projectType: "URBAN_PROJECT", isDemoProject: false },
          { id: "p-2", name: "Projet 2", projectType: "URBAN_PROJECT", isDemoProject: false },
          { id: "p-1", name: "Projet 1", projectType: "URBAN_PROJECT", isDemoProject: false },
        ]),
      ]);

      const projectsSection = getProjectsSection("Friche de Coutances");
      expect(
        within(projectsSection)
          .getAllByRole("listitem")
          .map((item) => within(item).queryByRole("heading", { level: 4 })?.textContent ?? null),
      ).toEqual(["Projet 4", "Projet 3", "Projet 2", "Projet 1", null]);
      expect(within(projectsSection).queryByText(/autres? projets?/)).not.toBeInTheDocument();
    });

    it("ends each site's project list with the new-project tile of that site", async () => {
      await renderLoadedMyEvaluationsPage([
        buildSiteEvaluation([ECOQUARTIER], { siteId: "site-1", siteName: "Friche de Coutances" }),
        buildSiteEvaluation([], { siteId: "site-2", siteName: "Friche de Segré" }),
      ]);

      for (const [siteName, siteId] of [
        ["Friche de Coutances", "site-1"],
        ["Friche de Segré", "site-2"],
      ] as const) {
        const lastTile = within(getProjectsSection(siteName)).getAllByRole("listitem").at(-1)!;
        expect(
          within(lastTile).getByRole("link", { name: "Évaluer un nouveau projet sur ce site" }),
        ).toHaveAttribute("href", `/creer-projet?siteId=${siteId}`);
      }
    });

    it("shows only the new-project tile, linking to project creation on the site, when the site has no project", async () => {
      await renderLoadedMyEvaluationsPage([
        buildSiteEvaluation([ECOQUARTIER], { siteId: "site-1", siteName: "Friche de Coutances" }),
        buildSiteEvaluation([], { siteId: "site-2", siteName: "Friche de Segré" }),
      ]);

      const projectsSection = getProjectsSection("Friche de Segré");
      expect(
        within(projectsSection)
          .getAllByRole("listitem")
          .map((item) => item.textContent),
      ).toEqual(["Évaluer un nouveau projet sur ce site"]);
      expect(
        within(projectsSection).getByRole("link", {
          name: "Évaluer un nouveau projet sur ce site",
        }),
      ).toHaveAttribute("href", "/creer-projet?siteId=site-2");
    });

    it("shows the project-type pictogram of each project", async () => {
      await renderLoadedMyEvaluationsPage([buildSiteEvaluation([ECOQUARTIER, DEMO_SOLAR_PLANT])]);

      expect(
        within(getProjectsSection("Friche de Coutances"))
          .getAllByRole("img")
          .map((img) => ({ alt: img.getAttribute("alt"), src: img.getAttribute("src") })),
      ).toEqual([
        { alt: "Projet urbain", src: "/img/pictograms/development-plans/urban-project.svg" },
        {
          alt: "Centrale photovoltaïque",
          src: "/img/pictograms/development-plans/renewable-energy-production.svg",
        },
      ]);
    });

    it("shows the « Projet démo » badge only on a demo project", async () => {
      await renderLoadedMyEvaluationsPage([buildSiteEvaluation([ECOQUARTIER, DEMO_SOLAR_PLANT])]);

      const [customProjectTile, demoProjectTile] = within(
        getProjectsSection("Friche de Coutances"),
      ).getAllByRole("listitem");
      expect(within(customProjectTile!).queryByText("Projet démo")).not.toBeInTheDocument();
      expect(within(demoProjectTile!).getByText("Projet démo")).toBeInTheDocument();
    });

    it("shows « Voir l'évaluation » and « Modifier » on each project tile", async () => {
      await renderLoadedMyEvaluationsPage([
        buildSiteEvaluation([
          ECOQUARTIER,
          {
            id: "project-3",
            name: "Parc solaire",
            projectType: "PHOTOVOLTAIC_POWER_PLANT",
            isDemoProject: false,
          },
        ]),
      ]);

      expect(
        screen
          .getAllByRole("link", { name: /^(Voir l'évaluation|Modifier le projet)/ })
          .map((link) => ({ name: link.textContent, href: link.getAttribute("href") })),
      ).toEqual([
        { name: "Voir l'évaluation du projet Écoquartier", href: "/mes-projets/project-1/apercu" },
        {
          name: "Modifier le projet Écoquartier",
          href: "/mes-projets/project-1/modifier?from=%22evaluations%22",
        },
        { name: "Voir l'évaluation du projet Parc solaire", href: "/mes-projets/project-3/apercu" },
        {
          name: "Modifier le projet Parc solaire",
          href: "/mes-projets/project-3/modifier?from=%22evaluations%22",
        },
      ]);
    });

    it("shows « Voir l'évaluation » but no « Modifier » on a demo project", async () => {
      await renderLoadedMyEvaluationsPage([buildSiteEvaluation([DEMO_SOLAR_PLANT])]);

      expect(
        screen.getByRole("link", { name: "Voir l'évaluation du projet Centrale photovoltaïque" }),
      ).toBeInTheDocument();
      expect(screen.queryByRole("link", { name: /Modifier le projet/ })).not.toBeInTheDocument();
    });

    it("opens a project menu with « Évaluer une variante » and « Supprimer »", async () => {
      await renderLoadedMyEvaluationsPage([buildSiteEvaluation([ECOQUARTIER])]);

      fireEvent.click(
        screen.getByRole("button", { name: "Plus d'actions sur le projet Écoquartier" }),
      );

      expect(screen.getAllByRole("menuitem").map((item) => item.textContent)).toEqual([
        "Évaluer une variante du projet Écoquartier",
        "Supprimer le projet Écoquartier",
      ]);
    });

    it("offers no « Évaluer une variante » in the menu of a demo project", async () => {
      await renderLoadedMyEvaluationsPage([buildSiteEvaluation([DEMO_SOLAR_PLANT])]);

      fireEvent.click(
        screen.getByRole("button", {
          name: "Plus d'actions sur le projet Centrale photovoltaïque",
        }),
      );

      expect(screen.getAllByRole("menuitem").map((item) => item.textContent)).toEqual([
        "Supprimer le projet Centrale photovoltaïque",
      ]);
    });

    it("duplicates the project from « Évaluer une variante » and opens the variant's update flow", async () => {
      window.history.replaceState(null, "", "/mes-evaluations");
      const duplicateProjectService = new InMemoryDuplicateProjectService();
      await renderLoadedMyEvaluationsPage([buildSiteEvaluation([ECOQUARTIER])], {
        duplicateProjectService,
      });

      fireEvent.click(
        screen.getByRole("button", { name: "Plus d'actions sur le projet Écoquartier" }),
      );
      fireEvent.click(
        screen.getByRole("menuitem", { name: "Évaluer une variante du projet Écoquartier" }),
      );

      await waitFor(() => {
        expect(duplicateProjectService._duplications).toHaveLength(1);
      });
      const [duplication] = duplicateProjectService._duplications;
      expect(duplication).toEqual({
        reconversionProjectId: "project-1",
        newProjectId: expect.any(String),
      });
      await waitFor(() => {
        expect(window.location.pathname).toEqual(
          `/mes-projets/${duplication!.newProjectId}/modifier`,
        );
      });
    });

    it("shows an error message in the project tile when « Évaluer une variante » fails", async () => {
      await renderLoadedMyEvaluationsPage(
        [
          buildSiteEvaluation([
            ECOQUARTIER,
            {
              id: "project-3",
              name: "Parc solaire",
              projectType: "PHOTOVOLTAIC_POWER_PLANT",
              isDemoProject: false,
            },
          ]),
        ],
        { duplicateProjectService: new InMemoryDuplicateProjectService(true) },
      );

      fireEvent.click(
        screen.getByRole("button", { name: "Plus d'actions sur le projet Écoquartier" }),
      );
      fireEvent.click(
        screen.getByRole("menuitem", { name: "Évaluer une variante du projet Écoquartier" }),
      );

      const [ecoquartierTile, solarParkTile] = within(
        getProjectsSection("Friche de Coutances"),
      ).getAllByRole("listitem");
      expect(await within(ecoquartierTile!).findByRole("alert")).toHaveTextContent(
        "La variante du projet n'a pas pu être créée. Veuillez réessayer.",
      );
      expect(within(solarParkTile!).queryByRole("alert")).not.toBeInTheDocument();
    });

    it("opens the archive-project dialog of the project from « Supprimer »", async () => {
      await renderLoadedMyEvaluationsPage([buildSiteEvaluation([ECOQUARTIER])]);

      fireEvent.click(
        screen.getByRole("button", { name: "Plus d'actions sur le projet Écoquartier" }),
      );

      // DSFR opens the modal that the clicked control names in `aria-controls`
      const controlledDialogId = screen
        .getByRole("menuitem", { name: "Supprimer le projet Écoquartier" })
        .getAttribute("aria-controls");
      const controlledDialog = screen
        .getAllByRole("dialog", { hidden: true })
        .find((dialog) => dialog.id === controlledDialogId);
      expect(controlledDialog).toHaveTextContent(
        "Voulez-vous vraiment supprimer le projet « Écoquartier » ?",
      );
    });

    for (const key of ["Enter", " "]) {
      it(`opens the project menu with the « ${key === " " ? "Space" : key} » key`, async () => {
        await renderLoadedMyEvaluationsPage([buildSiteEvaluation([ECOQUARTIER])]);

        fireEvent.keyDown(
          screen.getByRole("button", { name: "Plus d'actions sur le projet Écoquartier" }),
          { key },
        );

        expect(screen.getByRole("menu")).toBeInTheDocument();
      });
    }

    it("closes the project menu with Escape and gives focus back to its button", async () => {
      await renderLoadedMyEvaluationsPage([buildSiteEvaluation([ECOQUARTIER])]);
      const menuButton = screen.getByRole("button", {
        name: "Plus d'actions sur le projet Écoquartier",
      });
      fireEvent.keyDown(menuButton, { key: "Enter" });

      fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });

      await waitFor(() => {
        expect(screen.queryByRole("menu")).not.toBeInTheDocument();
      });
      expect(document.activeElement).toBe(menuButton);
    });
  });
});
