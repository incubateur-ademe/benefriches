import { useAppSelector } from "@/app/hooks/store.hooks";
import {
  STEP_GROUP_LABELS,
  STEP_TO_GROUP_MAPPING,
} from "@/features/create-project/core/urban-project/stepperConfig";
import type { UrbanProjectCreationStep } from "@/features/create-project/core/urban-project/urbanProjectSteps";
import { useProjectForm } from "@/features/create-project/views/project-form/useProjectForm";
import { useBuildStepperNavigationItems } from "@/shared/core/wizard-form/helpers/useBuildStepperNavigationItems";
import FormStepperWrapper from "@/shared/views/layout/WizardFormLayout/FormStepperWrapper";
import SidebarSummaryButton from "@/shared/views/layout/WizardFormLayout/SidebarSummaryButton";

import UpdateFormStepperStep from "./UpdateFormStepperStep";

type Props = {
  step: UrbanProjectCreationStep;
};

const SUMMARY_LABEL = "Récapitulatif du projet";

function UrbanProjectUpdateStepper({ step: currentStep }: Props) {
  const { selectStepsGroupedBySections, onNavigateToStep, onNavigateToStepperGroup } =
    useProjectForm();

  const stepsGroupedBySections = useAppSelector(selectStepsGroupedBySections);

  const stepGroupsList = useBuildStepperNavigationItems({
    stepGroups: stepsGroupedBySections,
    currentStep,
    stepToGroupMapping: STEP_TO_GROUP_MAPPING,
    labels: STEP_GROUP_LABELS,
  });

  const summary = stepGroupsList.find(({ groupId }) => groupId === "SUMMARY");

  return (
    <>
      {summary && (
        <SidebarSummaryButton
          label={SUMMARY_LABEL}
          onClick={() => {
            onNavigateToStepperGroup("SUMMARY");
          }}
          isSelected={
            summary.variant.activity === "current" || summary.variant.activity === "groupActive"
          }
          isCurrent={summary.variant.activity === "current"}
        />
      )}

      <FormStepperWrapper className="my-0">
        {stepGroupsList
          .filter(({ groupId }) => groupId !== "SUMMARY")
          .map(({ title, groupId, subGroups, variant }) => (
            <li className="p-0" key={title}>
              <UpdateFormStepperStep
                title={title}
                variant={variant}
                onClick={() => {
                  onNavigateToStepperGroup(groupId);
                }}
              />
              {subGroups &&
                (variant.activity === "groupActive" || variant.activity === "current") && (
                  <FormStepperWrapper className="my-0">
                    {subGroups.map((subStep) => (
                      <li className="p-0" key={subStep.title}>
                        <UpdateFormStepperStep
                          title={subStep.title}
                          variant={subStep.variant}
                          className="pl-6"
                          onClick={() => {
                            onNavigateToStep(subStep.targetStepId);
                          }}
                        />
                      </li>
                    ))}
                  </FormStepperWrapper>
                )}
            </li>
          ))}
      </FormStepperWrapper>
    </>
  );
}

export default UrbanProjectUpdateStepper;
