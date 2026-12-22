import type { Address } from "shared";

import type { AppDispatch, RootState } from "@/app/store/store";

import { siteCreationInitiated } from "../../steps/introduction/introduction.actions";
import { selectDemoCurrentStep } from "../demo.selectors";
import { nextStepRequested, stepCompletionRequested } from "../demoFactory";
import type { AnswersByStep, DemoAnswerStepId, DemoSiteCreationStep } from "../demoSteps";

/** The address the demo wizard walk answers unless the test overrides DEMO_SITE_ADDRESS. */
export const DEMO_WIZARD_ADDRESS: Address = {
  banId: "31070_p4ur8e",
  value: "Sendere 31350 Blajan",
  city: "Blajan",
  cityCode: "31070",
  postCode: "31350",
  streetName: "Sendere",
  long: 0.664699,
  lat: 43.260859,
};

// A valid, fully-answered friche: what each step is answered with when the test doesn't say.
const DEFAULT_ANSWERS: AnswersByStep = {
  DEMO_SITE_NATURE_SELECTION: { siteNature: "FRICHE" },
  DEMO_SITE_ACTIVITY_SELECTION: { siteNature: "FRICHE", fricheActivity: "INDUSTRY" },
  DEMO_SITE_ADDRESS: { address: DEMO_WIZARD_ADDRESS },
  DEMO_SITE_SURFACE_AREA: { surfaceArea: 15000 },
};

type DemoWizardWalkOptions = {
  /** Answers replacing the default friche answers, per step. */
  answers?: Partial<AnswersByStep>;
  /** Steps left unanswered. */
  omit?: DemoAnswerStepId[];
};

/**
 * Starts a demo site creation and answers its four steps in order (nature, activity, address,
 * surface area), as a user does, so the store is ready for `demoSiteSaved`.
 *
 * Returns the current step read after `nextStepRequested` and after each answered step, through
 * the public `selectDemoCurrentStep` selector.
 */
export const walkDemoWizard = (
  store: { dispatch: AppDispatch; getState: () => RootState },
  { answers = {}, omit = [] }: DemoWizardWalkOptions = {},
): DemoSiteCreationStep[] => {
  const stepAnswers: AnswersByStep = { ...DEFAULT_ANSWERS, ...answers };
  const isAnswered = (stepId: DemoAnswerStepId) => !omit.includes(stepId);

  store.dispatch(siteCreationInitiated({ createMode: "demo" }));
  store.dispatch(nextStepRequested());
  const visitedSteps = [selectDemoCurrentStep(store.getState())];
  const recordCurrentStep = () => visitedSteps.push(selectDemoCurrentStep(store.getState()));

  if (isAnswered("DEMO_SITE_NATURE_SELECTION")) {
    store.dispatch(
      stepCompletionRequested({
        stepId: "DEMO_SITE_NATURE_SELECTION",
        answers: stepAnswers.DEMO_SITE_NATURE_SELECTION,
      }),
    );
    recordCurrentStep();
  }
  if (isAnswered("DEMO_SITE_ACTIVITY_SELECTION")) {
    store.dispatch(
      stepCompletionRequested({
        stepId: "DEMO_SITE_ACTIVITY_SELECTION",
        answers: stepAnswers.DEMO_SITE_ACTIVITY_SELECTION,
      }),
    );
    recordCurrentStep();
  }
  if (isAnswered("DEMO_SITE_ADDRESS")) {
    store.dispatch(
      stepCompletionRequested({
        stepId: "DEMO_SITE_ADDRESS",
        answers: stepAnswers.DEMO_SITE_ADDRESS,
      }),
    );
    recordCurrentStep();
  }
  if (isAnswered("DEMO_SITE_SURFACE_AREA")) {
    store.dispatch(
      stepCompletionRequested({
        stepId: "DEMO_SITE_SURFACE_AREA",
        answers: stepAnswers.DEMO_SITE_SURFACE_AREA,
      }),
    );
    recordCurrentStep();
  }

  return visitedSteps;
};
