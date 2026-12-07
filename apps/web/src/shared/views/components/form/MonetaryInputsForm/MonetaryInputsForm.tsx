import * as Highcharts from "highcharts";
import { HighchartsReact } from "highcharts-react-official";
import { useEffect, useRef, type ReactElement, type ReactNode } from "react";
import { useForm, type UseFormSetValue } from "react-hook-form";
import { typedObjectEntries } from "shared";
import { sumObjectValues } from "shared";

import { formatMoney } from "@/shared/core/format-number/formatNumber";
import { withDefaultChartOptions } from "@/shared/views/charts";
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
  chartData?: { label: string; value?: number; current: boolean }[];
  chartColor?: "negative" | "positive";
  chartTitle?: string;
};

type FormValues = Record<string, number | undefined>;

const fromEntries = <K extends PropertyKey, V>(entries: Iterable<readonly [K, V]>) =>
  Object.fromEntries(entries) as Record<K, V>;

const POSITIVE_COLOR_HC_BG = "[--highcharts-color-0:#57B54B]";
const NEGATIVE_COLOR_HC_BG = "[--highcharts-color-0:#E1301A]";

const MonetaryInputsFormInner = ({
  title,
  fields,
  currentValues,
  onSubmit,
  onBack,
  onFieldChange,
  suggestions,
  addonText = "€",
  chartTitle = "",
  chartColor = "positive",
  chartData,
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

  const isEmpty = (i: number) => chartData?.[i]?.value === undefined;

  const total = sumObjectValues(formValues);

  const serieData = chartData?.map((d) => (d.current ? total : d.value));

  return (
    <WizardFormLayout
      title={title}
      instructions={
        chartData && (
          <HighchartsReact
            containerProps={{
              className: chartColor === "positive" ? POSITIVE_COLOR_HC_BG : NEGATIVE_COLOR_HC_BG,
            }}
            highcharts={Highcharts}
            options={withDefaultChartOptions({
              chart: {
                type: "bar",
                style: { fontFamily: "Marianne, Arial, sans-serif" },
                // 50px par element + title + titre padding bottom
                height: chartData.length * 50 + 32 + 16,
                animation: false,
              },
              title: {
                text: chartTitle,
                align: "left",
                style: { fontSize: 14, fontWeight: "700" },
              },
              legend: { enabled: false },
              credits: { enabled: false },
              tooltip: { enabled: false },

              xAxis: [
                {
                  categories: chartData.map((d) => d.label),
                  lineWidth: 0,
                  tickLength: 0,
                  labels: {
                    reserveSpace: false,
                    align: "left",
                    x: 0,
                    y: -16,
                    style: {
                      fontSize: 12,
                      whiteSpace: "nowrap",
                      textOverflow: "none",
                    },
                    formatter() {
                      const c = isEmpty(this.pos) ? "#8a8a8a" : "#161616";
                      return `<span style="color:${c}">${this.value}</span>`;
                    },
                    useHTML: true,
                  },
                },
                {
                  opposite: true,
                  linkedTo: 0,
                  categories: chartData.map((d) => d.label),
                  lineWidth: 0,
                  tickLength: 0,
                  labels: {
                    reserveSpace: true,
                    align: "right",
                    x: 0,
                    y: 5,
                    style: { fontSize: 12, color: "#161616" },
                    formatter() {
                      const v = serieData?.[this.pos];
                      return v !== undefined ? formatMoney(v) : "";
                    },
                  },
                },
              ],

              yAxis: {
                visible: false,
                min: 0,
                max: serieData
                  ? Math.max(...serieData?.map((item) => (item && item !== 0 ? item : 1)))
                  : 1,
              },
              plotOptions: {
                bar: {
                  pointWidth: 16,
                  borderRadius: 4,
                  borderWidth: 0,
                  minPointLength: 2,
                  groupPadding: 0,
                  pointPadding: 0,
                  enableMouseTracking: false,
                },
                series: {
                  animation: false,
                },
              },

              series: [
                {
                  data: serieData,
                },
              ],
            })}
          />
        )
      }
    >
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
            value: new Intl.NumberFormat("fr-FR").format(total),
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
