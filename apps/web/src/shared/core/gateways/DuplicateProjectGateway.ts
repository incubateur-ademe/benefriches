export type DuplicateProjectPayload = {
  reconversionProjectId: string;
  newProjectId: string;
};

export interface DuplicateProjectGateway {
  duplicate(payload: DuplicateProjectPayload): Promise<void>;
}
