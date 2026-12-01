import type { CreateDemoSiteDto } from "shared";

import type { CreateSiteGateway, CustomSitePayload } from "../../core/createSiteGateway";

export class InMemoryCreateSiteService implements CreateSiteGateway {
  _customSites: CustomSitePayload[] = [];
  _expressSites: CreateDemoSiteDto[] = [];
  private shouldFail = false;

  shouldFailOnCall() {
    this.shouldFail = true;
  }

  async saveCustom(newSite: CustomSitePayload) {
    if (this.shouldFail) throw new Error("InMemoryCreateSiteService intended test failure");
    await Promise.resolve(this._customSites.push(newSite));
  }

  async saveExpress(newSite: CreateDemoSiteDto) {
    if (this.shouldFail) throw new Error("InMemoryCreateSiteService intended test failure");
    await Promise.resolve(this._expressSites.push(newSite));
  }
}
