import type { CreateDemoSiteDto } from "shared";

import type { CreateSiteGateway, CustomSitePayload } from "../../core/createSiteGateway";

export class InMemoryCreateSiteService implements CreateSiteGateway {
  _customSites: CustomSitePayload[] = [];
  _demoSites: CreateDemoSiteDto[] = [];
  private shouldFail = false;

  shouldFailOnCall() {
    this.shouldFail = true;
  }

  async saveCustom(newSite: CustomSitePayload) {
    if (this.shouldFail) throw new Error("InMemoryCreateSiteService intended test failure");
    await Promise.resolve(this._customSites.push(newSite));
  }

  async saveDemo(newSite: CreateDemoSiteDto) {
    if (this.shouldFail) throw new Error("InMemoryCreateSiteService intended test failure");
    await Promise.resolve(this._demoSites.push(newSite));
  }
}
