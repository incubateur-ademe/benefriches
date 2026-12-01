import type {
  DuplicateProjectGateway,
  DuplicateProjectPayload,
} from "@/shared/core/gateways/DuplicateProjectGateway";

export class HttpDuplicateProjectService implements DuplicateProjectGateway {
  async duplicate({ reconversionProjectId, newProjectId }: DuplicateProjectPayload): Promise<void> {
    const response = await fetch(`/api/reconversion-projects/${reconversionProjectId}/duplicate`, {
      method: "POST",
      body: JSON.stringify({ newProjectId }),
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) throw new Error("Error while duplicating new reconversion project");
  }
}
