import type { RenewableEnergyStepGroupId } from "../../renewableEnergyStepperConfig";

export const revenueIntroductionStepperConfig = {
  groupId: "REVENUES",
} as const satisfies { groupId: RenewableEnergyStepGroupId };
