import type { ReconversionProjectTemplate } from "shared";

import type { ProjectFeatures } from "@/features/projects/core/projects.types";
import { objectToQueryParams } from "@/shared/core/object-query-parameters/objectToQueryParameters";

import type { CreateDemoReconversionProjectGateway } from "../../core/demo/demoProject.actions";

type GetDemoReconversionProjectParams = {
  reconversionProjectId: string;
  siteId: string;
  template: ReconversionProjectTemplate;
};

export type SaveDemoReconversionProjectPayload = {
  reconversionProjectId: string;
  siteId: string;
  template: ReconversionProjectTemplate;
};

export default class HttpCreateDemoReconversionProjectService implements CreateDemoReconversionProjectGateway {
  async get(params: GetDemoReconversionProjectParams) {
    const queryString = objectToQueryParams(params);

    const response = await fetch(`/api/reconversion-projects/create-from-template?${queryString}`);

    if (!response.ok) throw new Error("Error while fetching demo reconversion project");

    return (await response.json()) as ProjectFeatures;
  }

  async save(payload: SaveDemoReconversionProjectPayload) {
    const response = await fetch(`/api/reconversion-projects/create-from-template`, {
      method: "POST",
      body: JSON.stringify(payload),
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) throw new Error("Error while saving demo reconversion project");
  }
}
