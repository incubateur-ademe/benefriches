import { createAction } from "@reduxjs/toolkit";
import type { RenewableEnergyTemplate, UrbanProjectTemplate } from "shared";
import type { BaseReconversionProjectFeaturesView, ReconversionProjectTemplate } from "shared";
import { reconversionProjectTemplateSchema } from "shared";
import { z } from "zod";

import { createAppAsyncThunk } from "@/app/store/appAsyncThunk";
import { projectCreated } from "@/features/analytics/core/analyticsEvents";
import { eventTracked } from "@/features/analytics/core/eventTracked.action";

import { makeProjectCreationActionType } from "../actions/actionsUtils";
import { stepCompletionRequested } from "./demoProject.reducer";
import type { DemoProjectCreationStep } from "./demoSteps";

const makeDemoProjectCreationActionType = (actionName: string) => {
  return makeProjectCreationActionType(`demo/${actionName}`);
};

export const saveDemoProjectSchema = z.object({
  reconversionProjectId: z.string(),
  siteId: z.string(),
  template: reconversionProjectTemplateSchema,
});

type DemoReconversionProjectPayload = z.infer<typeof saveDemoProjectSchema>;
export type DemoReconversionProjectResult = BaseReconversionProjectFeaturesView;

export interface CreateDemoReconversionProjectGateway {
  get(params: {
    siteId: string;
    template: ReconversionProjectTemplate;
  }): Promise<DemoReconversionProjectResult>;
  save(payload: DemoReconversionProjectPayload): Promise<void>;
}

export const demoProjectSaved = createAppAsyncThunk(
  makeDemoProjectCreationActionType("projectSaved"),
  async (_, { getState, extra, dispatch }) => {
    const { projectCreation } = getState();
    const demoProjectPayload = await saveDemoProjectSchema.parseAsync({
      reconversionProjectId: projectCreation.projectId,
      siteId: projectCreation.siteData?.id,
      template:
        projectCreation.demoProject.steps.DEMO_PROJECT_TEMPLATE_SELECTION?.payload?.projectTemplate,
    });

    await extra.createDemoReconversionProjectService.save(demoProjectPayload);
    void dispatch(eventTracked(projectCreated("demo")));
  },
);

export const demoProjectCreated = createAppAsyncThunk<
  DemoReconversionProjectResult,
  UrbanProjectTemplate | RenewableEnergyTemplate
>(
  makeDemoProjectCreationActionType("projectCreated"),
  async (projectTemplate, { getState, extra, dispatch }) => {
    const { projectCreation } = getState();

    void dispatch(
      stepCompletionRequested({
        stepId: "DEMO_PROJECT_TEMPLATE_SELECTION",
        answers: { projectTemplate },
      }),
    );

    const demoProjectPayload = await saveDemoProjectSchema.parseAsync({
      reconversionProjectId: projectCreation.projectId,
      siteId: projectCreation.siteData?.id,
      template: projectTemplate,
    });

    return extra.createDemoReconversionProjectService.get(demoProjectPayload);
  },
);

export const demoStepGroupNavigated = createAction<DemoProjectCreationStep>(
  makeDemoProjectCreationActionType("demoStepGroupNavigated"),
);
