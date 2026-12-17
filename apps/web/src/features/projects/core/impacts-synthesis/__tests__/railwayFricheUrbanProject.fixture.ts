import { computeEvaluation } from "./computeEvaluation";

// An urban project (housing, a local store and a public park) on a railway friche: the
// developer buys the site and pays for its development, nothing comes back to it, and the
// socio-economic impacts never compensate the cost of the operation.
export const railwayFricheUrbanProjectEvaluation = computeEvaluation({
  reconversionProject: {
    id: "5bd1c7cd-22e6-4c1c-8d50-41bca284ce05",
    name: "Quartier de la gare",
    relatedSiteId: "13958ec7-0468-4ecb-8217-0cc80a82b633",
    isExpressProject: false,
    involvesReinstatement: true,
    decontaminatedSoilSurface: 3000,
    reinstatementExpenses: [],
    reinstatementSchedule: { startDate: new Date("2025-01-01"), endDate: new Date("2026-12-31") },
    sitePurchaseTotalAmount: 162000,
    sitePurchasePropertyTransferDutiesAmount: 13668,
    financialAssistanceRevenues: [],
    yearlyProjectedExpenses: [],
    yearlyProjectedRevenues: [],
    operationsFirstYear: 2029,
    developmentPlan: {
      type: "URBAN_PROJECT",
      features: { buildingsFloorAreaDistribution: { RESIDENTIAL: 3000, LOCAL_STORE: 500 } },
      developerName: "Anjou Aménagement",
      developerStructureType: "company",
      installationCosts: [{ amount: 189999, purpose: "development_works" }],
      installationSchedule: { startDate: new Date("2027-01-01"), endDate: new Date("2028-12-31") },
    },
    soilsDistribution: [
      { soilType: "BUILDINGS", spaceCategory: "LIVING_AND_ACTIVITY_SPACE", surfaceArea: 2500 },
      { soilType: "IMPERMEABLE_SOILS", spaceCategory: "PUBLIC_SPACE", surfaceArea: 1500 },
      {
        soilType: "ARTIFICIAL_GRASS_OR_BUSHES_FILLED",
        spaceCategory: "PUBLIC_GREEN_SPACE",
        surfaceArea: 6000,
      },
    ],
  },
  relatedSite: {
    id: "13958ec7-0468-4ecb-8217-0cc80a82b633",
    name: "Friche ferroviaire de Segré",
    nature: "FRICHE",
    fricheActivity: "RAILWAY",
    isExpressSite: false,
    surfaceArea: 10000,
    soilsDistribution: { BUILDINGS: 5000, MINERAL_SOIL: 5000 },
    contaminatedSoilSurface: 3000,
    ownerName: "SNCF Réseau",
    ownerStructureType: "company",
    yearlyExpenses: [],
    yearlyIncomes: [],
  },
  city: {
    mteZonageAbc: "C",
    isRural: false,
    stats: {
      accuracy: "city",
      propertyValueMedianPricePerSquareMeters: 1800,
      population: 17000,
      surfaceAreaSquareMeters: 240000000,
      shareOfWorkTripsByPublicTransport: 2,
      annualRateOfPopulationChange: 0.2,
    },
  },
  siteAddress: { lat: 47.68, long: -0.87, label: "Segré-en-Anjou Bleu" },
  municipalityCapitalExpenditures: { amount: 6000000, referenceYear: "2025", accuracy: "city" },
});

export const {
  impacts: railwayFricheUrbanProjectImpacts,
  contextData: railwayFricheUrbanProjectContextData,
  developmentScore: railwayFricheUrbanProjectDevelopmentScore,
} = railwayFricheUrbanProjectEvaluation;
