import { computeEvaluation } from "./computeEvaluation";

// A photovoltaic power plant on an industrial friche: the installation is paid once, then the
// operator earns more than it spends every year, so the economic balance moves over time and
// ends positive.
export const photovoltaicProjectOnFricheEvaluation = computeEvaluation({
  reconversionProject: {
    id: "1b521325-ee61-40fb-8462-e01669ac767b",
    name: "Centrale solaire des Forges",
    relatedSiteId: "68382abb-3a81-45e6-8af4-913767a28141",
    isExpressProject: false,
    involvesReinstatement: false,
    reinstatementExpenses: [],
    financialAssistanceRevenues: [],
    yearlyProjectedExpenses: [{ amount: 30000, purpose: "maintenance" }],
    yearlyProjectedRevenues: [{ amount: 130000, source: "operations" }],
    operationsFirstYear: 2027,
    futureOperatorName: "SolarCo",
    futureOperatorStructureType: "company",
    developmentPlan: {
      type: "PHOTOVOLTAIC_POWER_PLANT",
      features: {
        electricalPowerKWc: 1500,
        surfaceArea: 12000,
        expectedAnnualProduction: 1800,
        contractDuration: 30,
      },
      developerName: "SolarCo",
      developerStructureType: "company",
      installationCosts: [{ amount: 1000000, purpose: "installation_works" }],
      installationSchedule: { startDate: new Date("2025-06-17"), endDate: new Date("2026-06-17") },
    },
    soilsDistribution: [
      { soilType: "MINERAL_SOIL", surfaceArea: 12000 },
      { soilType: "IMPERMEABLE_SOILS", surfaceArea: 2000 },
    ],
  },
  relatedSite: {
    id: "68382abb-3a81-45e6-8af4-913767a28141",
    name: "Friche des Forges",
    nature: "FRICHE",
    fricheActivity: "INDUSTRY",
    isExpressSite: false,
    surfaceArea: 14000,
    soilsDistribution: {
      MINERAL_SOIL: 1000,
      BUILDINGS: 2000,
      IMPERMEABLE_SOILS: 9000,
      ARTIFICIAL_GRASS_OR_BUSHES_FILLED: 2000,
    },
    contaminatedSoilSurface: 0,
    ownerName: "Mairie de Blajan",
    ownerStructureType: "municipality",
    yearlyExpenses: [
      { amount: 11600, bearer: "owner", purpose: "security" },
      { amount: 1500, bearer: "owner", purpose: "illegalDumpingCost" },
    ],
    yearlyIncomes: [],
  },
  city: {
    mteZonageAbc: "C",
    isRural: true,
    stats: {
      accuracy: "city",
      propertyValueMedianPricePerSquareMeters: 1200,
      population: 500,
      surfaceAreaSquareMeters: 12000000,
      shareOfWorkTripsByPublicTransport: 1,
      annualRateOfPopulationChange: 0,
    },
  },
  siteAddress: { lat: 43.26, long: 0.65, label: "Blajan" },
  municipalityCapitalExpenditures: { amount: 400000, referenceYear: "2025", accuracy: "average" },
});
