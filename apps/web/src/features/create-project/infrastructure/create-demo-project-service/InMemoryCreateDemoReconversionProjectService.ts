import type {
  DemoReconversionProjectResult,
  CreateDemoReconversionProjectGateway,
} from "../../core/demo/demoProject.actions";
import type { SaveDemoReconversionProjectPayload } from "./HttpCreateDemoReconversionProjectService";

export class InMemoryCreateDemoReconversionProjectService implements CreateDemoReconversionProjectGateway {
  private _shouldFail = false;
  generatedProjects: DemoReconversionProjectResult[] = [];
  savedProjects: SaveDemoReconversionProjectPayload[] = [];

  constructor(generatedProjects: DemoReconversionProjectResult[] = []) {
    this.generatedProjects = generatedProjects;
  }

  shouldFail() {
    this._shouldFail = true;
  }

  async get() {
    if (this._shouldFail) throw new Error("Intended error");

    const result = await Promise.resolve(this.generatedProjects[0]);

    if (!result) throw new Error("No project found");
    return result;
  }

  async save(newProject: SaveDemoReconversionProjectPayload) {
    if (this._shouldFail) throw new Error("Intended error");

    this.savedProjects.push(newProject);
    await Promise.resolve();
  }
}
