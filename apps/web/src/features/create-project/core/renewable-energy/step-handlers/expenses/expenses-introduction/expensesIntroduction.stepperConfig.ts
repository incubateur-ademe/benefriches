import type { RenewableEnergyStepGroupId } from "../../renewableEnergyStepperConfig";

export const expensesIntroductionStepperConfig = {
  groupId: "EXPENSES",
} as const satisfies { groupId: RenewableEnergyStepGroupId };
