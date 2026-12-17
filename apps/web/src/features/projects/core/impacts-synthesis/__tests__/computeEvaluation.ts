import type { GetReconversionProjectImpactsResultDto } from "shared";
import { computeProjectDevelopmentScore, computeProjectImpactsWithBreakEvenLevel } from "shared";

type ImpactsComputationInput = Parameters<typeof computeProjectImpactsWithBreakEvenLevel>[0];

export type EvaluationInput = {
  reconversionProject: ImpactsComputationInput["reconversionProject"];
  relatedSite: ImpactsComputationInput["relatedSite"];
  city: ImpactsComputationInput["city"];
  siteAddress: GetReconversionProjectImpactsResultDto["contextData"]["siteAddress"];
  municipalityCapitalExpenditures: GetReconversionProjectImpactsResultDto["contextData"]["municipalityCapitalExpenditures"];
};

// The API computes the impacts over 50 years; the web app crops them to the evaluation period.
const COMPUTED_PERIOD_IN_YEARS = 50;

// Builds what the API returns for a project (see getProjectImpactsAnalysisUseCase) with the
// shared computation itself, so the impacts, their yearly series, the break-even year and the
// development score are consistent with each other.
export const computeEvaluation = ({
  reconversionProject,
  relatedSite,
  city,
  siteAddress,
  municipalityCapitalExpenditures,
}: EvaluationInput): GetReconversionProjectImpactsResultDto => {
  const impacts = computeProjectImpactsWithBreakEvenLevel({
    reconversionProject,
    relatedSite,
    city,
    evaluationPeriodInYears: COMPUTED_PERIOD_IN_YEARS,
  });

  const { developmentPlan } = reconversionProject;
  const contextData: GetReconversionProjectImpactsResultDto["contextData"] = {
    projectId: reconversionProject.id,
    projectName: reconversionProject.name,
    relatedSiteId: reconversionProject.relatedSiteId,
    relatedSiteName: relatedSite.name,
    isExpressSite: relatedSite.isExpressSite,
    isExpressProject: reconversionProject.isExpressProject,
    projectDevelopmentPlan:
      developmentPlan.type === "PHOTOVOLTAIC_POWER_PLANT"
        ? {
            type: developmentPlan.type,
            installationElectricalPowerKWc: developmentPlan.features.electricalPowerKWc,
            installationSurfaceArea: developmentPlan.features.surfaceArea,
          }
        : {
            type: developmentPlan.type,
            buildingsFloorAreaDistribution: developmentPlan.features.buildingsFloorAreaDistribution,
          },
    siteAddress,
    siteNature: relatedSite.nature,
    siteSurfaceArea: relatedSite.surfaceArea,
    fricheActivity: relatedSite.fricheActivity,
    municipalityCapitalExpenditures,
  };

  return {
    impacts,
    contextData,
    developmentScore: computeProjectDevelopmentScore(contextData, impacts),
  };
};
