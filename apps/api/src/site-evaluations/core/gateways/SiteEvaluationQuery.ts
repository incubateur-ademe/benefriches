import { DevelopmentPlanType, SiteCreationMode, SiteNature } from "shared";

export type SiteEvaluationDataView = {
  siteId: string;
  siteName: string;
  isExpressSite: boolean;
  siteNature: SiteNature;
  siteCreatedBy: string;
  siteCreationMode: SiteCreationMode;
  // every active reconversion project of the site, newest first
  reconversionProjects: {
    id: string;
    name: string;
    projectType: DevelopmentPlanType;
    isExpressProject: boolean;
  }[];
};

export interface SiteEvaluationQuery {
  getUserSiteEvaluations(userId: string): Promise<SiteEvaluationDataView[]>;
}
