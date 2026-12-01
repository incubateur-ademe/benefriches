import {
  expect,
  PROJECT_SITE_NAME,
  test,
  testWithProjects,
  testWithSites,
} from "./my-evaluations.fixtures";

test.describe("my Evaluations - Site List", () => {
  test("displays empty list for users with no evaluations", async ({ myEvaluationsPage }) => {
    await myEvaluationsPage.goto();

    await myEvaluationsPage.expectCurrentPage();
    await myEvaluationsPage.expectPageTitle();

    await myEvaluationsPage.expectEmptyList();

    await myEvaluationsPage.expectEvaluateFirstCustomSiteVisible();
    await myEvaluationsPage.expectEvaluateFirstExpressSiteVisible();
  });

  test("clicks on first custom site link leads to create custom site from", async ({
    myEvaluationsPage,
  }) => {
    await myEvaluationsPage.goto();

    await myEvaluationsPage.expectCurrentPage();
    await myEvaluationsPage.expectPageTitle();

    await myEvaluationsPage.clickEvaluateFirstCustomSiteLink();

    await expect(myEvaluationsPage.page).toHaveURL(
      (url) => url.pathname === "/creer-site-foncier/custom",
    );
    await expect(myEvaluationsPage.page).toHaveURL((url) => {
      const params = url.searchParams;
      return params.get("etape") === "introduction";
    });
    await expect(
      myEvaluationsPage.page.getByRole("heading", { name: "Tout commence sur un site." }),
    ).toBeVisible();
  });

  test("clicks on first demo site link leads to create demo site from", async ({
    myEvaluationsPage,
  }) => {
    await myEvaluationsPage.goto();

    await myEvaluationsPage.expectCurrentPage();
    await myEvaluationsPage.expectPageTitle();

    await myEvaluationsPage.clickEvaluateFirstExpressSiteLink();

    await expect(myEvaluationsPage.page).toHaveURL(
      (url) => url.pathname === "/creer-site-foncier/demo",
    );
    await expect(myEvaluationsPage.page).toHaveURL((url) => {
      const params = url.searchParams;
      return params.get("etape") === "demo-introduction";
    });
    await expect(
      myEvaluationsPage.page.getByRole("heading", {
        name: "Vous allez faire une évaluation demo d’impacts socio-économiques d’un projet sur un site.",
      }),
    ).toBeVisible();
  });

  testWithSites(
    "displays created sites for user with express and custom sites",
    async ({ myEvaluationsPage, testSites }) => {
      // testSites fixture creates the sites via API before the test runs
      void testSites;
      await myEvaluationsPage.goto();

      await myEvaluationsPage.expectCurrentPage();
      await myEvaluationsPage.expectPageTitle();

      await myEvaluationsPage.expectSitesListVisible();
      await myEvaluationsPage.expectEvaluateNewCustomSiteVisible();

      await myEvaluationsPage.expectSiteVisible("Friche ferroviaire de Segré");
      await myEvaluationsPage.expectSiteVisible("Friche ferroviaire de Blajan");
    },
  );

  testWithSites(
    "displays create new custom site button in header that leads to create-site custom form",
    async ({ myEvaluationsPage, testSites }) => {
      // testSites fixture creates the sites via API before the test runs
      void testSites;
      await myEvaluationsPage.goto();

      await myEvaluationsPage.expectCurrentPage();

      await myEvaluationsPage.expectEvaluateNewCustomSiteVisible();

      await myEvaluationsPage.clickEvaluateNewCustomSiteLink();

      await expect(myEvaluationsPage.page).toHaveURL(
        (url) => url.pathname === "/creer-site-foncier/custom",
      );
      await expect(myEvaluationsPage.page).toHaveURL((url) => {
        const params = url.searchParams;
        return params.get("etape") === "introduction";
      });
      await expect(
        myEvaluationsPage.page.getByRole("heading", { name: "Tout commence sur un site." }),
      ).toBeVisible();
    },
  );

  testWithProjects(
    "lists the site's projects as tiles, ending with the new-project tile",
    async ({ myEvaluationsPage, testProjects }) => {
      const [newerProject, olderProject] = testProjects;
      await myEvaluationsPage.goto();

      await myEvaluationsPage.expectProjectTilesOfSite(PROJECT_SITE_NAME, [
        newerProject!.name,
        olderProject!.name,
      ]);
      await myEvaluationsPage.expectNewProjectTileOfSite(PROJECT_SITE_NAME);
    },
  );

  testWithProjects(
    "opens a project's impacts from « Voir l'évaluation »",
    async ({ myEvaluationsPage, testProjects }) => {
      const [project] = testProjects;
      await myEvaluationsPage.goto();

      await myEvaluationsPage.clickViewEvaluationForProject(project!.name);

      await expect(myEvaluationsPage.page).toHaveURL(
        (url) => url.pathname === `/mes-projets/${project!.id}/apercu`,
      );
    },
  );

  testWithProjects(
    "evaluates a variant of a project from the tile menu",
    async ({ myEvaluationsPage, testProjects }) => {
      const [project] = testProjects;
      await myEvaluationsPage.goto();

      await myEvaluationsPage.openProjectActionsMenu(project!.name);
      await myEvaluationsPage.expectProjectActionsMenuItems([
        `Évaluer une variante du projet ${project!.name}`,
        `Supprimer le projet ${project!.name}`,
      ]);
      await myEvaluationsPage.page.keyboard.press("Escape");
      await myEvaluationsPage.clickEvaluateVariantForProject(project!.name);

      // the variant is a copy of the project, opened in the project update form
      await expect(myEvaluationsPage.page).toHaveURL(
        (url) =>
          /^\/mes-projets\/[^/]+\/modifier$/.test(url.pathname) &&
          !url.pathname.includes(project!.id),
      );
    },
  );

  testWithProjects(
    "deletes a project from the tile menu",
    async ({ myEvaluationsPage, testProjects }) => {
      const [deletedProject, keptProject] = testProjects;
      await myEvaluationsPage.goto();

      await myEvaluationsPage.deleteProject(deletedProject!.name);

      await myEvaluationsPage.expectProjectNotVisible(deletedProject!.name);
      await myEvaluationsPage.expectProjectTilesOfSite(PROJECT_SITE_NAME, [keptProject!.name]);
    },
  );
});
