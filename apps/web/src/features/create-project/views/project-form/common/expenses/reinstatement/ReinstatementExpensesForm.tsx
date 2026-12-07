import Tooltip from "@codegouvfr/react-dsfr/Tooltip";
import { lazy, type ReactNode } from "react";

import MonetaryInputsForm from "@/shared/views/components/form/MonetaryInputsForm/MonetaryInputsForm";
import type {
  SuggestedValuesModalContentProps,
  SuggestedValuesModalComponentType,
} from "@/shared/views/components/form/MonetaryInputsForm/SuggestedValuesModalContent";

import SustainableSoilsReinstatementInfoButton from "./SustainableSoilsReinstatementInfoButton";

type ExpenseInput = {
  name: keyof FormValues;
  info?: ReactNode;
  label: string;
  contentFile?: SuggestedValuesModalContentProps["contents"][number];
};
type ExpenseInputWithModal = ExpenseInput & {
  contentFile: NonNullable<ExpenseInput["contentFile"]>;
};

const REINSTATEMENT_EXPENSES_INPUTS = [
  {
    name: "asbestosRemovalAmount",
    label: "Désamiantage",
  },
  {
    name: "remediationAmount",
    label: "Dépollution des sols",
    contentFile: lazy<SuggestedValuesModalComponentType>(
      () =>
        import("@/features/projects/views/impact-description-modals/mdx-component/economic-balance/site_reinstatement-remediation.mdx"),
    ),
  },
  {
    name: "demolitionAmount",
    info: (
      <Tooltip title="Démantèlement sélectif d'un bâtiment, effectué de manière à récupérer certains de ses éléments constitutifs en vue de leur réemploi ou de leur recyclage" />
    ),
    label: "Déconstruction",
    contentFile: lazy<SuggestedValuesModalComponentType>(
      () =>
        import("@/features/projects/views/impact-description-modals/mdx-component/economic-balance/site_reinstatement-demolition.mdx"),
    ),
  },
  {
    name: "deimpermeabilizationAmount",
    label: "Désimperméabilisation",
    contentFile: lazy<SuggestedValuesModalComponentType>(
      () =>
        import("@/features/projects/views/impact-description-modals/mdx-component/economic-balance/site_reinstatement-deimpermeabilization.mdx"),
    ),
  },
  {
    name: "wasteCollectionAmount",
    label: "Évacuation et traitement des déchets",
  },
  {
    name: "sustainableSoilsReinstatementAmount",
    info: <SustainableSoilsReinstatementInfoButton />,
    label: "Restauration écologique des sols",
  },
  {
    name: "otherReinstatementExpenseAmount",
    label: "Autres dépenses de remise en état",
    contentFile: lazy<SuggestedValuesModalComponentType>(
      () =>
        import("@/features/projects/views/impact-description-modals/mdx-component/economic-balance/site_reinstatement-other_reinstatement.mdx"),
    ),
  },
] satisfies ExpenseInput[];

const REINSTATEMENT_EXPENSES_EXPLAINATION = REINSTATEMENT_EXPENSES_INPUTS.filter(
  (item): item is Extract<(typeof REINSTATEMENT_EXPENSES_INPUTS)[number], ExpenseInputWithModal> =>
    !!item.contentFile,
);

type Props = {
  currentValues: FormValues | undefined;
  defaultValues: FormValues | undefined;
  onSubmit: (data: FormValues) => void;
  onBack: () => void;
  hasProjectedDecontamination: boolean;
  expensesSummary: { label: string; value?: number; current: boolean }[];
};

export type FormValues = {
  wasteCollectionAmount: number | undefined;
  asbestosRemovalAmount: number | undefined;
  demolitionAmount: number | undefined;
  remediationAmount: number | undefined;
  deimpermeabilizationAmount: number | undefined;
  sustainableSoilsReinstatementAmount: number | undefined;
  otherReinstatementExpenseAmount: number | undefined;
};

const ReinstatementsExpensesForm = ({
  defaultValues,
  currentValues,
  onSubmit,
  onBack,
  hasProjectedDecontamination,
  expensesSummary,
}: Props) => {
  const fields = !hasProjectedDecontamination
    ? REINSTATEMENT_EXPENSES_INPUTS.filter(({ name }) => name !== "remediationAmount")
    : REINSTATEMENT_EXPENSES_INPUTS;

  return (
    <MonetaryInputsForm
      title="Dépenses de travaux de remise en état de la friche"
      onSubmit={onSubmit}
      onBack={onBack}
      fields={fields}
      currentValues={currentValues}
      suggestions={{
        values: defaultValues,
        explanation: {
          type: "lazyMdx",
          files: REINSTATEMENT_EXPENSES_EXPLAINATION.map(({ contentFile }) => contentFile),
        },
      }}
      chartTitle="Dépenses"
      chartData={expensesSummary}
      chartColor="negative"
    />
  );
};

export default ReinstatementsExpensesForm;
