import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { Provider } from "react-redux";

import { RouteProvider } from "@/app/router";
import { createStore } from "@/app/store/store";
import { getTestAppDependencies } from "@/test/testAppDependencies";

import type { UserSiteEvaluation } from "../../core/types";
import SiteEvaluationCard from "./SiteEvaluationCard";

function renderSiteCard(siteEvaluation: UserSiteEvaluation) {
  const store = createStore(getTestAppDependencies());
  const Wrapper = ({ children }: PropsWithChildren) => (
    <Provider store={store}>
      <RouteProvider>{children}</RouteProvider>
    </Provider>
  );
  return render(
    <SiteEvaluationCard
      siteEvaluation={siteEvaluation}
      onProjectArchived={() => {}}
      onSiteArchived={() => {}}
    />,
    { wrapper: Wrapper },
  );
}

const buildSiteEvaluation = (
  reconversionProjects: UserSiteEvaluation["reconversionProjects"],
  site: Partial<UserSiteEvaluation> = {},
): UserSiteEvaluation => ({
  siteId: "site-1",
  siteName: "Friche de Coutances",
  siteNature: "FRICHE",
  isExpressSite: false,
  isEditable: true,
  notEditableReason: null,
  reconversionProjects,
  ...site,
});

const ECOQUARTIER = {
  id: "project-1",
  name: "Écoquartier",
  projectType: "URBAN_PROJECT",
  isExpressProject: false,
} as const;

const DEMO_SOLAR_PLANT = {
  id: "project-2",
  name: "Centrale photovoltaïque",
  projectType: "PHOTOVOLTAIC_POWER_PLANT",
  isExpressProject: true,
} as const;

describe("SiteEvaluationCard", () => {
  describe("header", () => {
    it("shows the site name as a heading linking to the site page, and links to all the site data", () => {
      renderSiteCard(buildSiteEvaluation([]));

      const siteHeading = screen.getByRole("heading", { level: 2, name: "Friche de Coutances" });
      expect(
        within(siteHeading).getByRole("link", { name: "Friche de Coutances" }),
      ).toHaveAttribute("href", "/sites/site-1/suivi-du-site");
      expect(screen.getByRole("link", { name: /Voir toutes les données du site/ })).toHaveAttribute(
        "href",
        "/sites/site-1/caracteristiques",
      );
    });

    it("shows the « Site démo » badge on a demo site", () => {
      renderSiteCard(buildSiteEvaluation([], { isExpressSite: true }));

      expect(screen.getByText("Site démo")).toBeInTheDocument();
    });

    it("shows no « Site démo » badge on a custom site", () => {
      renderSiteCard(buildSiteEvaluation([], { isExpressSite: false }));

      expect(screen.queryByText("Site démo")).not.toBeInTheDocument();
    });

    it("offers to update and to delete the site in the site menu", () => {
      renderSiteCard(buildSiteEvaluation([]));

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
  });

  describe("evaluated projects", () => {
    it("lists every project of the site, then the new-project tile", () => {
      renderSiteCard(
        buildSiteEvaluation([
          { id: "p-4", name: "Projet 4", projectType: "URBAN_PROJECT", isExpressProject: false },
          { id: "p-3", name: "Projet 3", projectType: "URBAN_PROJECT", isExpressProject: false },
          { id: "p-2", name: "Projet 2", projectType: "URBAN_PROJECT", isExpressProject: false },
          { id: "p-1", name: "Projet 1", projectType: "URBAN_PROJECT", isExpressProject: false },
        ]),
      );

      const projectsSection = screen.getByRole("region", { name: "Projets évalués" });
      expect(
        within(projectsSection)
          .getAllByRole("listitem")
          .map((item) => item.textContent),
      ).toEqual([
        expect.stringContaining("Projet 4"),
        expect.stringContaining("Projet 3"),
        expect.stringContaining("Projet 2"),
        expect.stringContaining("Projet 1"),
        "Évaluer un nouveau projet sur ce site",
      ]);
    });

    it("shows only the new-project tile, linking to project creation on the site, when the site has no project", () => {
      renderSiteCard(buildSiteEvaluation([]));

      const projectsSection = screen.getByRole("region", { name: "Projets évalués" });
      expect(
        within(projectsSection)
          .getAllByRole("listitem")
          .map((item) => item.textContent),
      ).toEqual(["Évaluer un nouveau projet sur ce site"]);
      expect(
        screen.getByRole("link", { name: "Évaluer un nouveau projet sur ce site" }),
      ).toHaveAttribute("href", "/creer-projet?siteId=site-1");
    });
  });

  describe("project tile", () => {
    it("shows the project-type pictogram and the project name as a heading", () => {
      renderSiteCard(buildSiteEvaluation([ECOQUARTIER, DEMO_SOLAR_PLANT]));

      expect(
        screen.getAllByRole("heading", { level: 4 }).map((heading) => heading.textContent),
      ).toEqual(["Écoquartier", "Centrale photovoltaïque"]);
      expect(
        screen.getAllByRole("img").map((img) => ({
          alt: img.getAttribute("alt"),
          src: img.getAttribute("src"),
        })),
      ).toEqual([
        { alt: "Projet urbain", src: "/img/pictograms/development-plans/urban-project.svg" },
        {
          alt: "Centrale photovoltaïque",
          src: "/img/pictograms/development-plans/renewable-energy-production.svg",
        },
      ]);
    });

    it("shows the « Projet démo » badge only on a demo project", () => {
      renderSiteCard(buildSiteEvaluation([ECOQUARTIER, DEMO_SOLAR_PLANT]));

      const [customProjectTile, demoProjectTile] = within(
        screen.getByRole("region", { name: "Projets évalués" }),
      ).getAllByRole("listitem");
      expect(within(customProjectTile!).queryByText("Projet démo")).not.toBeInTheDocument();
      expect(within(demoProjectTile!).getByText("Projet démo")).toBeInTheDocument();
    });

    it("links « Voir l'évaluation » to the project impacts, naming the project", () => {
      renderSiteCard(buildSiteEvaluation([ECOQUARTIER]));

      expect(
        screen.getByRole("link", { name: "Voir l'évaluation du projet Écoquartier" }),
      ).toHaveAttribute("href", "/mes-projets/project-1/apercu");
    });

    it("links « Modifier » to the project update, naming the project", () => {
      renderSiteCard(buildSiteEvaluation([ECOQUARTIER]));

      expect(screen.getByRole("link", { name: "Modifier le projet Écoquartier" })).toHaveAttribute(
        "href",
        "/mes-projets/project-1/modifier?from=%22evaluations%22",
      );
    });

    it("offers no « Modifier » on a demo project", () => {
      renderSiteCard(buildSiteEvaluation([DEMO_SOLAR_PLANT]));

      expect(screen.queryByRole("link", { name: /Modifier le projet/ })).not.toBeInTheDocument();
    });

    it("opens a menu with « Évaluer une variante » and « Supprimer », naming the project", () => {
      renderSiteCard(buildSiteEvaluation([ECOQUARTIER]));

      fireEvent.click(
        screen.getByRole("button", { name: "Plus d'actions sur le projet Écoquartier" }),
      );

      expect(screen.getAllByRole("menuitem").map((item) => item.textContent)).toEqual([
        "Évaluer une variante du projet Écoquartier",
        "Supprimer le projet Écoquartier",
      ]);
    });

    it("offers no « Évaluer une variante » on a demo project", () => {
      renderSiteCard(buildSiteEvaluation([DEMO_SOLAR_PLANT]));

      fireEvent.click(
        screen.getByRole("button", {
          name: "Plus d'actions sur le projet Centrale photovoltaïque",
        }),
      );

      expect(screen.getAllByRole("menuitem").map((item) => item.textContent)).toEqual([
        "Supprimer le projet Centrale photovoltaïque",
      ]);
    });

    it("opens the archive-project dialog of the project from « Supprimer »", () => {
      renderSiteCard(buildSiteEvaluation([ECOQUARTIER]));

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
      it(`opens the project menu with the « ${key === " " ? "Space" : key} » key`, () => {
        renderSiteCard(buildSiteEvaluation([ECOQUARTIER]));

        fireEvent.keyDown(
          screen.getByRole("button", { name: "Plus d'actions sur le projet Écoquartier" }),
          { key },
        );

        expect(screen.getByRole("menu")).toBeInTheDocument();
      });
    }

    it("closes the project menu with Escape and gives focus back to its button", async () => {
      renderSiteCard(buildSiteEvaluation([ECOQUARTIER]));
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
