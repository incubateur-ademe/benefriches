import LoadingSpinnerIcon from "@/shared/views/components/Spinner/LoadingSpinnerIcon";

import StepView from "./StepView";

type Props = {
  onNextClick: () => void;
  canSkipOnboarding: boolean;
  skipOnboarding: () => void;
};

export default function Step1({ onNextClick, canSkipOnboarding, skipOnboarding }: Props) {
  return (
    <StepView
      htmlTitle="Introduction - Impacts du projet"
      title={
        <>
          <LoadingSpinnerIcon size={94} className="mb-6" />
          <span>
            Pendant que Bénéfriches calcule vos impacts, découvrez comment ceux-ci vont éclairer le
            processus de décision dans votre projet d’aménagement.
          </span>
        </>
      }
      onNextClick={onNextClick}
      canSkipOnboarding={canSkipOnboarding}
      skipOnboarding={skipOnboarding}
    />
  );
}
