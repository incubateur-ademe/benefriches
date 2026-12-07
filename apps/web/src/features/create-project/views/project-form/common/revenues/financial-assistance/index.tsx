import type { FinancialAssistanceRevenue } from "shared";
import { typedObjectEntries } from "shared";

import MonetaryInputsForm from "@/shared/views/components/form/MonetaryInputsForm/MonetaryInputsForm";

const mapFormValuesToFinancialAssistanceRevenues = (
  formData: FormValues,
): FinancialAssistanceRevenue[] => {
  const revenues: FinancialAssistanceRevenue[] = [];
  typedObjectEntries(formData).forEach(([source, amount]) => {
    if (!amount) return;
    switch (source) {
      case "localOrRegionalAuthority":
        revenues.push({ amount: amount, source: "local_or_regional_authority_participation" });
        break;
      case "publicSubsidies":
        revenues.push({ amount: amount, source: "public_subsidies" });
        break;
      case "other":
        revenues.push({ amount: amount, source: "other" });
        break;
      default:
        break;
    }
  });
  return revenues;
};
type FormValues = {
  localOrRegionalAuthority: number | undefined;
  publicSubsidies: number | undefined;
  other: number | undefined;
};

type Props = {
  currentValues?: FormValues;
  onSubmit: (data: FinancialAssistanceRevenue[]) => void;
  onBack: () => void;
  revenuesSummary: { label: string; value?: number; current: boolean }[];
};

const FIELDS: { name: keyof FormValues; label: string }[] = [
  {
    name: "localOrRegionalAuthority",
    label: "Participation des collectivités",
  },
  {
    name: "publicSubsidies",
    label: "Subventions publiques",
  },
  {
    name: "other",
    label: "Autres ressources",
  },
] as const;

function ProjectFinancialAssistanceRevenueFormContainer({
  currentValues,
  onBack,
  onSubmit,
  revenuesSummary,
}: Props) {
  return (
    <MonetaryInputsForm
      title="Aides financières"
      fields={FIELDS}
      currentValues={currentValues}
      onBack={onBack}
      onSubmit={(formData: FormValues) => {
        const financialAssistanceRevenues = mapFormValuesToFinancialAssistanceRevenues(formData);
        onSubmit(financialAssistanceRevenues);
      }}
      chartData={revenuesSummary}
      chartTitle="Recettes"
    />
  );
}

export default ProjectFinancialAssistanceRevenueFormContainer;
