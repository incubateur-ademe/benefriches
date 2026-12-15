import StepView from "./StepView";

type Props = {
  onBackClick: () => void;
  onNextClick: () => void;
  canSkipOnboarding: boolean;
  skipOnboarding: () => void;
};

export default function Step4({
  onNextClick,
  onBackClick,
  canSkipOnboarding,
  skipOnboarding,
}: Props) {
  return (
    <StepView
      htmlTitle="Analyse des coûts évités - Introduction - Impacts du projet"
      title="Analyse des coûts évités"
      imgSrc="/img/pictograms/project-impacts-onboarding/analyse-couts-evites.svg"
      onNextClick={onNextClick}
      nextButtonLabel="Consulter les impacts"
      onBackClick={onBackClick}
      canSkipOnboarding={canSkipOnboarding}
      skipOnboarding={skipOnboarding}
    >
      Pour comprendre ce que coûte la friche tant qu’elle n’est pas reconvertie, ou ce que coûterait
      le projet s’il se faisait en extension urbaine.
    </StepView>
  );
}
