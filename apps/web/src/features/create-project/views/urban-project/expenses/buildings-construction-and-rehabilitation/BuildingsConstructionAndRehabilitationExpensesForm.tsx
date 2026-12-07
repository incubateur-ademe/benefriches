import MonetaryInputsForm from "@/shared/views/components/form/MonetaryInputsForm/MonetaryInputsForm";

type BuildingsConstructionAndRehabilitationExpensesFormValues = {
  technicalStudiesAndFees?: number;
  buildingsConstructionWorks?: number;
  buildingsRehabilitationWorks?: number;
  otherConstructionExpenses?: number;
};

type Props = {
  currentValues?: BuildingsConstructionAndRehabilitationExpensesFormValues;
  onSubmit: (data: BuildingsConstructionAndRehabilitationExpensesFormValues) => void;
  onBack: () => void;
  hasConstruction: boolean;
  hasRehabilitation: boolean;
  expensesSummary: { label: string; value?: number; current: boolean }[];
};

export default function BuildingsConstructionAndRehabilitationExpensesForm({
  currentValues,
  onSubmit,
  onBack,
  hasConstruction,
  hasRehabilitation,
  expensesSummary,
}: Props) {
  return (
    <MonetaryInputsForm
      title="Dépenses de construction et de réhabilitation des bâtiments"

      onSubmit={onSubmit}
      onBack={onBack}
      currentValues={currentValues}
      fields={[
        {
          name: "technicalStudiesAndFees",
          label: "Études et honoraires techniques",
        },
        {
          name: "buildingsConstructionWorks",
          label: "Travaux de construction des bâtiments",
        },
        {
          name: "buildingsRehabilitationWorks",
          label: "Travaux de réhabilitation des bâtiments",
        },
        {
          name: "otherConstructionExpenses",
          label: "Autres dépenses de construction ou de réhabilitation",
        },
      ].filter(({ name }) =>
        name === "buildingsConstructionWorks"
          ? hasConstruction
          : name === "buildingsRehabilitationWorks"
            ? hasRehabilitation
            : true,
      )}
      chartTitle="Dépenses"
      chartData={expensesSummary}
      chartColor="negative"
    />
  );
}
