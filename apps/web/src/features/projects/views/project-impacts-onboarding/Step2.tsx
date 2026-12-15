import StepView from "./StepView";

type Props = {
  onBackClick: () => void;
  onNextClick: () => void;
  canSkipOnboarding: boolean;
  skipOnboarding: () => void;
};

export default function Step2({
  onNextClick,
  onBackClick,
  canSkipOnboarding,
  skipOnboarding,
}: Props) {
  return (
    <StepView
      htmlTitle="Score d'impact - Introduction - Impacts du projet"
      title="Score d’impact"
      imgSrc="/img/pictograms/project-impacts-onboarding/score-impact.svg"
      onNextClick={onNextClick}
      onBackClick={onBackClick}
      canSkipOnboarding={canSkipOnboarding}
      skipOnboarding={skipOnboarding}
    >
      Sur plusieurs indicateur clé : finances de la collectivité, emploi, qualité de vie des
      riverains, environnement...
    </StepView>
  );
}
