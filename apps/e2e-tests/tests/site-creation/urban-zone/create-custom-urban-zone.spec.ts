import { asSquareMeters } from "../../../fixtures/helpers/format.helpers";
import { test } from "../fixtures";

test.describe("site creation - urban zone - custom mode", () => {
  test("allows authenticated user to create an urban zone site with activity park manager", async ({
    myEvaluationsPage,
    siteCreationPage,
    siteFeaturesPage,
    urbanZoneSiteCreationPage,
  }) => {
    // Navigate to site creation page
    await siteCreationPage.goto();

    // Mode de création
    await siteCreationPage.selectCreateMode("custom");

    // Introduction step
    await siteCreationPage.expectIntroductionStep();
    await siteCreationPage.clickStart();

    // --- entry point ---
    await siteCreationPage.selectIsFriche("no");
    await siteCreationPage.selectSiteNature("URBAN_ZONE");

    await siteCreationPage.expectImpactsIntroductionStep({ showsAvoidedCosts: false });
    await siteCreationPage.continueFromImpactsIntroduction();

    await urbanZoneSiteCreationPage.selectUrbanZoneType("ECONOMIC_ACTIVITY_ZONE");
    await siteCreationPage.fillAddress("Chartres");
    await urbanZoneSiteCreationPage.goToNextStep(); // land parcels introduction
    await siteCreationPage.fillSurfaceArea(15_000);

    // --- land parcels ---
    await siteCreationPage.expectStepperCurrentStep("Surfaces foncières");
    await siteCreationPage.expectWizardAriaSnapshot(
      "urban-zone-custom-land-parcels-selection-step.aria.yml",
    );
    await urbanZoneSiteCreationPage.selectLandParcels([
      "COMMERCIAL_ACTIVITY_AREA",
      "PUBLIC_SPACES",
    ]);
    await urbanZoneSiteCreationPage.fillLandParcelsSurfaceDistribution({
      COMMERCIAL_ACTIVITY_AREA: 12_000,
      PUBLIC_SPACES: 3_000,
    });

    // --- soils ---
    await siteCreationPage.expectStepperCurrentStep("Sols et espaces");
    await urbanZoneSiteCreationPage.goToNextStep(); // soils and spaces introduction
    await siteCreationPage.expectMissingInformationStep("Sols et espaces");
    await siteCreationPage.goToNextStep();
    await siteCreationPage.expectWizardAriaSnapshot(
      "urban-zone-custom-soils-distribution-step.aria.yml",
    );
    await urbanZoneSiteCreationPage.fillSoilsDistributionForCurrentParcel({
      BUILDINGS: 8_000,
      IMPERMEABLE_SOILS: 4_000,
    });
    await urbanZoneSiteCreationPage.fillBuildingsFloorAreaForCurrentParcel(6_000);
    await urbanZoneSiteCreationPage.fillSoilsDistributionForCurrentParcel({
      MINERAL_SOIL: 2_000,
      ARTIFICIAL_GRASS_OR_BUSHES_FILLED: 1_000,
    });
    await siteCreationPage.expectStepTitle("Récapitulatif de l'occupation des sols");
    await urbanZoneSiteCreationPage.goToNextStep(); // soils summary
    await siteCreationPage.expectStepTitle("Stockage du carbone par les sols");
    await urbanZoneSiteCreationPage.goToNextStep(); // carbon storage

    // --- contamination ---
    await siteCreationPage.expectStepTitle("Les sols de la zone urbaine sont peut-être pollués.");
    await siteCreationPage.expectStepperCurrentStep("Pollution");
    await siteCreationPage.goToNextStep(); // contamination introduction
    await siteCreationPage.expectStepTitle("Les sols de la zone sont-ils pollués ?");
    await siteCreationPage.expectWizardAriaSnapshot(
      "urban-zone-custom-contamination-step.aria.yml",
    );
    await urbanZoneSiteCreationPage.selectSoilsContamination("yes", 3000);

    // --- management ---
    await siteCreationPage.expectStepTitle("Parlons de la gestion et de l'activité du site");
    await siteCreationPage.expectStepperCurrentStep("Gestion et activité");
    await siteCreationPage.goToNextStep(); // management introduction
    await siteCreationPage.expectStepTitle("Qui est le gestionnaire de la zone commerciale ?");
    await siteCreationPage.expectWizardAriaSnapshot(
      "urban-zone-manager-activity-park-step.aria.yml",
    );
    await urbanZoneSiteCreationPage.selectManager("activity_park_manager");
    await siteCreationPage.expectStepTitle(
      "Quelle est l'emprise foncière des locaux commerciaux vacants ou en friche ?",
    );
    await urbanZoneSiteCreationPage.fillVacantCommercialPremisesFootprint(500);
    await siteCreationPage.expectStepTitle(
      "Quelle est la surface de plancher des locaux commerciaux vacants ou en friche ?",
    );
    await urbanZoneSiteCreationPage.fillVacantCommercialPremisesFloorArea(1_000);
    await siteCreationPage.expectStepTitle(
      "Combien y a t-il d'emplois équivalents temps plein dans la zone d'activité commerciale ?",
    );
    await urbanZoneSiteCreationPage.fillFullTimeJobsEquivalent(10);

    // --- expenses and income ---
    await siteCreationPage.expectStepTitle(
      "Cette zone commerciale génère certainement des dépenses et des recettes.",
    );
    await siteCreationPage.expectStepperCurrentStep("Dépenses et recettes");
    await urbanZoneSiteCreationPage.goToNextStep(); // expenses introduction
    await siteCreationPage.expectStepTitle(
      "Dépenses annuelles liées à la gestion et la sécurisation des locaux commerciaux vacants ou en friche",
    );
    await urbanZoneSiteCreationPage.fillActivityParkManagerExpenses({
      vacantPremisesExpenses: { ownerMaintenance: 5_000, tenantRent: 2_000 },
      zoneManagementExpenses: { maintenance: 10_000 },
      zoneManagementIncome: { rent: 50_000 },
    });
    await siteCreationPage.expectStepTitle(
      "Récapitulatif des dépenses et recettes annuelles liées à la zone commerciale",
    );
    await urbanZoneSiteCreationPage.goToNextStep(); // expenses summary

    // --- naming ---
    await siteCreationPage.expectStepTitle("Quelle est l'identité de ce site ?");
    await siteCreationPage.expectStepperCurrentStep("Dénomination");
    await siteCreationPage.goToNextStep(); // naming introduction
    await siteCreationPage.expectStepTitle("Dénomination du site");
    await siteCreationPage.expectGeneratedSiteName("Zone d'activités économiques de Chartres");
    await urbanZoneSiteCreationPage.fillSiteNameAndDescription(
      "ZAE Chartres",
      "Zone d'activités économiques sur la commune de Chartres.",
    );

    // --- summary and creation ---
    await urbanZoneSiteCreationPage.expectFinalSummary();
    await urbanZoneSiteCreationPage.expectFinalSummaryManagerLabel(
      "Gestionnaire de parc d'activité",
    );
    await siteCreationPage.expectWizardAriaSnapshot(
      "urban-zone-manager-activity-park-final-summary-step.aria.yml",
    );
    await urbanZoneSiteCreationPage.createSite();
    await urbanZoneSiteCreationPage.expectCreationSuccess("ZAE Chartres");

    await myEvaluationsPage.goto();
    await myEvaluationsPage.expectCurrentPage();
    await myEvaluationsPage.expectSiteVisible("ZAE Chartres");
    await myEvaluationsPage.openSiteFeatures("ZAE Chartres");

    await siteFeaturesPage.expectCurrentPage();
    await siteFeaturesPage.expectSiteHeading("ZAE Chartres");
    await siteFeaturesPage.expectFeaturesDataLines([
      ["Nom du site", "ZAE Chartres"],
      ["Type de zone urbaine", "Zone d'activités économiques"],
      ["Adresse du site", "Chartres (28000)"],
      ["Gestionnaire", "Gestionnaire de parc d'activité"],
      ["Emprise foncière des locaux commerciaux vacants ou en friche", asSquareMeters(500)],
      ["Surface de plancher des locaux commerciaux vacants ou en friche", asSquareMeters(1_000)],
      ["Emplois équivalents temps plein", "10"],
      ["Bâtiments", asSquareMeters(8_000)],
      ["Sols imperméabilisés", asSquareMeters(4_000)],
      ["Sols perméables minéraux", asSquareMeters(2_000)],
      ["Sols enherbés et arbustifs", asSquareMeters(1_000)],
    ]);
  });

  test("allows authenticated user to create an urban zone site with no vacant premises", async ({
    myEvaluationsPage,
    siteCreationPage,
    siteFeaturesPage,
    urbanZoneSiteCreationPage,
  }) => {
    // Navigate to site creation page
    await siteCreationPage.goto();

    // Mode de création
    await siteCreationPage.selectCreateMode("custom");

    // Introduction step
    await siteCreationPage.expectIntroductionStep();
    await siteCreationPage.clickStart();

    // --- entry point ---
    await siteCreationPage.selectIsFriche("no");
    await siteCreationPage.selectSiteNature("URBAN_ZONE");

    await siteCreationPage.expectImpactsIntroductionStep({ showsAvoidedCosts: false });
    await siteCreationPage.continueFromImpactsIntroduction();

    await urbanZoneSiteCreationPage.selectUrbanZoneType("ECONOMIC_ACTIVITY_ZONE");
    await siteCreationPage.fillAddress("Chartres");
    await urbanZoneSiteCreationPage.goToNextStep(); // land parcels introduction
    await siteCreationPage.fillSurfaceArea(10_000);

    // --- land parcels ---
    // Note: single parcel → surface distribution step is auto-skipped (shortcut assigns 100% to the single parcel)
    await siteCreationPage.expectStepperCurrentStep("Surfaces foncières");
    await urbanZoneSiteCreationPage.selectLandParcels(["COMMERCIAL_ACTIVITY_AREA"]);

    // --- soils ---
    await siteCreationPage.expectStepperCurrentStep("Sols et espaces");
    await urbanZoneSiteCreationPage.goToNextStep(); // soils and spaces introduction
    await siteCreationPage.expectMissingInformationStep("Sols et espaces");
    await siteCreationPage.goToNextStep();
    await urbanZoneSiteCreationPage.fillSoilsDistributionForCurrentParcel({
      BUILDINGS: 5_000,
      IMPERMEABLE_SOILS: 5_000,
    });
    await urbanZoneSiteCreationPage.fillBuildingsFloorAreaForCurrentParcel(3_000);
    await urbanZoneSiteCreationPage.goToNextStep(); // soils summary
    await urbanZoneSiteCreationPage.goToNextStep(); // carbon storage

    // --- contamination ---
    await siteCreationPage.expectStepperCurrentStep("Pollution");
    await siteCreationPage.goToNextStep(); // contamination introduction
    await urbanZoneSiteCreationPage.selectSoilsContamination("no");

    // --- management (footprint = 0 → floor area step skipped) ---
    await siteCreationPage.expectStepperCurrentStep("Gestion et activité");
    await siteCreationPage.goToNextStep(); // management introduction
    await siteCreationPage.expectStepTitle("Qui est le gestionnaire de la zone commerciale ?");
    await siteCreationPage.expectWizardAriaSnapshot(
      "urban-zone-no-vacant-premises-manager-step.aria.yml",
    );
    await urbanZoneSiteCreationPage.selectManager("activity_park_manager");
    await siteCreationPage.expectStepTitle(
      "Quelle est l'emprise foncière des locaux commerciaux vacants ou en friche ?",
    );
    await urbanZoneSiteCreationPage.fillVacantCommercialPremisesFootprint(0);
    await siteCreationPage.expectStepTitle(
      "Combien y a t-il d'emplois équivalents temps plein dans la zone d'activité commerciale ?",
    );
    await urbanZoneSiteCreationPage.fillFullTimeJobsEquivalent(40);

    // --- expenses and income (vacant premises step skipped, zone management shown) ---
    await siteCreationPage.expectStepTitle(
      "Cette zone commerciale génère certainement des dépenses et des recettes.",
    );
    await siteCreationPage.expectStepperCurrentStep("Dépenses et recettes");
    await urbanZoneSiteCreationPage.goToNextStep(); // expenses introduction
    await siteCreationPage.expectStepTitle(
      "Dépenses annuelles liées à la gestion de la zone commerciale",
    );
    await urbanZoneSiteCreationPage.fillActivityParkManagerExpenses({
      zoneManagementExpenses: { maintenance: 8_000 },
      zoneManagementIncome: { rent: 40_000 },
    });
    await siteCreationPage.expectStepTitle(
      "Récapitulatif des dépenses et recettes annuelles liées à la zone commerciale",
    );
    await urbanZoneSiteCreationPage.goToNextStep(); // expenses summary

    // --- naming ---
    await siteCreationPage.expectStepTitle("Quelle est l'identité de ce site ?");
    await siteCreationPage.expectStepperCurrentStep("Dénomination");
    await siteCreationPage.goToNextStep(); // naming introduction
    await siteCreationPage.expectStepTitle("Dénomination du site");
    await urbanZoneSiteCreationPage.fillSiteNameAndDescription("ZAE Sans Vacants");

    // --- summary and creation ---
    await urbanZoneSiteCreationPage.expectFinalSummary();
    await urbanZoneSiteCreationPage.expectFinalSummaryManagerLabel(
      "Gestionnaire de parc d'activité",
    );
    await siteCreationPage.expectWizardAriaSnapshot(
      "urban-zone-no-vacant-premises-final-summary-step.aria.yml",
    );
    await urbanZoneSiteCreationPage.createSite();
    await urbanZoneSiteCreationPage.expectCreationSuccess("ZAE Sans Vacants");

    await myEvaluationsPage.goto();
    await myEvaluationsPage.expectCurrentPage();
    await myEvaluationsPage.expectSiteVisible("ZAE Sans Vacants");
    await myEvaluationsPage.openSiteFeatures("ZAE Sans Vacants");

    await siteFeaturesPage.expectCurrentPage();
    await siteFeaturesPage.expectSiteHeading("ZAE Sans Vacants");
    await siteFeaturesPage.expectFeaturesDataLines([
      ["Nom du site", "ZAE Sans Vacants"],
      ["Type de zone urbaine", "Zone d'activités économiques"],
      ["Adresse du site", "Chartres (28000)"],
      ["Gestionnaire", "Gestionnaire de parc d'activité"],
      ["Emplois équivalents temps plein", "40"],
      ["Bâtiments", asSquareMeters(5_000)],
      ["Sols imperméabilisés", asSquareMeters(5_000)],
    ]);
  });

  test("allows authenticated user to create an urban zone site with local authority manager", async ({
    myEvaluationsPage,
    siteCreationPage,
    siteFeaturesPage,
    urbanProjectCreationPage,
    urbanZoneSiteCreationPage,
  }) => {
    // Navigate to site creation page
    await siteCreationPage.goto();

    // Mode de création
    await siteCreationPage.selectCreateMode("custom");

    // Introduction step
    await siteCreationPage.expectIntroductionStep();
    await siteCreationPage.clickStart();

    // --- entry point ---
    await siteCreationPage.selectIsFriche("no");
    await siteCreationPage.selectSiteNature("URBAN_ZONE");

    await siteCreationPage.expectImpactsIntroductionStep({ showsAvoidedCosts: false });
    await siteCreationPage.continueFromImpactsIntroduction();

    await urbanZoneSiteCreationPage.selectUrbanZoneType("ECONOMIC_ACTIVITY_ZONE");
    await siteCreationPage.fillAddress("Chartres");
    await urbanZoneSiteCreationPage.goToNextStep(); // land parcels introduction
    await siteCreationPage.fillSurfaceArea(10_000);

    // --- land parcels ---
    // Note: single parcel → surface distribution step is auto-skipped (shortcut assigns 100% to the single parcel)
    await siteCreationPage.expectStepperCurrentStep("Surfaces foncières");
    await urbanZoneSiteCreationPage.selectLandParcels(["COMMERCIAL_ACTIVITY_AREA"]);

    // --- soils ---
    await siteCreationPage.expectStepperCurrentStep("Sols et espaces");
    await urbanZoneSiteCreationPage.goToNextStep(); // soils and spaces introduction
    await siteCreationPage.expectMissingInformationStep("Sols et espaces");
    await siteCreationPage.goToNextStep();
    await urbanZoneSiteCreationPage.fillSoilsDistributionForCurrentParcel({
      BUILDINGS: 5_000,
      IMPERMEABLE_SOILS: 5_000,
    });
    await urbanZoneSiteCreationPage.fillBuildingsFloorAreaForCurrentParcel(3_000);
    await urbanZoneSiteCreationPage.goToNextStep(); // soils summary
    await urbanZoneSiteCreationPage.goToNextStep(); // carbon storage

    // --- contamination ---
    await siteCreationPage.expectStepperCurrentStep("Pollution");
    await siteCreationPage.goToNextStep(); // contamination introduction
    await urbanZoneSiteCreationPage.selectSoilsContamination("no");

    // --- management ---
    await siteCreationPage.expectStepperCurrentStep("Gestion et activité");
    const municipalityLookup = siteCreationPage.waitForMunicipalityLookup();
    await siteCreationPage.goToNextStep(); // management introduction
    await siteCreationPage.expectStepTitle("Qui est le gestionnaire de la zone commerciale ?");
    await siteCreationPage.expectWizardAriaSnapshot(
      "urban-zone-manager-local-authority-step.aria.yml",
    );
    await municipalityLookup;
    await urbanZoneSiteCreationPage.selectManager("local_authority", "municipality");
    await siteCreationPage.expectStepTitle(
      "Quelle est l'emprise foncière des locaux commerciaux vacants ou en friche ?",
    );
    await urbanZoneSiteCreationPage.fillVacantCommercialPremisesFootprint(0);
    await siteCreationPage.expectStepTitle(
      "Combien y a t-il d'emplois équivalents temps plein dans la zone d'activité commerciale ?",
    );
    await urbanZoneSiteCreationPage.fillFullTimeJobsEquivalent(5);

    // --- expenses and income ---
    await siteCreationPage.expectStepTitle(
      "Cette zone commerciale génère certainement des dépenses et des recettes.",
    );
    await siteCreationPage.expectStepperCurrentStep("Dépenses et recettes");
    await urbanZoneSiteCreationPage.goToNextStep(); // expenses introduction
    await siteCreationPage.expectStepTitle(
      "Dépenses annuelles liées à la gestion de la zone commerciale",
    );
    await urbanZoneSiteCreationPage.fillLocalAuthorityExpenses({ maintenance: 3_000 });

    // --- naming ---
    await siteCreationPage.expectStepTitle("Quelle est l'identité de ce site ?");
    await siteCreationPage.expectStepperCurrentStep("Dénomination");
    await siteCreationPage.goToNextStep(); // naming introduction
    await siteCreationPage.expectStepTitle("Dénomination du site");
    await urbanZoneSiteCreationPage.fillSiteNameAndDescription("ZAE Collectivite");

    // --- summary and creation ---
    await urbanZoneSiteCreationPage.expectFinalSummary();
    await urbanZoneSiteCreationPage.expectFinalSummaryManagerLabel("Mairie de Chartres");
    await siteCreationPage.expectWizardAriaSnapshot(
      "urban-zone-manager-local-authority-final-summary-step.aria.yml",
    );
    await urbanZoneSiteCreationPage.createSite();
    await urbanZoneSiteCreationPage.expectCreationSuccess("ZAE Collectivite");

    // The link must actually take the user to project creation: the wizard's navigation blocker
    // used to swallow this first click and leave the user on the result screen.
    await siteCreationPage.clickCreateProjectLink();
    await urbanProjectCreationPage.expectStepTitle("A quelle phase du projet êtes-vous");

    await myEvaluationsPage.goto();
    await myEvaluationsPage.expectCurrentPage();
    await myEvaluationsPage.expectSiteVisible("ZAE Collectivite");
    await myEvaluationsPage.openSiteFeatures("ZAE Collectivite");

    await siteFeaturesPage.expectCurrentPage();
    await siteFeaturesPage.expectSiteHeading("ZAE Collectivite");
    await siteFeaturesPage.expectFeaturesDataLines([
      ["Nom du site", "ZAE Collectivite"],
      ["Type de zone urbaine", "Zone d'activités économiques"],
      ["Adresse du site", "Chartres (28000)"],
      ["Gestionnaire", "Mairie de Chartres"],
      ["Emplois équivalents temps plein", "5"],
      ["Bâtiments", asSquareMeters(5_000)],
      ["Sols imperméabilisés", asSquareMeters(5_000)],
    ]);
  });
});
