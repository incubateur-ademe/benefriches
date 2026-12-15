import { asSquareMeters } from "../../../fixtures/helpers/format.helpers";
import { test } from "../fixtures";

test.describe("site creation - friche - custom mode", () => {
  test("allows authenticated user to create a friche site via custom mode", async ({
    myEvaluationsPage,
    siteCreationPage,
    siteFeaturesPage,
    urbanProjectCreationPage,
  }) => {
    await siteCreationPage.goto();

    await siteCreationPage.selectCreateMode("custom");

    await siteCreationPage.expectIntroductionStep();
    await siteCreationPage.clickStart();

    await siteCreationPage.selectIsFriche("yes");
    await siteCreationPage.selectWhatToEvaluate("impacts");

    await siteCreationPage.expectImpactsIntroductionStep({ showsAvoidedCosts: true });
    await siteCreationPage.continueFromImpactsIntroduction();

    await siteCreationPage.expectStepTitle("De quel type de friche s'agit-il ?");
    await siteCreationPage.expectStepperCurrentStep("Introduction");
    await siteCreationPage.expectWizardAriaSnapshot("friche-custom-activity-step.aria.yml");
    await siteCreationPage.selectFricheActivity("INDUSTRY");

    await siteCreationPage.expectStepTitle("Où est située la friche ?");
    await siteCreationPage.expectStepperCurrentStep("Adresse");
    await siteCreationPage.expectWizardAriaSnapshot("friche-custom-address-step.aria.yml");
    await siteCreationPage.fillAddress("Sendere Blajan");

    await siteCreationPage.expectStepTitle(
      "Parlons d'abord des espaces qui existent actuellement sur la friche.",
    );
    await siteCreationPage.expectStepperCurrentStep("Espaces");
    await siteCreationPage.goToNextStep();

    await siteCreationPage.expectMissingInformationStep();
    await siteCreationPage.goToNextStep();

    await siteCreationPage.expectStepTitle("Quelle est la superficie totale de la friche ?");
    await siteCreationPage.expectStepperCurrentStep("Espaces");
    await siteCreationPage.fillSurfaceArea(10_000);

    await siteCreationPage.expectStepTitle(
      "Connaissez-vous les types d'espaces présents sur la friche ?",
    );
    await siteCreationPage.expectStepperCurrentStep("Espaces");
    await siteCreationPage.selectSpacesKnowledge("yes");

    await siteCreationPage.expectStepTitle("Quels types d'espaces y a-t-il sur la friche ?");
    await siteCreationPage.expectStepperCurrentStep("Espaces");
    await siteCreationPage.expectWizardAriaSnapshot("friche-custom-spaces-selection-step.aria.yml");
    await siteCreationPage.selectSpaces([
      "BUILDINGS",
      "IMPERMEABLE_SOILS",
      "MINERAL_SOIL",
      "ARTIFICIAL_GRASS_OR_BUSHES_FILLED",
    ]);

    await siteCreationPage.expectStepTitle(
      "Connaissez-vous les superficies des différents espaces de la friche ?",
    );
    await siteCreationPage.expectStepperCurrentStep("Espaces");
    await siteCreationPage.selectSpacesDistributionKnowledge("yes");

    await siteCreationPage.expectStepTitle("Quelle superficie font les différents espaces ?");
    await siteCreationPage.expectStepperCurrentStep("Espaces");
    await siteCreationPage.expectWizardAriaSnapshot(
      "friche-custom-spaces-distribution-step.aria.yml",
    );
    await siteCreationPage.fillSpacesDistribution({
      BUILDINGS: 3000,
      IMPERMEABLE_SOILS: 2000,
      MINERAL_SOIL: 3000,
      ARTIFICIAL_GRASS_OR_BUSHES_FILLED: 2000,
    });

    await siteCreationPage.expectStepTitle("Récapitulatif de l'occupation des sols");
    await siteCreationPage.expectStepperCurrentStep("Espaces");
    await siteCreationPage.goToNextStep();

    await siteCreationPage.expectStepTitle("Stockage du carbone par les sols");
    await siteCreationPage.expectStepperCurrentStep("Espaces");
    await siteCreationPage.goToNextStep();

    await siteCreationPage.expectStepTitle("La friche est peut-être polluée.");
    await siteCreationPage.expectStepperCurrentStep("Pollution et accidents");
    await siteCreationPage.goToNextStep();

    await siteCreationPage.expectStepTitle("Les sols de la friche sont-ils pollués ?");
    await siteCreationPage.expectStepperCurrentStep("Pollution et accidents");
    await siteCreationPage.expectWizardAriaSnapshot(
      "friche-custom-soils-contamination-step.aria.yml",
    );
    await siteCreationPage.selectSoilsContamination("yes", 5000);

    await siteCreationPage.expectStepTitle("Des accidents peuvent survenir sur la friche");
    await siteCreationPage.expectStepperCurrentStep("Pollution et accidents");
    await siteCreationPage.goToNextStep();

    await siteCreationPage.expectStepTitle(
      "Y a-t-il eu des accidents sur la friche ces 5 dernières années ?",
    );
    await siteCreationPage.expectStepperCurrentStep("Pollution et accidents");
    await siteCreationPage.selectFricheAccidents("no");

    await siteCreationPage.expectStepTitle("Un ou plusieurs acteurs sont liés à la friche");
    await siteCreationPage.expectStepperCurrentStep("Gestion du site");
    await siteCreationPage.goToNextStep();

    await siteCreationPage.expectStepTitle("Qui est le propriétaire actuel de la friche");
    await siteCreationPage.expectStepperCurrentStep("Gestion du site");
    await siteCreationPage.expectWizardAriaSnapshot("friche-custom-owner-step.aria.yml");
    await siteCreationPage.selectOwnerLocalAuthority("Mairie de Blajan");

    await siteCreationPage.expectStepTitle("La friche est-elle encore louée ?");
    await siteCreationPage.expectStepperCurrentStep("Gestion du site");
    await siteCreationPage.selectIsFricheLeased("no");

    await siteCreationPage.expectStepTitle("La friche engendre des dépenses");
    await siteCreationPage.expectStepperCurrentStep("Gestion du site");
    await siteCreationPage.goToNextStep();

    await siteCreationPage.expectStepTitle("Dépenses annuelles liées à la friche");
    await siteCreationPage.expectStepperCurrentStep("Gestion du site");
    await siteCreationPage.activateSuggestedValuesSwitch();
    await siteCreationPage.submitExpenses();

    await siteCreationPage.expectStepTitle(
      "Récapitulatif des dépenses annuelles liées à la friche",
    );
    await siteCreationPage.expectStepperCurrentStep("Gestion du site");
    await siteCreationPage.goToNextStep();

    await siteCreationPage.expectStepTitle("Quelle est l'identité de ce site ?");
    await siteCreationPage.expectStepperCurrentStep("Dénomination");
    await siteCreationPage.goToNextStep();

    await siteCreationPage.expectStepTitle("Dénomination du site");
    await siteCreationPage.expectStepperCurrentStep("Dénomination");
    await siteCreationPage.fillSiteNameAndDescription("Friche industrielle de Blajan");

    await siteCreationPage.expectStepperCurrentStep("Récapitulatif");
    await siteCreationPage.expectFinalSummary();
    await siteCreationPage.expectWizardAriaSnapshot("friche-custom-final-summary-step.aria.yml");

    await siteCreationPage.expectCreationSuccessWithDataInList([
      ["Superficie totale du site", asSquareMeters(10_000)],
      ["Superficie polluée", asSquareMeters(5_000)],
      ["Propriétaire actuel", "Mairie de Blajan"],
      ["Type de friche", "Friche industrielle"],
      ["Nom du site", "Friche industrielle de Blajan"],
    ]);

    await siteCreationPage.createSite();

    await siteCreationPage.expectCreationSuccess("Friche industrielle de Blajan");
    await siteCreationPage.expectCreateProjectLink();

    // The link must actually take the user to project creation: the wizard's navigation blocker
    // used to swallow this first click and leave the user on the result screen.
    await siteCreationPage.clickCreateProjectLink();
    await urbanProjectCreationPage.expectStepTitle("A quelle phase du projet êtes-vous");

    await myEvaluationsPage.goto();
    await myEvaluationsPage.expectCurrentPage();
    await myEvaluationsPage.openSiteFeatures("Friche industrielle de Blajan");

    await siteFeaturesPage.expectCurrentPage();
    await siteFeaturesPage.expectSiteHeading("Friche industrielle de Blajan");
    await siteFeaturesPage.expectFeaturesDataLines([
      ["Nom du site", "Friche industrielle de Blajan"],
      ["Type de friche", "Friche industrielle"],
      ["Propriétaire actuel", "Mairie de Blajan"],
      ["Superficie polluée", asSquareMeters(5_000)],
      ["Accidents survenus sur le site depuis 5 ans", "Aucun"],
      ["Bâtiments", asSquareMeters(3_000)],
      ["Sols imperméabilisés", asSquareMeters(2_000)],
      ["Sols perméables minéraux", asSquareMeters(3_000)],
      ["Sols enherbés et arbustifs", asSquareMeters(2_000)],
    ]);
  });
});
