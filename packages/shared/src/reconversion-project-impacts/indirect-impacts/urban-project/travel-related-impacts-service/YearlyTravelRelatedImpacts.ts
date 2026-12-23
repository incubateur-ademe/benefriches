import { REFERENCE_DATA as rd } from "@benefriches/reference-data";

import type {
  BuildingsUseDistribution,
  UrbanProjectUseWithBuilding,
} from "../../../../reconversion-projects";
import { BUILDINGS_ECONOMIC_ACTIVITY_USE } from "../../../../reconversion-projects";
import { filterObjectWithKeys, sumObjectValues } from "../../../../services";
import { InfluenceAreaService } from "../../influence-area-service/InfluenceAreaService";

const AVOIDED_KILOMETER_FOR_TRAVELERS = rd.KILOMETRES_EVITES_PAR_VOYAGEUR.value;
const PERCENT_OF_PEOPLE_IMPACTED = rd.PERSONNES_IMPACTEES_POURCENTAGE.value / 100;
const PEOPLE_PER_VEHICULE = rd.PERSONNE_PAR_VEHICULE.value;
const AVERAGE_TIME_SAVED_IN_HOURS = rd.TEMPS_DE_DEPLACEMENT_GAGNE_MIN_PAR_PERSONNE.value / 60;
const DAYS_IMPACTED_PER_YEAR_FOR_INHABITANTS = rd.NOMBRE_DE_JOURS_IMPACTES_PAR_RESIDENT.value;
const DAYS_IMPACTED_PER_YEAR_FOR_WORKERS = rd.NOMBRE_DE_JOURS_IMPACTES_PAR_TRAVAILLEUR.value;

const OFFICE_SQUARE_METERS_PER_WORKER = rd.SURFACE_POUR_UN_EMPLOYE_BUREAUX_M2.value;
const OTHER_ECONOMIC_ACTIVITY_SQUARE_METERS_PER_WORKER =
  rd.SURFACE_POUR_UN_EMPLOYE_LOCAUX_ARTISANAUX_INDUSTRIELS_M2.value;

const NB_OF_ACCIDENTS_PER_100000000_VEHICULES = rd.ACCIDENTS_POUR_100_000_000_VEHKM.value;

const PROPERTY_DAMAGE_EURO_VALUE = rd.DEGAT_MATERIEL_PAR_ACCIDENT_EUR.value;
const STATISTICAL_LIFE_EURO_VALUE = rd.VALEUR_DE_LA_VIE_STATISTIQUE_EUR.value;
const SEVERE_INJURY_EURO_VALUE = rd.VALEUR_BLESSE_GRAVE_EUR.value;
const MINOR_INJURY_EURO_VALUE = rd.VALEUR_BLESSE_LEGER_EUR.value;
const FRENCH_TIME_EURO_VALUE_PER_HOUR = rd.VALEUR_DU_TEMPS_EN_FRANCE_EUR_PAR_VOYH.value;
const TRAVEL_COST_EURO_PER_KILOMETER = rd.COUT_DEPLACEMENT_EUR_PAR_VOYKM.value;

const PUBLIC_CULTURAL_AND_SPORTS_FACILITIES: UrbanProjectUseWithBuilding[] = [
  "OTHER_CULTURAL_PLACE",
  "CINEMA",
  "MUSEUM",
  "THEATER",
  "SPORTS_FACILITIES",
  "RECREATIONAL_FACILITY",
];

type Props = {
  siteSquareMetersSurfaceArea: number;
  citySquareMetersSurfaceArea: number;
  cityPopulation: number;
  buildingsFloorAreaDistribution: BuildingsUseDistribution;
};

export class YearlyTravelRelatedImpacts extends InfluenceAreaService {
  private readonly projectHousingSurfaceArea: number;
  private readonly projectOfficesSurface: number;
  private readonly projectOtherEconomicActivitySurface: number;
  private readonly publicCulturalAndSportsFacilitiesSurface: number;

  constructor({
    buildingsFloorAreaDistribution,
    siteSquareMetersSurfaceArea,
    citySquareMetersSurfaceArea,
    cityPopulation,
  }: Props) {
    super({
      siteSquareMetersSurfaceArea,
      citySquareMetersSurfaceArea,
      cityPopulation,
    });
    const { RESIDENTIAL = 0, OFFICES = 0 } = buildingsFloorAreaDistribution;
    this.projectHousingSurfaceArea = RESIDENTIAL;
    this.projectOfficesSurface = OFFICES;

    const economicActivityBuildings = filterObjectWithKeys(
      buildingsFloorAreaDistribution,
      BUILDINGS_ECONOMIC_ACTIVITY_USE.filter((use) => use !== "OFFICES"),
    );

    this.projectOtherEconomicActivitySurface = sumObjectValues(economicActivityBuildings);
    this.publicCulturalAndSportsFacilitiesSurface = sumObjectValues(
      filterObjectWithKeys(buildingsFloorAreaDistribution, PUBLIC_CULTURAL_AND_SPORTS_FACILITIES),
    );

    this.influenceRadius = this.travelInfluenceRadius;
  }

  protected get travelInfluenceRadius() {
    if (
      this.economicActivityBuildingSurface === 0 &&
      this.publicCulturalAndSportsFacilitiesSurface === 0
    ) {
      return 0;
    }

    if (
      this.economicActivityBuildingSurface < 151 &&
      this.publicCulturalAndSportsFacilitiesSurface === 0
    ) {
      return 100;
    }

    if (
      this.economicActivityBuildingSurface < 300 &&
      this.publicCulturalAndSportsFacilitiesSurface === 0
    ) {
      return 200;
    }

    return 500;
  }

  protected get economicActivityBuildingSurface() {
    return this.projectOfficesSurface + this.projectOtherEconomicActivitySurface;
  }

  protected get impactedInhabitants() {
    return InfluenceAreaService.getInhabitantsFromHousingSurface(
      this.projectHousingSurfaceArea + this.getInfluenceAreaSquareMetersHousingSurface(),
    );
  }

  protected get impactedTertiaryActivityEmployees() {
    return this.projectOfficesSurface / OFFICE_SQUARE_METERS_PER_WORKER;
  }

  protected get impactedOtherActivityEmployees() {
    return (
      this.projectOtherEconomicActivitySurface / OTHER_ECONOMIC_ACTIVITY_SQUARE_METERS_PER_WORKER
    );
  }

  protected get avoidedKilometersPerInhabitantTraveler() {
    return (
      AVOIDED_KILOMETER_FOR_TRAVELERS *
      this.impactedInhabitants *
      PERCENT_OF_PEOPLE_IMPACTED *
      DAYS_IMPACTED_PER_YEAR_FOR_INHABITANTS
    );
  }

  protected get avoidedKilometersPerTertiaryActivityEmployeeTraveler() {
    return (
      AVOIDED_KILOMETER_FOR_TRAVELERS *
      this.impactedTertiaryActivityEmployees *
      PERCENT_OF_PEOPLE_IMPACTED *
      DAYS_IMPACTED_PER_YEAR_FOR_WORKERS
    );
  }

  protected get avoidedKilometersPerOtherActivityEmployeeTraveler() {
    return (
      AVOIDED_KILOMETER_FOR_TRAVELERS *
      this.impactedOtherActivityEmployees *
      PERCENT_OF_PEOPLE_IMPACTED *
      DAYS_IMPACTED_PER_YEAR_FOR_WORKERS
    );
  }

  protected get avoidedKilometersPerTravelerPerYear() {
    return (
      this.avoidedKilometersPerInhabitantTraveler +
      this.avoidedKilometersPerOtherActivityEmployeeTraveler +
      this.avoidedKilometersPerTertiaryActivityEmployeeTraveler
    );
  }

  protected get avoidedKilometersPerWorkerVehiculePerYear() {
    return (
      (this.avoidedKilometersPerOtherActivityEmployeeTraveler +
        this.avoidedKilometersPerTertiaryActivityEmployeeTraveler) /
      PEOPLE_PER_VEHICULE
    );
  }

  protected get avoidedKilometersPerResidentVehiculePerYear() {
    return this.avoidedKilometersPerInhabitantTraveler / PEOPLE_PER_VEHICULE;
  }

  protected get avoidedKilometersPerVehiculePerYear() {
    return this.avoidedKilometersPerTravelerPerYear / PEOPLE_PER_VEHICULE;
  }

  protected get travelTimeSavedPerInhabitantTraveler() {
    return (
      AVERAGE_TIME_SAVED_IN_HOURS *
      this.impactedInhabitants *
      PERCENT_OF_PEOPLE_IMPACTED *
      DAYS_IMPACTED_PER_YEAR_FOR_INHABITANTS
    );
  }

  protected get travelTimeSavedPerTertiaryActivityEmployeeTraveler() {
    return (
      AVERAGE_TIME_SAVED_IN_HOURS *
      this.impactedTertiaryActivityEmployees *
      PERCENT_OF_PEOPLE_IMPACTED *
      DAYS_IMPACTED_PER_YEAR_FOR_WORKERS
    );
  }

  protected get travelTimeSavedPerOtherActivityEmployeeTraveler() {
    return (
      AVERAGE_TIME_SAVED_IN_HOURS *
      this.impactedOtherActivityEmployees *
      PERCENT_OF_PEOPLE_IMPACTED *
      DAYS_IMPACTED_PER_YEAR_FOR_WORKERS
    );
  }

  protected get travelTimeSavedPerWorkerPerYear() {
    return (
      this.travelTimeSavedPerTertiaryActivityEmployeeTraveler +
      this.travelTimeSavedPerOtherActivityEmployeeTraveler
    );
  }

  protected get travelTimeSavedPerTravelerPerYear() {
    return this.travelTimeSavedPerInhabitantTraveler + this.travelTimeSavedPerWorkerPerYear;
  }

  protected get localPollutionPerVehiculeKilometer() {
    const municipalDensity = this.municipalDensityInhabitantPerSquareMeter * 1000000;

    if (municipalDensity < 37) {
      return rd.POLLUTION_LOCALE_INTERURBAIN_EUR_POUR_100_VEHKM.value / 100;
    } else if (municipalDensity < 450) {
      return rd.POLLUTION_LOCALE_URBAIN_DIFFUS_EUR_POUR_100_VEHKM.value / 100;
    } else if (municipalDensity < 1500) {
      return rd.POLLUTION_LOCALE_URBAIN_EUR_POUR_100_VEHKM.value / 100;
    } else if (municipalDensity < 4500) {
      return rd.POLLUTION_LOCALE_URBAIN_DENSE_EUR_POUR_100_VEHKM.value / 100;
    } else {
      return rd.POLLUTION_LOCALE_URBAIN_TRES_DENSE_EUR_POUR_100_VEHKM.value / 100;
    }
  }

  protected get deathsRatioPerAccident() {
    if (this.cityPopulation < 5000) {
      return (
        rd.DECES_POUR_100_000_000_VEHKM_MILIEU_URBAIN_INTERURBAIN__POUR_100_ACCIDENTS.value / 100
      );
    } else if (this.cityPopulation < 20000) {
      return rd.DECES_POUR_100_000_000_VEHKM_MILIEU_URBAIN_DIFFUS__POUR_100_ACCIDENTS.value / 100;
    } else if (this.cityPopulation < 50000) {
      return rd.DECES_POUR_100_000_000_VEHKM_MILIEU_URBAIN__POUR_100_ACCIDENTS.value / 100;
    } else if (this.cityPopulation < 100000) {
      return rd.DECES_POUR_100_000_000_VEHKM_MILIEU_URBAIN_DENSE__POUR_100_ACCIDENTS.value / 100;
    } else {
      return (
        rd.DECES_POUR_100_000_000_VEHKM_MILIEU_URBAIN_TRES_DENSE__POUR_100_ACCIDENTS.value / 100
      );
    }
  }

  protected get severeInjuriesRatioPerAccident() {
    if (this.cityPopulation < 5000) {
      return (
        rd.BLESSES_GRAVES_POUR_100_000_000_VEHKM_MILIEU_URBAIN_INTERURBAIN__POUR_100_ACCIDENTS
          .value / 100
      );
    } else if (this.cityPopulation < 20000) {
      return (
        rd.BLESSES_GRAVES_POUR_100_000_000_VEHKM_MILIEU_URBAIN_DIFFUS__POUR_100_ACCIDENTS.value /
        100
      );
    } else if (this.cityPopulation < 50000) {
      return rd.BLESSES_GRAVES_POUR_100_000_000_VEHKM_MILIEU_URBAIN__POUR_100_ACCIDENTS.value / 100;
    } else if (this.cityPopulation < 100000) {
      return (
        rd.BLESSES_GRAVES_POUR_100_000_000_VEHKM_MILIEU_URBAIN_DENSE__POUR_100_ACCIDENTS.value / 100
      );
    } else {
      return (
        rd.BLESSES_GRAVES_POUR_100_000_000_VEHKM_MILIEU_URBAIN_TRES_DENSE__POUR_100_ACCIDENTS
          .value / 100
      );
    }
  }

  protected get minorInjuriesRatioPerAccident() {
    if (this.cityPopulation < 5000) {
      return (
        rd.BLESSES_LEGERS_POUR_100_000_000_VEHKM_MILIEU_URBAIN_INTERURBAIN__POUR_100_ACCIDENTS
          .value / 100
      );
    } else if (this.cityPopulation < 20000) {
      return (
        rd.BLESSES_LEGERS_POUR_100_000_000_VEHKM_MILIEU_URBAIN_DIFFUS__POUR_100_ACCIDENTS.value /
        100
      );
    } else if (this.cityPopulation < 50000) {
      return rd.BLESSES_LEGERS_POUR_100_000_000_VEHKM_MILIEU_URBAIN__POUR_100_ACCIDENTS.value / 100;
    } else if (this.cityPopulation < 100000) {
      return (
        rd.BLESSES_LEGERS_POUR_100_000_000_VEHKM_MILIEU_URBAIN_DENSE__POUR_100_ACCIDENTS.value / 100
      );
    } else {
      return (
        rd.BLESSES_LEGERS_POUR_100_000_000_VEHKM_MILIEU_URBAIN_TRES_DENSE__POUR_100_ACCIDENTS
          .value / 100
      );
    }
  }

  protected get avoidedAccidentsPerYearForHundredMillionOfVehicule() {
    return this.avoidedKilometersPerVehiculePerYear * NB_OF_ACCIDENTS_PER_100000000_VEHICULES;
  }

  protected get avoidedAccidentsPerYear() {
    return this.avoidedAccidentsPerYearForHundredMillionOfVehicule / 100000000;
  }

  protected get avoidedMinorInjuriesPerYear() {
    return Math.floor(this.avoidedAccidentsPerYear * this.minorInjuriesRatioPerAccident);
  }

  protected get avoidedSevereInjuriesPerYear() {
    return Math.floor(this.avoidedAccidentsPerYear * this.severeInjuriesRatioPerAccident);
  }

  protected get avoidedDeathsPerYear() {
    return Math.floor(this.avoidedAccidentsPerYear * this.deathsRatioPerAccident);
  }

  protected get avoidedPropertyDamageExpensesPerYear() {
    return this.avoidedAccidentsPerYear * PROPERTY_DAMAGE_EURO_VALUE;
  }

  protected get avoidedKilometersPerVehiculeExpensesPerYear() {
    return this.avoidedKilometersPerVehiculePerYear * TRAVEL_COST_EURO_PER_KILOMETER;
  }

  protected get travelTimeAvoidedCostsPerTravelerPerYear() {
    return this.travelTimeSavedPerTravelerPerYear * FRENCH_TIME_EURO_VALUE_PER_HOUR;
  }

  protected get avoidedAirPollutionHealthExpensesPerYear() {
    return this.avoidedKilometersPerVehiculePerYear * this.localPollutionPerVehiculeKilometer;
  }

  protected get avoidedAccidentsInjuriesOrDeathsPerYear() {
    return (
      this.avoidedMinorInjuriesPerYear +
      this.avoidedSevereInjuriesPerYear +
      this.avoidedDeathsPerYear
    );
  }

  protected get avoidedAccidentsMinorInjuriesExpensesPerYear() {
    return this.avoidedMinorInjuriesPerYear * MINOR_INJURY_EURO_VALUE;
  }

  protected get avoidedAccidentsSevereInjuriesExpensesPerYear() {
    return this.avoidedSevereInjuriesPerYear * SEVERE_INJURY_EURO_VALUE;
  }

  protected get avoidedAccidentsDeathsExpensesPerYear() {
    return this.avoidedDeathsPerYear * STATISTICAL_LIFE_EURO_VALUE;
  }

  protected get avoidedAccidentsInjuriesOrExpensesValuePerYear() {
    return (
      this.avoidedAccidentsDeathsExpensesPerYear +
      this.avoidedAccidentsMinorInjuriesExpensesPerYear +
      this.avoidedAccidentsSevereInjuriesExpensesPerYear
    );
  }

  getTravelTimeSavedPerTravelerPerYear() {
    return this.travelTimeSavedPerTravelerPerYear;
  }

  getTrafficAccidentsPerYear() {
    return {
      minor: this.avoidedMinorInjuriesPerYear,
      severe: this.avoidedSevereInjuriesPerYear,
      deaths: this.avoidedDeathsPerYear,
    };
  }

  getAvoidedPropertyDamageExpensesPerYear() {
    return this.avoidedPropertyDamageExpensesPerYear;
  }

  getAvoidedCarRelatedExpensesPerYear() {
    return this.avoidedKilometersPerVehiculeExpensesPerYear;
  }

  getTravelTimeSavedPerTravelerExpensesPerYear() {
    return this.travelTimeAvoidedCostsPerTravelerPerYear;
  }

  getAvoidedKilometersPerVehiculePerYear() {
    return this.avoidedKilometersPerVehiculePerYear;
  }

  getAvoidedAirPollutionHealthExpensesPerYear() {
    return this.avoidedAirPollutionHealthExpensesPerYear;
  }

  getAvoidedAccidentsMinorInjuriesExpensesPerYear() {
    return this.avoidedAccidentsMinorInjuriesExpensesPerYear;
  }

  getAvoidedAccidentsSevereInjuriesExpensesPerYear() {
    return this.avoidedAccidentsSevereInjuriesExpensesPerYear;
  }

  getAvoidedAccidentsDeathsExpensesPerYear() {
    return this.avoidedAccidentsDeathsExpensesPerYear;
  }
}
