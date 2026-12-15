import StepView from "./StepView";

type Props = {
  onBackClick: () => void;
  onNextClick: () => void;
  canSkipOnboarding: boolean;
  skipOnboarding: () => void;
};

export default function Step3({
  onNextClick,
  onBackClick,
  canSkipOnboarding,
  skipOnboarding,
}: Props) {
  return (
    <StepView
      htmlTitle="Analyse coût-bénéfice - Introduction - Impacts du projet"
      title="Analyse coût-bénéfice"
      imgSrc="/img/pictograms/project-impacts-onboarding/analyse-cout-benefice.svg"
      onNextClick={onNextClick}
      onBackClick={onBackClick}
      canSkipOnboarding={canSkipOnboarding}
      skipOnboarding={skipOnboarding}
    >
      Pour voir si les impacts socio-économiques compenseront le coût de l’opération et, si oui, en
      quelle année.
    </StepView>
  );
}
