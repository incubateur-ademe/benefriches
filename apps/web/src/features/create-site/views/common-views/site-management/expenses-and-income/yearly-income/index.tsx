import { useAppSelector } from "@/app/hooks/store.hooks";
import type { StepCompletionPayload } from "@/features/create-site/core/custom/custom.actions";
import { useCustomSiteForm } from "@/features/create-site/views/site-form/useCustomSiteForm";

import SiteYearlyIncomeForm, { type FormValues } from "./SiteYearlyIncomeForm";
import { mapFormDataToIncomes } from "./mappers";

const mapProps = (
  onBack: () => void,
  onRequestStepCompletion: (payload: StepCompletionPayload) => void,
  dataView: { currentValues: FormValues; suggestedValues: FormValues },
) => {
  return {
    currentValues: dataView.currentValues,
    suggestions: { values: dataView.suggestedValues },
    onBack,
    onSubmit: (formData: FormValues) => {
      onRequestStepCompletion({
        stepId: "YEARLY_INCOME",
        answers: mapFormDataToIncomes(formData),
      });
    },
  };
};

function SiteYearlyIncomeFormContainer() {
  const { onBack, onRequestStepCompletion, selectYearlyIncomeFormViewData } = useCustomSiteForm();
  const dataView = useAppSelector(selectYearlyIncomeFormViewData);

  return <SiteYearlyIncomeForm {...mapProps(onBack, onRequestStepCompletion, dataView)} />;
}

export default SiteYearlyIncomeFormContainer;
