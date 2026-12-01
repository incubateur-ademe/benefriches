import { expect, Locator, type Page } from "@playwright/test";

export class MyEvaluationsPage {
  readonly page: Page;
  readonly evaluateNewCustomSiteLink: Locator;
  readonly evaluateFirstCustomLink: Locator;
  readonly evaluateFirstDemoLink: Locator;

  constructor(page: Page) {
    this.page = page;
    this.evaluateNewCustomSiteLink = this.page.getByRole("link", {
      name: "Évaluer un nouveau site",
    });
    this.evaluateFirstCustomLink = this.page.getByRole("link", { name: "Évaluer mon site" });
    this.evaluateFirstDemoLink = this.page.getByRole("link", {
      name: "Évaluer un site et un projet démo",
    });
  }

  async goto(): Promise<void> {
    await this.page.goto("/mes-evaluations");
  }

  async expectCurrentPage(): Promise<void> {
    await expect(this.page).toHaveURL((url) => url.pathname === "/mes-evaluations");
  }

  async expectPageTitle(): Promise<void> {
    await expect(this.page.getByRole("heading", { name: "Mes évaluations" })).toBeVisible();
  }

  async expectSiteVisible(siteName: string): Promise<void> {
    await expect(this.page.getByRole("heading", { name: siteName, level: 2 })).toBeVisible();
  }

  async expectEmptyList(): Promise<void> {
    await expect(this.page.getByText("Vous n'avez pas encore d'évaluation.")).toBeVisible();
  }

  async expectEvaluateFirstCustomSiteVisible(): Promise<void> {
    await expect(this.page.getByRole("link", { name: "Évaluer mon site" })).toBeVisible();
  }

  async expectEvaluateFirstExpressSiteVisible(): Promise<void> {
    await expect(this.evaluateFirstDemoLink).toBeVisible();
  }

  async clickEvaluateFirstCustomSiteLink(): Promise<void> {
    await this.evaluateFirstCustomLink.click();
  }

  async clickEvaluateFirstExpressSiteLink(): Promise<void> {
    await this.evaluateFirstDemoLink.click();
  }

  async expectEvaluateNewCustomSiteVisible(): Promise<void> {
    await expect(this.evaluateNewCustomSiteLink).toBeVisible();
  }

  async clickEvaluateNewCustomSiteLink(): Promise<void> {
    await this.evaluateNewCustomSiteLink.click();
  }

  async expectSitesListVisible(): Promise<void> {
    // Check that at least one site card is present (by looking for site links)
    await expect(
      this.page.getByRole("link", { name: "Voir toutes les données du site" }).first(),
    ).toBeVisible();
  }

  async openSiteFeatures(siteName: string): Promise<void> {
    await this.siteEvaluationCard(siteName)
      .getByRole("link", { name: "Voir toutes les données du site" })
      .click();
  }

  async openFirstSiteFeatures(): Promise<void> {
    await this.page.getByRole("link", { name: "Voir toutes les données du site" }).first().click();
  }

  // --- Site card (SiteEvaluationCard.tsx) ---

  private siteEvaluationCard(siteName: string): Locator {
    return this.page.getByRole("article").filter({
      has: this.page.getByRole("heading", { name: siteName, level: 2 }),
    });
  }

  async openSiteActionsMenu(siteName: string): Promise<void> {
    await this.siteEvaluationCard(siteName)
      .getByRole("button", { name: `Plus d'actions sur le site ${siteName}` })
      .click();
  }

  // --- Project tiles (ProjectTile.tsx) ---

  // Each tile action names its project in its accessible label, so the locators need no
  // tile container.
  async expectProjectTilesOfSite(siteName: string, projectNames: string[]): Promise<void> {
    await expect(this.siteEvaluationCard(siteName).getByRole("heading", { level: 4 })).toHaveText(
      projectNames,
    );
  }

  async expectProjectNotVisible(projectName: string): Promise<void> {
    await expect(
      this.page.getByRole("heading", { name: projectName, level: 4, exact: true }),
    ).toHaveCount(0);
  }

  async expectNewProjectTileOfSite(siteName: string): Promise<void> {
    await expect(
      this.siteEvaluationCard(siteName).getByRole("link", {
        name: "Évaluer un nouveau projet sur ce site",
      }),
    ).toBeVisible();
  }

  async clickViewEvaluationForProject(projectName: string): Promise<void> {
    await this.page
      .getByRole("link", { name: `Voir l'évaluation du projet ${projectName}`, exact: true })
      .click();
  }

  async clickModifierForProject(projectName: string): Promise<void> {
    await this.page
      .getByRole("link", { name: `Modifier le projet ${projectName}`, exact: true })
      .click();
  }

  async openProjectActionsMenu(projectName: string): Promise<void> {
    await this.page
      .getByRole("button", { name: `Plus d'actions sur le projet ${projectName}`, exact: true })
      .click();
  }

  async expectProjectActionsMenuItems(items: string[]): Promise<void> {
    await expect(this.page.getByRole("menu").getByRole("menuitem")).toHaveText(items);
  }

  async clickEvaluateVariantForProject(projectName: string): Promise<void> {
    await this.openProjectActionsMenu(projectName);
    await this.page
      .getByRole("menuitem", { name: `Évaluer une variante du projet ${projectName}` })
      .click();
  }

  // « Supprimer » opens a DSFR modal through `aria-controls`: wait until DSFR has bound the
  // modals (see "Gotchas" in AGENTS.md) before clicking it.
  async deleteProject(projectName: string): Promise<void> {
    await this.page.locator("dialog[data-fr-js-modal]").first().waitFor({ state: "attached" });
    await this.openProjectActionsMenu(projectName);
    await this.page.getByRole("menuitem", { name: `Supprimer le projet ${projectName}` }).click();
    // The dialog title wraps the project name in no-break spaces: « Projet ».
    await this.page
      .getByRole("dialog", { name: /Voulez-vous vraiment supprimer le projet/ })
      .getByRole("button", { name: "Confirmer la suppression" })
      .click();
    const confirmation = this.page.getByRole("dialog", {
      name: new RegExp(`Votre projet «\\s${projectName}\\s» a été supprimé`),
    });
    await expect(confirmation).toBeVisible();
    await confirmation.getByRole("button", { name: "Fermer" }).click();
  }

  // NOTE: HeadlessUI v2's <MenuItems anchor="bottom end"> renders through a floating-ui portal,
  // so the open menu's items are no longer descendants of the site card. The menuitem locator
  // must not be scoped to the card container (see SiteFeaturesPage.ts's equivalent helper) —
  // only one menu can be open at a time, so an unscoped page-level locator is unambiguous.
  async clickModifierForSite(siteName: string): Promise<void> {
    await this.openSiteActionsMenu(siteName);
    await this.page.getByRole("menuitem", { name: "Modifier le site" }).click();
  }

  // The disabled action uses `aria-disabled` (not the native `disabled` attribute, which would
  // remove it from keyboard focus — see UpdateSiteMenuItem.tsx's doc comment) and renders its
  // reason as real, always-visible DOM text rather than a hover-only tooltip.
  async expectModifierDisabledForSite(
    siteName: string,
    reasonSubstring: string | RegExp,
  ): Promise<void> {
    await this.openSiteActionsMenu(siteName);
    const menuItem = this.page.getByRole("menuitem", { name: "Modifier le site" });
    await expect(menuItem).toHaveAttribute("aria-disabled", "true");
    await expect(menuItem).toContainText(reasonSubstring);
    // The disabled item's click handler only calls preventDefault() (see UpdateSiteMenuItem.tsx),
    // it never closes the menu, so it would otherwise stay open — covering/blocking whatever the
    // test interacts with next — until an explicit close.
    await this.page.keyboard.press("Escape");
  }
}
