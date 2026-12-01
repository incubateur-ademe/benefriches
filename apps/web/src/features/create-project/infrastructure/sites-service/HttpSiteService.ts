import {
  getSiteFeaturesResponseDtoSchema,
  type GetSiteFeaturesResponseDto,
  type OwnerStructureType,
  type TenantStructureType,
} from "shared";

import type { GetSitesByIdGateway } from "../../core/actions/reconversionProjectCreationInitiated.action";
import type { ProjectSite } from "../../core/project.types";

const mapDtoToProjectSite = ({ isDemoSite, ...dto }: GetSiteFeaturesResponseDto): ProjectSite => ({
  ...dto,
  isExpressSite: isDemoSite,
  owner: {
    structureType: dto.owner.structureType as OwnerStructureType,
    name: dto.owner.name ?? "",
  },
  tenant: dto.tenant
    ? {
        structureType: (dto.tenant.structureType ?? "") as TenantStructureType,
        name: dto.tenant.name ?? "",
      }
    : undefined,
});

export class HttpSitesService implements GetSitesByIdGateway {
  async getSiteFeaturesById(siteId: string): Promise<ProjectSite | undefined> {
    const response = await fetch(`/api/sites/${siteId}/features`);

    // 404: unknown site id, 400: malformed site id
    if (response.status === 404 || response.status === 400) return undefined;

    if (!response.ok) throw new Error(`Error while fetching site with id ${siteId}`);

    const jsonResponse: unknown = await response.json();
    const result = getSiteFeaturesResponseDtoSchema.safeParse(jsonResponse);

    if (!result.success) {
      throw new Error("HttpSitesService: Invalid response format");
    }

    return mapDtoToProjectSite(result.data);
  }
}
