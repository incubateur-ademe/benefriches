import { useEffect, useRef, type ReactElement, type ReactNode } from "react";
import { useForm, type UseFormSetValue } from "react-hook-form";
import { typedObjectEntries } from "shared";
import { sumObjectValues } from "shared";

import { formatMoney } from "@/shared/core/format-number/formatNumber";
import BackNextButtonsGroup from "@/shared/views/components/BackNextButtons/BackNextButtons";
import DefaultValuesInputHintText from "@/shared/views/components/form/MonetaryInputsForm/UseSuggestedValueInputHintText";
import UseSuggestedValuesSwitch from "@/shared/views/components/form/MonetaryInputsForm/UseSuggestedValuesSwitch";
import FormRowNumericInput from "@/shared/views/components/form/NumericInput/FormRowNumericInput";
import RowNumericInput from "@/shared/views/components/form/NumericInput/RowNumericInput";
import WizardFormLayout from "@/shared/views/layout/WizardFormLayout/WizardFormLayout";

import type { SuggestedValuesModalContentProps } from "./SuggestedValuesModalContent";

type Props<TFieldKey extends string> = {
  title: ReactNode;
  addonText?: string;
  fields: {
    name: TFieldKey;
    label: string;
    info?: ReactNode;
  }[];
  currentValues: Record<TFieldKey, number | undefined> | undefined;
  suggestions?: {
    values: Record<TFieldKey, number | undefined> | undefined;
    explanation?:
      | { type: "lazyMdx"; files: SuggestedValuesModalContentProps["contents"] }
      | { type: "node"; children: ReactNode };
    fallback?: ReactNode;
  };
  onFieldChange?: {
    field: TFieldKey;
    cb: (
      formData: FormValues,
      setValue: UseFormSetValue<Record<TFieldKey, number | undefined>>,
    ) => void;
  }[];
  onSubmit: (data: Record<TFieldKey, number | undefined>) => void;
  onBack: () => void;
};

type FormValues = Record<string, number | undefined>;

const fromEntries = <K extends PropertyKey, V>(entries: Iterable<readonly [K, V]>) =>
  Object.fromEntries(entries) as Record<K, V>;

const MonetaryInputsFormInner = ({
  title,
  fields,
  currentValues,
  onSubmit,
  onBack,
  onFieldChange,
  suggestions,
  addonText = "€",
}: Props<string>) => {
  const emptyValues = fromEntries(fields.map(({ name }) => [name, undefined]));

  const { handleSubmit, control, watch, setValue, reset, formState } = useForm<FormValues>({
    defaultValues: emptyValues,
    values: currentValues,
  });

  const formValues = watch();

  const hasNoValuesFilled =
    typedObjectEntries(formValues).filter(([, value]) => typeof value === "number").length === 0;

  const suggestedSwitchChecked = typedObjectEntries(formValues).every(
    ([name, value]) => suggestions?.values?.[name] === value,
  );

  const onFieldChangeRef = useRef(onFieldChange);
  useEffect(() => {
    onFieldChangeRef.current = onFieldChange;
  });

  useEffect(() => {
    if (!formState.isReady) return;

    const subscription = watch((formData, { name, type }) => {
      // type === "change" : uniquement les modifications utilisateur
      if (!name || type !== "change") return;

      onFieldChangeRef.current
        ?.filter(({ field }) => field === name)
        .forEach(({ cb }) => {
          cb(formData, setValue);
        });
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [watch, setValue, formState.isReady]);

  return (
    <WizardFormLayout title={title}>
      <form onSubmit={handleSubmit(onSubmit)}>
        {suggestions?.values ? (
          <UseSuggestedValuesSwitch
            defaultChecked={suggestedSwitchChecked}
            badge={<>Valeur totale estimée: {formatMoney(sumObjectValues(suggestions.values))}</>}
            modalContent={suggestions?.explanation}
            onChange={(checked: boolean) => {
              if (checked) {
                reset(suggestions.values);
                return;
              }
              reset(suggestedSwitchChecked ? emptyValues : currentValues);
            }}
          />
        ) : (
          suggestions?.fallback
        )}

        {fields.map(({ label, name, info }) => (
          <FormRowNumericInput
            controller={{ name, control }}
            key={name}
            addonText={addonText}
            label={
              <>
                {label} {info}
              </>
            }
            hintInputText={
              suggestions?.values ? (
                <DefaultValuesInputHintText
                  name={name}
                  defaultValues={suggestions.values}
                  value={formValues[name]}
                  resetField={() => {
                    setValue(name, suggestions.values?.[name]);
                  }}
                />
              ) : undefined
            }
          />
        ))}

        <RowNumericInput
          label={<span className="font-medium text-dsfr-text-label-grey">Total</span>}
          addonText={addonText}
          nativeInputProps={{
            value: new Intl.NumberFormat("fr-FR").format(sumObjectValues(formValues)),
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

const MonetaryInputsForm = MonetaryInputsFormInner as <TFieldKey extends string>(
  props: Props<TFieldKey>,
) => ReactElement;

export default MonetaryInputsForm;
