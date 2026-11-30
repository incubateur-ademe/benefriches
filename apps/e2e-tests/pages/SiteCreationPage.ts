import { expect, type Page } from "@playwright/test";
import type {
  SiteNature,
  SoilType,
  FricheActivity,
  AgriculturalOperationActivity,
  NaturalAreaType,
} from "shared";
import { getLabelForAgriculturalOperationActivity, getLabelForNaturalAreaType } from "shared";

export type CreateMode = "express" | "custom";

// geo.api.gouv.fr is a live third-party service: leave it far more than the default 5 s.
const MUNICIPALITY_LOOKUP_TIMEOUT_MS = 20_000;

// Labels for friche activity (matching the form's FRICHE_ACTIVITY_OPTIONS)
// These include extra text in parentheses that the shared label functions don't have
const FRICHE_ACTIVITY_LABELS: Record<FricheActivity, string> = {
  INDUSTRY: "Friche industrielle (usine, mine, carrière...)",
  MILITARY: "Friche militaire",
  RAILWAY: "Friche ferroviaire (voies ferrées, gare...)",
  PORT: "Friche portuaire (ports, chantiers navals...)",
  AGRICULTURE: "Friche agricole",
  TIP_OR_RECYCLING_SITE: "Ancienne décharge ou site de recyclage",
  BUILDING: "Ancien bâtiment (public, commercial ou d'habitation)",
  OTHER: "Autre",
};

export class SiteCreationPage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async goto(): Promise<void> {
    await this.page.goto("/creer-site-foncier");
  }

  async expectIntroductionStep(): Promise<void> {
    await expect(
      this.page.getByRole("heading", { name: "Tout commence sur un site." }),
    ).toBeVisible();
  }

  async expectDemoIntroductionStep(): Promise<void> {
    await expect(
      this.page.getByRole("heading", {
        name: "Vous allez faire une évaluation demo d’impacts socio-économiques d’un projet sur un site",
      }),
    ).toBeVisible();
  }

  async expectStepTitle(title: string): Promise<void> {
    await expect(this.page.getByRole("heading", { name: title })).toBeVisible();
  }

  async clickStart(): Promise<void> {
    await this.page.getByRole("button", { name: "Commencer" }).click();
  }

  async selectIsFriche(value: "yes" | "no"): Promise<void> {
    const label = value === "yes" ? "Oui" : "Non";

    await this.page.getByRole("radio", { name: label }).check({ force: true });
    await this.submit();
  }

  async selectWhatToEvaluate(value: "compatibility" | "impacts"): Promise<void> {
    // This form uses checkbox cards with images
    const text =
      value === "compatibility" ? "La compatibilité de ma friche" : "Les impacts socio-économiques";
    await this.page.getByLabel(text).check({ force: true });

    await this.submit();
  }

  async selectSiteNature(nature: SiteNature): Promise<void> {
    const labels: Record<SiteNature, string> = {
      FRICHE: "Friche", // Not used, since friche is selected via isFriche=yes
      AGRICULTURAL_OPERATION: "Exploitation agricole",
      NATURAL_AREA: "Espace naturel",
      URBAN_ZONE: "Zone urbaine",
    };
    await this.page.getByLabel(labels[nature]).check({ force: true });

    await this.submit();
  }

  async expectImpactsIntroductionStep({
    showsAvoidedCosts,
  }: {
    showsAvoidedCosts: boolean;
  }): Promise<void> {
    await expect(
      this.page.getByRole("heading", { name: /Voilà ce que Bénéfriches va analyser pour vous/ }),
    ).toBeVisible();
    await expect(
      this.page.getByText("Les coûts évités grâce à la reconversion de la friche"),
    ).toHaveCount(showsAvoidedCosts ? 1 : 0);
  }

  async continueFromImpactsIntroduction(): Promise<void> {
    await this.page.getByRole("button", { name: "Suivant" }).click();
  }

  async expectMissingInformationStep(stepperLabel = "Espaces"): Promise<void> {
    await this.expectStepTitle("Il vous manque des infos ? Pas de panique !");
    await this.expectStepperCurrentStep(stepperLabel);
  }

  async selectCreateMode(mode: CreateMode): Promise<void> {
    const labels: Record<CreateMode, string> = {
      express: "Évaluer un site et un projet demo",
      custom: "Évaluer mon site",
    };
    await this.page.getByLabel(labels[mode]).check({ force: true });

    await this.submit();
  }

  async selectFricheActivity(activity: FricheActivity): Promise<void> {
    const label = FRICHE_ACTIVITY_LABELS[activity];
    await this.page.getByRole("radio", { name: label }).check({ force: true });
    await this.submit();
  }

  async selectAgriculturalActivity(activity: AgriculturalOperationActivity): Promise<void> {
    const label = getLabelForAgriculturalOperationActivity(activity);
    await this.page.getByRole("radio", { name: label }).check({ force: true });
    await this.submit();
  }

  async selectNaturalAreaType(type: NaturalAreaType): Promise<void> {
    const label = getLabelForNaturalAreaType(type);
    await this.page.getByLabel(label).first().check({ force: true });
    await this.submit();
  }

  async fillAddress(municipality: string): Promise<void> {
    // Accessible role is "combobox" (HeadlessUI's Combobox pattern), not "searchbox" — even
    // though the underlying native input is type="search".
    const searchInput = this.page.getByRole("combobox", {
      name: /Commune ou code postal|Adresse/i,
    });
    // Clear any text already in the field so pressSequentially replaces it instead of appending onto it
    await searchInput.clear();
    // Use pressSequentially instead of fill() to match how a real user types (fill() sets the
    // value in one go, bypassing the per-keystroke debounced search).
    await searchInput.pressSequentially(municipality, { delay: 50 });

    // Wait for autocomplete suggestions matching what was just typed, and select the first one.
    // Filtering by name (not just `.first()`) matters when this is the second `fillAddress` call
    // on the same field (see the update wizard's address-cascade spec): the previous search's
    // suggestions can still be visible in the DOM for a moment after the new text is typed, and
    // an unfiltered `.first()` would pick that stale option — silently re-selecting the old
    // municipality — before the debounced search for the new text has even resolved.
    // Match each word of the query rather than the whole string as one contiguous block: the BAN
    // API interleaves the postcode between street and commune (e.g. searching "Sendere Blajan"
    // returns an option labelled "Sendere 31350 Blajan"), so a single-block match would never fire.
    const words = municipality
      .trim()
      .split(/\s+/)
      .map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const matchingOption = this.page
      .getByRole("option", { name: new RegExp(words.join(".*"), "i") })
      .first();
    await matchingOption.waitFor({ state: "visible", timeout: 10000 });
    await matchingOption.click();

    await this.submit();
  }

  async fillSurfaceArea(area: number): Promise<void> {
    const input = this.page.getByRole("textbox", { name: "Superficie totale" });
    await input.fill(area.toString());
    await this.submit();
  }

  async expectCreationSuccess(siteName: string): Promise<void> {
    await expect(
      this.page.getByRole("heading", { name: `Le site « ${siteName} » est créé` }),
    ).toBeVisible();
  }

  async expectCreationSuccessWithDataInList(
    expectedDataList: [label: string, value: string][],
  ): Promise<void> {
    for (const [label, value] of expectedDataList) {
      await expect(
        this.page
          .locator("dl")
          .filter({ has: this.page.locator("dd", { hasText: label }) })
          .locator("dt"),
      ).toHaveText(value);
    }
  }

  async expectExpressCreationDisclaimer(): Promise<void> {
    await expect(
      this.page.getByRole("heading", { name: "Comment ont été affectées les" }),
    ).toBeVisible();
    await expect(
      this.page.getByText("Bénéfriches a automatiquement complété les caractéristiques"),
    ).toBeVisible();
  }

  async hideExpressCreationDisclaimer(): Promise<void> {
    await this.page.getByRole("checkbox", { name: "J'ai compris" }).check({ force: true });
    await this.page.getByRole("button", { name: "Masquer ce message" }).click();
    await expect(
      this.page.getByText("Bénéfriches a automatiquement complété les caractéristiques"),
    ).not.toBeVisible();
  }

  async expectCreateProjectLink() {
    await expect(
      this.page.getByRole("link", { name: "Évaluer un projet sur ce site" }),
    ).toBeVisible();
  }

  /**
   * Follows the "Évaluer un projet sur ce site" link from the creation result screen.
   * This is client-side (SPA) navigation on purpose: the wizard's navigation blocker only
   * intercepts in-app navigation, so a `page.goto` here would not exercise the same path.
   */
  async clickCreateProjectLink(): Promise<void> {
    await this.page.getByRole("link", { name: "Évaluer un projet sur ce site" }).click();
    await expect(this.page).toHaveURL(/\/creer-projet\?siteId=/);
  }

  async expectCreateDemoProjectLink() {
    await expect(
      this.page.getByRole("link", { name: "Évaluer un projet démo sur ce site" }),
    ).toBeVisible();
  }

  // --- Custom mode steps ---

  async goToNextStep(): Promise<void> {
    await this.page.getByRole("button", { name: "Suivant" }).click();
  }

  async selectSpacesKnowledge(value: "yes" | "no"): Promise<void> {
    const label =
      value === "yes"
        ? "Oui, je connais les types d'espaces"
        : "Non, je ne connais pas les types d'espaces";
    await this.page.getByRole("radio", { name: label }).check({ force: true });
    await this.submit();
  }

  async selectSpaces(soilTypes: SoilType[]): Promise<void> {
    const spaceLabelMapping: Record<SoilType, string> = {
      BUILDINGS: "Bâtiments",
      IMPERMEABLE_SOILS: "Aire bitumée, bétonnée ou pavée",
      MINERAL_SOIL: "Aire en gravier, semi-perméable ou sol nu",
      ARTIFICIAL_GRASS_OR_BUSHES_FILLED: "Pelouse et buissons",
      ARTIFICIAL_TREE_FILLED: "Espace arboré",
      PRAIRIE_GRASS: "Prairie herbacée",
      PRAIRIE_BUSHES: "Prairie arbustive",
      PRAIRIE_TREES: "Prairie arborée",
      CULTIVATION: "Culture",
      VINEYARD: "Vigne",
      ORCHARD: "Verger",
      FOREST_DECIDUOUS: "Forêt de feuillus",
      FOREST_CONIFER: "Forêt de conifères",
      FOREST_POPLAR: "Forêt de peupliers",
      FOREST_MIXED: "Forêt mixte",
      WET_LAND: "Zone humide",
      WATER: "Plan d'eau",
    };

    for (const soilType of soilTypes) {
      const label = spaceLabelMapping[soilType];

      // Soil types are organized in DSFR accordion groups where only one can be
      // expanded at a time. Always expand the containing accordion before clicking.
      await this.expandAccordionForSoilType(soilType);

      const textLocator = this.page.getByText(label, { exact: true });
      await textLocator.waitFor({ state: "visible", timeout: 5000 });

      // Click the label to toggle the checkbox (CheckboxCard uses controlled inputs
      // where .check() fails because React reconciliation resets native state)
      await textLocator.click();
    }
    await this.submit();
  }

  async selectSpacesDistributionKnowledge(value: "yes" | "no"): Promise<void> {
    const label =
      value === "yes"
        ? /Oui, je connais les superficies/
        : "Non, je ne connais pas les superficies";
    await this.page.getByRole("radio", { name: label }).check({ force: true });
    await this.submit();
  }

  async fillSpacesDistribution(distribution: Partial<Record<SoilType, number>>): Promise<void> {
    const soilLabelMapping: Record<SoilType, string> = {
      BUILDINGS: "Bâtiments",
      IMPERMEABLE_SOILS: "Sols imperméabilisés",
      MINERAL_SOIL: "Sols perméables minéraux",
      ARTIFICIAL_GRASS_OR_BUSHES_FILLED: "Sols enherbés et arbustifs",
      ARTIFICIAL_TREE_FILLED: "Sol arboré",
      PRAIRIE_GRASS: "Prairie herbacée",
      PRAIRIE_BUSHES: "Prairie arbustive",
      PRAIRIE_TREES: "Prairie arborée",
      CULTIVATION: "Culture",
      VINEYARD: "Vigne",
      ORCHARD: "Verger",
      FOREST_DECIDUOUS: "Forêt de feuillus",
      FOREST_CONIFER: "Forêt de conifères",
      FOREST_POPLAR: "Forêt de peupliers",
      FOREST_MIXED: "Forêt mixte",
      WET_LAND: "Zone humide",
      WATER: "Plan d'eau",
    };

    // Switch to m² input mode (defaults to %)
    await this.page.getByLabel("㎡").check({ force: true });

    for (const [soilType, area] of Object.entries(distribution) as [SoilType, number][]) {
      const label = soilLabelMapping[soilType];
      const input = this.page.getByRole("textbox", { name: label });
      await input.fill(area.toString());
    }
    await this.submit();
  }

  async selectSoilsContamination(value: "yes" | "no", contaminatedSurface?: number): Promise<void> {
    const label = value === "yes" ? "Oui" : "Non / Ne sait pas";
    await this.page.getByRole("radio", { name: label, exact: true }).check({ force: true });

    if (value === "yes" && contaminatedSurface !== undefined) {
      const input = this.page.getByLabel("Superficie polluée");
      await input.fill(contaminatedSurface.toString());
    }
    await this.submit();
  }

  async selectFricheAccidents(value: "yes" | "no"): Promise<void> {
    const label = value === "yes" ? "Oui" : "Non / Ne sait pas";
    await this.page.getByRole("radio", { name: label, exact: true }).check({ force: true });
    await this.submit();
  }

  /**
   * Waits for the live geo.api.gouv.fr lookup of the site's commune that the local-authority
   * steps (owner, tenant, operator, urban-zone manager) fire when they open. Until it resolves,
   * they show generic options ("Mairie") instead of the commune's ("Mairie de Blajan").
   *
   * Call it before the action that opens the first such step for a commune, and await it after:
   * a response that has already arrived can't be waited for. Later steps reuse the fetched data
   * and make no request.
   */
  waitForMunicipalityLookup(): Promise<void> {
    return this.page
      .waitForResponse(
        (response) => {
          const url = new URL(response.url());
          return url.hostname === "geo.api.gouv.fr" && /^\/communes\/[^/]+$/.test(url.pathname);
        },
        { timeout: MUNICIPALITY_LOOKUP_TIMEOUT_MS },
      )
      .then((response) => {
        expect(response.ok(), `geo.api.gouv.fr answered ${response.status()}`).toBe(true);
      });
  }

  async expectMunicipalityLocalAuthorityOption(name: string): Promise<void> {
    await expect(
      this.page
        .getByRole("combobox", { name: /type de collectivité/i })
        .locator("option[value='municipality']"),
    ).toHaveText(name);
  }

  async selectOwnerLocalAuthority(localAuthorityLabel: string): Promise<void> {
    await this.page.getByRole("radio", { name: "Une collectivité" }).check({ force: true });
    await this.page.getByLabel("Type de collectivité").selectOption({ label: localAuthorityLabel });
    await this.submit();
  }

  async selectIsFricheLeased(value: "yes" | "no"): Promise<void> {
    const label = value === "yes" ? "Oui" : "Non / Ne sait pas";
    await this.page.getByRole("radio", { name: label, exact: true }).check({ force: true });
    await this.submit();
  }

  async selectIsSiteOperated(value: "yes" | "no"): Promise<void> {
    const label = value === "yes" ? "Oui" : "Non / Ne sait pas";
    await this.page.getByRole("radio", { name: label, exact: true }).check({ force: true });
    await this.submit();
  }

  async selectOperatorAsSiteOwner(): Promise<void> {
    await this.page.getByRole("radio", { name: /propriétaire actuel/ }).check({ force: true });
    await this.submit();
  }

  async submitExpenses(): Promise<void> {
    // Expenses may be pre-filled (button says "Valider") or empty (button says "Passer")
    await this.page.getByRole("button", { name: /Valider|Passer/ }).click();
  }

  async submitIncome(): Promise<void> {
    // Income may be pre-filled (button says "Valider") or empty (button says "Passer")
    await this.page.getByRole("button", { name: /Valider|Passer/ }).click();
  }

  async expectGeneratedSiteName(name: string): Promise<void> {
    await expect(this.page.getByLabel("Nom du site")).toHaveValue(name);
  }

  async fillSiteNameAndDescription(name: string, description?: string): Promise<void> {
    await this.page.getByLabel("Nom du site").fill(name);
    if (description) {
      await this.page.getByLabel("Descriptif du site").fill(description);
    }
    await this.submit();
  }

  async expectFinalSummary(): Promise<void> {
    await expect(this.page.getByRole("heading", { name: "Récapitulatif du site" })).toBeVisible();
  }

  async createSite(): Promise<void> {
    await this.goToNextStep();
  }

  async expectStepperCurrentStep(label: string): Promise<void> {
    await expect(this.page.locator('[aria-current="step"]')).toContainText(label);
  }

  /**
   * Structural regression net: asserts the accessibility tree of the wizard's
   * <main> region against a committed YAML baseline. Scoped to <main> (rather
   * than the whole page) so unrelated sidebar/stepper/layout changes don't
   * churn baselines. Aria snapshots carry no platform suffix, so one baseline
   * serves both local (macOS) and CI (Ubuntu) runs.
   */
  async expectWizardAriaSnapshot(name: string): Promise<void> {
    await expect(this.page.getByRole("main")).toMatchAriaSnapshot({ name });
  }

  private async submit(): Promise<void> {
    await this.page.getByRole("button", { name: /Valider|Suivant/ }).click();
  }

  private static readonly SOIL_TYPE_ACCORDION_LABELS: Record<SoilType, RegExp> = {
    BUILDINGS: /Espaces minéraux/,
    IMPERMEABLE_SOILS: /Espaces minéraux/,
    MINERAL_SOIL: /Espaces minéraux/,
    ARTIFICIAL_GRASS_OR_BUSHES_FILLED: /végétalisés/,
    ARTIFICIAL_TREE_FILLED: /végétalisés/,
    PRAIRIE_GRASS: /Prairie naturelle/,
    PRAIRIE_BUSHES: /Prairie naturelle/,
    PRAIRIE_TREES: /Prairie naturelle/,
    CULTIVATION: /Espaces agricoles/,
    VINEYARD: /Espaces agricoles/,
    ORCHARD: /Espaces agricoles/,
    FOREST_DECIDUOUS: /^Forêt$/,
    FOREST_CONIFER: /^Forêt$/,
    FOREST_POPLAR: /^Forêt$/,
    FOREST_MIXED: /^Forêt$/,
    WET_LAND: /Autre espace/,
    WATER: /Autre espace/,
  };

  private async expandAccordionForSoilType(soilType: SoilType): Promise<void> {
    const pattern = SiteCreationPage.SOIL_TYPE_ACCORDION_LABELS[soilType];
    // DSFR accordion buttons are inside heading elements (h4)
    const button = this.page.locator("h4").getByRole("button", { name: pattern });
    if ((await button.getAttribute("aria-expanded")) !== "true") {
      await button.click();
    }
  }
}
