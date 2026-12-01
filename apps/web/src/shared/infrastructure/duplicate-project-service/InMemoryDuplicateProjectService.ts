import type {
  DuplicateProjectGateway,
  DuplicateProjectPayload,
} from "@/shared/core/gateways/DuplicateProjectGateway";

export class InMemoryDuplicateProjectService implements DuplicateProjectGateway {
  _duplications: DuplicateProjectPayload[] = [];

  private readonly shouldFail: boolean;

  constructor(shouldFail = false) {
    this.shouldFail = shouldFail;
  }

  async duplicate(payload: DuplicateProjectPayload): Promise<void> {
    if (this.shouldFail) throw new Error("Intended error");
    await Promise.resolve(this._duplications.push(payload));
  }
}
