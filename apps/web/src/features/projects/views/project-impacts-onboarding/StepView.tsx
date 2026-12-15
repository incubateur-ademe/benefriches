import Button from "@codegouvfr/react-dsfr/Button";
import type { ReactNode } from "react";

import classNames from "@/shared/views/clsx";
import OnboardingPageLayout from "@/shared/views/layout/OnboardingPageLayout/OnboardingPageLayout";

type Props = {
  htmlTitle: string;
  title: ReactNode;
  children?: ReactNode;
  imgSrc?: string;
  nextButtonLabel?: string;
  onNextClick: () => void;
  onBackClick?: () => void;
  canSkipOnboarding: boolean;
  skipOnboarding: () => void;
};

export default function StepView({
  htmlTitle,
  title,
  children,
  onNextClick,
  nextButtonLabel = "Suivant",
  onBackClick,
  canSkipOnboarding,
  skipOnboarding,
  imgSrc,
}: Props) {
  return (
    <OnboardingPageLayout
      htmlTitle={htmlTitle}
      bottomBarContent={
        <ul className="list-none p-0 m-0 flex gap-4 items-center justify-between md:max-w-3/4 md:mx-auto">
          {onBackClick && (
            <li>
              <Button priority="secondary" onClick={onBackClick}>
                Retour
              </Button>
            </li>
          )}
          {canSkipOnboarding && (
            <li className="ml-auto">
              <Button priority="tertiary no outline" onClick={skipOnboarding}>
                Passer l'introduction
              </Button>
            </li>
          )}
          <li className={!canSkipOnboarding ? "ml-auto" : ""}>
            <Button priority="primary" onClick={onNextClick}>
              {nextButtonLabel}
            </Button>
          </li>
        </ul>
      }
    >
      <div className={classNames("md:max-w-3/4 md:mx-auto", imgSrc && "grid gap-24 grid-cols-2")}>
        {imgSrc && <img src={imgSrc} alt="" aria-hidden={true} />}
        <div className="flex flex-col justify-center">
          <h1 className="text-[32px]">{title}</h1>
          {children}
        </div>
      </div>
    </OnboardingPageLayout>
  );
}
