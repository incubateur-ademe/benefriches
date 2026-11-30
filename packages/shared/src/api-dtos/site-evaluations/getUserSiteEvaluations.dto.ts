import z from "zod";

import { developmentPlanTypeSchema } from "../../reconversion-projects";
import { siteNatureSchema } from "../../site/site";
import { siteEditabilitySchema } from "../../site/siteEditability";

export const getUserSiteEvaluationsResponseDtoSchema = z.array(
  z
    .object({
      siteId: z.string(),
      siteName: z.string(),
      siteNature: siteNatureSchema,
      isExpressSite: z.boolean(),
      // every active project of the site, newest first
      reconversionProjects: z.array(
        z.object({
          id: z.string(),
          name: z.string(),
          projectType: developmentPlanTypeSchema,
          isExpressProject: z.boolean(),
        }),
      ),
    })
    .extend(siteEditabilitySchema.shape),
);

export type GetUserSiteEvaluationsResponseDto = z.infer<
  typeof getUserSiteEvaluationsResponseDtoSchema
>;
