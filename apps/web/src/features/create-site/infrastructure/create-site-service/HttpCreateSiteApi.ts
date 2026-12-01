import type { CreateDemoSiteDto } from "shared";

import type { CreateSiteGateway, CustomSitePayload } from "../../core/createSiteGateway";

export class HttpCreateSiteApi implements CreateSiteGateway {
  async saveCustom(newSite: CustomSitePayload) {
    const response = await fetch("/api/sites/create-custom", {
      method: "POST",
      body: JSON.stringify(newSite),
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) throw new Error("Error while creating custom site");
  }

  async saveExpress(newSite: CreateDemoSiteDto): Promise<void> {
    const response = await fetch("/api/sites/create-demo", {
      method: "POST",
      body: JSON.stringify(newSite),
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) throw new Error("Error while creating express site");
  }
}
