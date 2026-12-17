// Rows of the "Fiche d'identité" block: the few facts that tell which site and which project the
// figures are about. Labels are the ones of the detailed PDF pages and of the web app.
import { getFricheActivityLabel, getLabelForUrbanZoneType, typedObjectEntries } from "shared";

import { groupProjectSpaces } from "@/features/projects/core/projectSpaces";
import type { ProjectFeatures } from "@/features/projects/core/projects.types";
import type { SiteFeatures } from "@/features/sites/core/site.types";
import { getSiteNatureLabel } from "@/shared/core/label-mapping/siteNatureLabelMapping";
import { getLabelForSoilType } from "@/shared/core/label-mapping/soilTypeLabelMapping";
import { getLabelForBuildingsUse } from "@/shared/core/urbanProject";

import { getProjectTypePictogram } from "../../shared/project-tile/projectTypePictogram";
import { formatQuantity, formatSurfaceArea } from "./format";

export type IdentityRow = { label: string; value: string };

const MAX_DETAIL_ROWS = 3;

const getSiteNatureRowValue = (siteFeatures: SiteFeatures): string => {
  if (siteFeatures.nature === "FRICHE" && siteFeatures.fricheActivity) {
    return getFricheActivityLabel(siteFeatures.fricheActivity);
  }
  if (siteFeatures.nature === "URBAN_ZONE" && siteFeatures.urbanZoneType) {
    return getLabelForUrbanZoneType(siteFeatures.urbanZoneType);
  }
  return getSiteNatureLabel(siteFeatures.nature);
};

const byLargestSurfaceFirst = (a: { surfaceArea: number }, b: { surfaceArea: number }) =>
  b.surfaceArea - a.surfaceArea;

export const getSiteIdentityRows = (siteFeatures: SiteFeatures): IdentityRow[] => {
  // pollution is only declared on friches and urban zones
  const pollutionRow: IdentityRow | undefined =
    siteFeatures.nature === "FRICHE" || siteFeatures.nature === "URBAN_ZONE"
      ? {
          label: "Pollution",
          value: siteFeatures.contaminatedSurfaceArea
            ? formatSurfaceArea(siteFeatures.contaminatedSurfaceArea)
            : "Non déclarée",
        }
      : undefined;

  const mainSoilsRows = typedObjectEntries(siteFeatures.soilsDistribution)
    .map(([soilType, surfaceArea = 0]) => ({ soilType, surfaceArea }))
    .filter(({ surfaceArea }) => surfaceArea > 0)
    .toSorted(byLargestSurfaceFirst)
    .slice(0, pollutionRow ? MAX_DETAIL_ROWS - 1 : MAX_DETAIL_ROWS)
    .map(({ soilType, surfaceArea }) => ({
      label: getLabelForSoilType(soilType),
      value: formatSurfaceArea(surfaceArea),
    }));

  return [
    { label: "Nature", value: getSiteNatureRowValue(siteFeatures) },
    { label: "Superficie", value: formatSurfaceArea(siteFeatures.surfaceArea) },
    ...mainSoilsRows,
    ...(pollutionRow ? [pollutionRow] : []),
  ];
};

// "2025 à 2029": from the first works on the site (reinstatement or installation) to the last.
const getWorksPeriod = (projectFeatures: ProjectFeatures): string | undefined => {
  const schedules = [
    projectFeatures.reinstatementSchedule,
    projectFeatures.developmentPlan.installationSchedule,
  ].filter((schedule) => schedule !== undefined);
  if (schedules.length === 0) return undefined;

  const startYear = Math.min(
    ...schedules.map(({ startDate }) => new Date(startDate).getFullYear()),
  );
  const endYear = Math.max(...schedules.map(({ endDate }) => new Date(endDate).getFullYear()));
  return startYear === endYear ? `${startYear}` : `${startYear} à ${endYear}`;
};

const getUrbanProjectDetailRows = (
  developmentPlan: Extract<ProjectFeatures["developmentPlan"], { type: "URBAN_PROJECT" }>,
  soilsDistribution: ProjectFeatures["soilsDistribution"],
): IdentityRow[] => {
  const buildingsUsesRows = typedObjectEntries(developmentPlan.buildingsFloorAreaDistribution)
    .map(([use, surfaceArea = 0]) => ({ use, surfaceArea }))
    .filter(({ surfaceArea }) => surfaceArea > 0)
    .toSorted(byLargestSurfaceFirst)
    .map(({ use, surfaceArea }) => ({
      label: getLabelForBuildingsUse(use),
      value: formatSurfaceArea(surfaceArea),
    }));

  // same grouping as the "Espaces" section of the project features page
  const spaces = groupProjectSpaces(soilsDistribution);
  const spacesRows = [
    { label: "Espaces verts publics", surfaceArea: spaces.publicGreenAndGrassSpacesSurfaceArea },
    { label: "Espaces publics", surfaceArea: spaces.otherPublicSpacesSurfaceArea },
    {
      label: "Lieux d'habitation et d'activités",
      surfaceArea: spaces.livingAndActivitySpacesSurfaceArea,
    },
  ]
    .filter(({ surfaceArea }) => surfaceArea > 0)
    .map(({ label, surfaceArea }) => ({ label, value: formatSurfaceArea(surfaceArea) }));

  // the two main building uses, then the spaces; more uses only if rows are left
  const mainUsesRows = buildingsUsesRows.slice(0, MAX_DETAIL_ROWS - 1);
  const otherUsesRows = buildingsUsesRows.slice(MAX_DETAIL_ROWS - 1);
  return [...mainUsesRows, ...spacesRows, ...otherUsesRows].slice(0, MAX_DETAIL_ROWS);
};

export const getProjectIdentityRows = (projectFeatures: ProjectFeatures): IdentityRow[] => {
  const { developmentPlan } = projectFeatures;
  const worksPeriod = getWorksPeriod(projectFeatures);

  const detailRows: IdentityRow[] =
    developmentPlan.type === "PHOTOVOLTAIC_POWER_PLANT"
      ? [
          {
            label: "Puissance d'installation",
            value: formatQuantity(developmentPlan.electricalPowerKWc, "kWc"),
          },
          {
            label: "Superficie occupée par les panneaux",
            value: formatSurfaceArea(developmentPlan.surfaceArea),
          },
          {
            label: "Production annuelle attendue",
            value: formatQuantity(developmentPlan.expectedAnnualProduction, "MWh / an"),
          },
        ]
      : getUrbanProjectDetailRows(developmentPlan, projectFeatures.soilsDistribution);

  return [
    { label: "Type", value: getProjectTypePictogram(developmentPlan.type).label },
    ...detailRows,
    ...(worksPeriod ? [{ label: "Travaux", value: worksPeriod }] : []),
  ];
};
