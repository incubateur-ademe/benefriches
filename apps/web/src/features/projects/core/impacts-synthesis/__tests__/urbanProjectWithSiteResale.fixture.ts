import { computeEvaluation } from "./computeEvaluation";

// An urban project on farmland by a developer that buys the site, develops it and sells it
// again: the economic balance has both a site purchase and a site resale.
export const urbanProjectWithSiteResaleEvaluation = computeEvaluation({
  reconversionProject: {
    id: "bf8a7d1d-a9d2-4a66-b2bc-3b8d682f9932",
    name: "Lotissement des Champs",
    relatedSiteId: "f590f643-cd9a-4187-8973-f90e9f1998c8",
    isExpressProject: false,
    involvesReinstatement: false,
    reinstatementExpenses: [],
    sitePurchaseTotalAmount: 200000,
    sitePurchasePropertyTransferDutiesAmount: 11600,
    siteResaleSellingPrice: 1500000,
    siteResaleExpectedPropertyTransferDutiesAmount: 87000,
    financialAssistanceRevenues: [],
    yearlyProjectedExpenses: [],
    yearlyProjectedRevenues: [],
    operationsFirstYear: 2027,
    futureSiteOwnerName: "Copropriété des Champs",
    futureSiteOwnerStructureType: "company",
    developmentPlan: {
      type: "URBAN_PROJECT",
      features: { buildingsFloorAreaDistribution: { RESIDENTIAL: 7000, LOCAL_STORE: 500 } },
      developerName: "Promoteur des Champs",
      developerStructureType: "company",
      installationCosts: [
        { amount: 90000, purpose: "technical_studies" },
        { amount: 810000, purpose: "development_works" },
      ],
      installationSchedule: { startDate: new Date("2025-06-17"), endDate: new Date("2026-06-17") },
    },
    soilsDistribution: [
      { soilType: "BUILDINGS", spaceCategory: "LIVING_AND_ACTIVITY_SPACE", surfaceArea: 4000 },
      {
        soilType: "ARTIFICIAL_GRASS_OR_BUSHES_FILLED",
        spaceCategory: "LIVING_AND_ACTIVITY_SPACE",
        surfaceArea: 5000,
      },
      { soilType: "IMPERMEABLE_SOILS", spaceCategory: "PUBLIC_SPACE", surfaceArea: 3000 },
      {
        soilType: "ARTIFICIAL_GRASS_OR_BUSHES_FILLED",
        spaceCategory: "PUBLIC_GREEN_SPACE",
        surfaceArea: 2000,
      },
    ],
  },
  relatedSite: {
    id: "f590f643-cd9a-4187-8973-f90e9f1998c8",
    name: "Exploitation des Champs",
    nature: "AGRICULTURAL_OPERATION",
    agriculturalOperationActivity: "CEREALS_AND_OILSEEDS_CULTIVATION",
    isSiteOperated: true,
    isExpressSite: false,
    surfaceArea: 14000,
    soilsDistribution: { CULTIVATION: 12000, PRAIRIE_GRASS: 2000 },
    contaminatedSoilSurface: 0,
    ownerName: "GAEC des Champs",
    ownerStructureType: "company",
    yearlyExpenses: [{ amount: 20000, bearer: "owner", purpose: "otherOperationsCosts" }],
    yearlyIncomes: [{ amount: 60000, source: "operations" }],
  },
  city: {
    mteZonageAbc: "B",
    isRural: false,
    stats: {
      accuracy: "city",
      propertyValueMedianPricePerSquareMeters: 2500,
      population: 50000,
      surfaceAreaSquareMeters: 5000000,
      shareOfWorkTripsByPublicTransport: 4.8,
      annualRateOfPopulationChange: 0.5,
    },
  },
  siteAddress: { lat: 47.47, long: -0.55, label: "Angers" },
  municipalityCapitalExpenditures: { amount: 12800000, referenceYear: "2025", accuracy: "city" },
});
