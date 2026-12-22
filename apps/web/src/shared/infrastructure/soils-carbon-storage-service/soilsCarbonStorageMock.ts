import type {
  SoilsCarbonStorageGateway,
  SoilsCarbonStorageResult,
} from "@/shared/core/gateways/SoilsCarbonStorageGateway";

export class SoilsCarbonStorageMock implements SoilsCarbonStorageGateway {
  private result: SoilsCarbonStorageResult;
  private shouldFail: boolean;

  private failure: Error;

  constructor(
    result: SoilsCarbonStorageResult,
    shouldFail: boolean = false,
    failure: Error = new Error("Intended error"),
  ) {
    this.failure = failure;
    this.result = result;
    this.shouldFail = shouldFail;
  }

  async getForCityCodeAndSoils() {
    if (this.shouldFail) {
      throw this.failure;
    }
    return Promise.resolve(this.result);
  }
}
