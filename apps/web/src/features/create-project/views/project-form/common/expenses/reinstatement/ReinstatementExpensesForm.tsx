import { fr } from "@codegouvfr/react-dsfr";
import Tooltip from "@codegouvfr/react-dsfr/Tooltip";
import type { MDXComponents } from "mdx/types";
import { lazy, type LazyExoticComponent, type ReactNode } from "react";
import { useForm, type UseFormResetField } from "react-hook-form";
import { typedObjectEntries } from "shared";
import { sumObjectValues } from "shared";

import { extractEmoji } from "@/features/projects/views/impact-description-modals/modal-charts/modalBarChartValueFormat";
import { heading } from "@/features/projects/views/shared/impacts/documentation/mdxComponents";
import { formatMoney } from "@/shared/core/format-number/formatNumber";
import classNames from "@/shared/views/clsx";
import BackNextButtonsGroup from "@/shared/views/components/BackNextButtons/BackNextButtons";
import DefaultValueSwitch from "@/shared/views/components/form/DefaultValuesSwitch/DefaultValueSwitch";
import FormRowNumericInput from "@/shared/views/components/form/NumericInput/FormRowNumericInput";
import RowNumericInput from "@/shared/views/components/form/NumericInput/RowNumericInput";
import WizardFormLayout from "@/shared/views/layout/WizardFormLayout/WizardFormLayout";

import SustainableSoilsReinstatementInfoButton from "./SustainableSoilsReinstatementInfoButton";

const dialogComponents = {
  ProjectFeature: ({ label }: { label: string }) => <p className="font-semibold">{label}</p>,
  SiteFeature: ({ label }: { label: string }) => <p className="font-semibold">{label}</p>,
  h1: heading("h3", "text-xl pt-4"),
  h2: heading("h4", "text-lg mb-3"),
  h3: heading("h5", "text-base mb-4"),
  h4: heading("h6", "text-base mb-4"),
  h5: heading("span", "text-base"),
};

type ExpenseInput = {
  name: keyof FormValues;
  info?: ReactNode;
  label: string;
  modalInfo?: {
    anchor: string;
    Component: LazyExoticComponent<ModalComponentType>;
  };
};
type ModalComponentType = React.ComponentType<{ components?: MDXComponents }>;

const REINSTATEMENT_EXPENSES_INPUTS: ExpenseInput[] = [
  {
    name: "asbestosRemovalAmount",
    label: "Désamiantage",
  },
  {
    name: "remediationAmount",
    label: "✨ Dépollution des sols",
    modalInfo: {
      anchor: "#depollution-des-sols",
      Component: lazy<ModalComponentType>(
        () =>
          import("@/features/projects/views/impact-description-modals/mdx-component/economic-balance/site_reinstatement-remediation.mdx"),
      ),
    },
  },
  {
    name: "demolitionAmount",
    info: (
      <Tooltip title="Démantèlement sélectif d'un bâtiment, effectué de manière à récupérer certains de ses éléments constitutifs en vue de leur réemploi ou de leur recyclage" />
    ),
    label: "🧱 Déconstruction",
    modalInfo: {
      anchor: "#deconstruction",
      Component: lazy<ModalComponentType>(
        () =>
          import("@/features/projects/views/impact-description-modals/mdx-component/economic-balance/site_reinstatement-demolition.mdx"),
      ),
    },
  },
  {
    name: "deimpermeabilizationAmount",
    label: "🌧️ Désimperméabilisation",
    modalInfo: {
      anchor: "#desimpermeabilisation",
      Component: lazy<ModalComponentType>(
        () =>
          import("@/features/projects/views/impact-description-modals/mdx-component/economic-balance/site_reinstatement-deimpermeabilization.mdx"),
      ),
    },
  },
  {
    name: "wasteCollectionAmount",
    label: "♻️ Évacuation et traitement des déchets",
  },
  {
    name: "sustainableSoilsReinstatementAmount",
    info: <SustainableSoilsReinstatementInfoButton />,
    label: "🌱 Restauration écologique des sols",
  },
  {
    name: "otherReinstatementExpenseAmount",
    label: "🏗️ Autres dépenses de remise en état",
    modalInfo: {
      anchor: "#autres-depenses-de-remise-en-etat",
      Component: lazy<ModalComponentType>(
        () =>
          import("@/features/projects/views/impact-description-modals/mdx-component/economic-balance/site_reinstatement-other_reinstatement.mdx"),
      ),
    },
  },
] as const;

const REINSTATEMENT_EXPENSES_EXPLAINATION = REINSTATEMENT_EXPENSES_INPUTS.filter(
  ({ modalInfo }) => modalInfo,
);

const DefaultValuesModalContent = () => {
  return (
    <>
      <ul>
        {REINSTATEMENT_EXPENSES_EXPLAINATION.map(({ label, modalInfo }) => (
          <li key={modalInfo?.anchor}>
            <a className="fr-btn fr-btn--sm fr-btn--tertiary-no-outline" href={modalInfo?.anchor}>
              {label}
            </a>
          </li>
        ))}
      </ul>

      {REINSTATEMENT_EXPENSES_EXPLAINATION.map(
        ({ modalInfo }) =>
          modalInfo && (
            <modalInfo.Component key={modalInfo?.anchor} components={dialogComponents} />
          ),
      )}
    </>
  );
};

type Props = {
  currentValues: FormValues | undefined;
  defaultValues: FormValues | undefined;
  onSubmit: (data: FormValues) => void;
  onBack: () => void;
  hasProjectedDecontamination: boolean;
};

export type FormValues = {
  wasteCollectionAmount?: number;
  asbestosRemovalAmount?: number;
  demolitionAmount?: number;
  remediationAmount?: number;
  deimpermeabilizationAmount?: number;
  sustainableSoilsReinstatementAmount?: number;
  otherReinstatementExpenseAmount?: number;
};

const getInputHintText = ({
  defaultValues,
  value,
  name,
  resetField,
}: {
  resetField: UseFormResetField<FormValues>;
  defaultValues: Props["defaultValues"];
  value: number | undefined;
  name: keyof FormValues;
}) => {
  if (!defaultValues) {
    return undefined;
  }
  const defaultValue = defaultValues[name];
  if (defaultValue && value === defaultValue) {
    return (
      <span
        className={classNames(
          "text-benefriches-dark",
          "fr-icon-value-computed",
          fr.cx("fr-icon--sm", "fr-btn--icon-right"),
        )}
      >
        Valeur moyenne
      </span>
    );
  }
  if (defaultValue) {
    return (
      <button
        className="fr-link  fr-link--xs"
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
          resetField(name);
        }}
      >
        {value ? "Remettre la valeur moyenne" : "Appliquer la valeur moyenne"}
      </button>
    );
  }
  if (!value) {
    return <span className="text-grey-main">Pas de valeur moyenne disponible</span>;
  }
};

const EMPTY_VALUES = {
  wasteCollectionAmount: undefined,
  asbestosRemovalAmount: undefined,
  demolitionAmount: undefined,
  remediationAmount: undefined,
  deimpermeabilizationAmount: undefined,
  sustainableSoilsReinstatementAmount: undefined,
  otherReinstatementExpenseAmount: undefined,
};

const ReinstatementsExpensesForm = ({
  defaultValues,
  currentValues,
  onSubmit,
  onBack,
  hasProjectedDecontamination,
}: Props) => {
  const { handleSubmit, control, watch, reset, setValue } = useForm<FormValues>({
    defaultValues: EMPTY_VALUES,
    values: {
      wasteCollectionAmount: currentValues?.wasteCollectionAmount,
      asbestosRemovalAmount: currentValues?.asbestosRemovalAmount,
      demolitionAmount: currentValues?.demolitionAmount,
      remediationAmount: currentValues?.remediationAmount,
      deimpermeabilizationAmount: currentValues?.deimpermeabilizationAmount,
      sustainableSoilsReinstatementAmount: currentValues?.sustainableSoilsReinstatementAmount,
      otherReinstatementExpenseAmount: currentValues?.otherReinstatementExpenseAmount,
    },
  });

  const allExpenses = watch();

  const hasNoValuesFilled =
    typedObjectEntries(allExpenses).filter(([, value]) => typeof value === "number").length === 0;

  const defaultChecked = typedObjectEntries(allExpenses).every(
    ([name, value]) => defaultValues?.[name] === value,
  );

  const inputs = !hasProjectedDecontamination
    ? REINSTATEMENT_EXPENSES_INPUTS.filter(({ name }) => name !== "remediationAmount")
    : REINSTATEMENT_EXPENSES_INPUTS;

  return (
    <WizardFormLayout title="Dépenses de travaux de remise en état de la friche">
      <form onSubmit={handleSubmit(onSubmit)}>
        {defaultValues ? (
          <DefaultValueSwitch
            ModalContent={<DefaultValuesModalContent />}
            defaultChecked={defaultChecked}
            badge={<>Valeur totale estimée: {formatMoney(sumObjectValues(defaultValues))}</>}
            onChange={(checked) => {
              if (checked) {
                reset(defaultValues);
                return;
              }
              reset(defaultChecked ? EMPTY_VALUES : currentValues);
            }}
          />
        ) : undefined}

        {inputs.map(({ label, name, info }) => (
          <FormRowNumericInput
            controller={{ name, control }}
            key={name}
            addonText="€"
            label={
              <>
                {label.replace(extractEmoji(label) ?? "", "")} {info}
              </>
            }
            hintInputText={getInputHintText({
              defaultValues,
              value: allExpenses[name],
              resetField: () => {
                setValue(name, defaultValues?.[name]);
              },
              name,
            })}
          />
        ))}

        <RowNumericInput
          label={<span className="font-medium text-dsfr-text-label-grey">Total</span>}
          addonText="€"
          nativeInputProps={{
            value: new Intl.NumberFormat("fr-FR").format(sumObjectValues(allExpenses)),
          }}
          disabled
        />

        <BackNextButtonsGroup
          onBack={onBack}
          nextLabel={hasNoValuesFilled ? "Passer" : "Valider"}
        />
      </form>
    </WizardFormLayout>
  );
};

export default ReinstatementsExpensesForm;
