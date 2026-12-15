import Tooltip from "@codegouvfr/react-dsfr/Tooltip";
import type { ReactNode } from "react";
import React from "react";
import { useForm } from "react-hook-form";
import type { SiteNature, SiteYearlyExpensePurpose } from "shared";
import { sumList, typedFromEntries, typedObjectEntries } from "shared";

import type {
  SiteManagementYearlyExpensesConfig,
  FricheSecurityYearlyExpensesConfig,
} from "@/features/create-site/core/steps/site-management/expenses.functions";
import { getLabelForExpensePurpose } from "@/features/create-site/core/steps/site-management/expenses.functions";
import { formatMoney } from "@/shared/core/format-number/formatNumber";
import BackNextButtonsGroup from "@/shared/views/components/BackNextButtons/BackNextButtons";
import RadioButtons from "@/shared/views/components/RadioButtons/RadioButtons";
import DefaultValuesInputHintText from "@/shared/views/components/form/MonetaryInputsForm/UseSuggestedValueInputHintText";
import UseSuggestedValuesSwitch from "@/shared/views/components/form/MonetaryInputsForm/UseSuggestedValuesSwitch";
import FormRowNumericInput from "@/shared/views/components/form/NumericInput/FormRowNumericInput";
import WizardFormLayout from "@/shared/views/layout/WizardFormLayout/WizardFormLayout";

import SiteYearlyExpensesFormSuggestionsExplanation from "./SiteYearlyExpensesFormSuggestionsExplanation";

type YearlyExpenseBearer = "owner" | "tenant";
type FormExpense = { amount?: number | undefined; bearer?: YearlyExpenseBearer };
export type FormValues = Record<SiteYearlyExpensePurpose, FormExpense>;

type Props = {
  hasTenant: boolean;
  siteNature: SiteNature;
  siteManagementYearlyExpensesConfig: SiteManagementYearlyExpensesConfig;
  siteSecurityExpensesConfig: FricheSecurityYearlyExpensesConfig;
  currentValues: FormValues;
  suggestions: {
    values: FormValues;
  };
  onSubmit: (data: FormValues) => void;
  onBack: () => void;
};

const getLabelForExpense = (purpose: SiteYearlyExpensePurpose): NonNullable<ReactNode> => {
  switch (purpose) {
    case "propertyTaxes":
    case "operationsTaxes":
    case "taxes":
    case "rent":
    case "accidentsCost":
    case "otherOperationsCosts":
      return getLabelForExpensePurpose(purpose);
    case "maintenance":
      return (
        <>
          {getLabelForExpensePurpose("maintenance")}
          <Tooltip
            kind="click"
            title="L’entretien peut consister en la tonte d’espaces verts ou la taille de haies, la réparation d’actes de vandalisme ou parfois le maintien hors gel de bâtiments. Sauf en cas de défaillance de l'exploitant (faillite, liquidation judiciaire, etc.) les
      dépenses d'entretien sont à la charge de ce dernier."
            id="maintenance-expenses-info"
          />
        </>
      );
    case "otherManagementCosts":
      return (
        <>
          {getLabelForExpensePurpose("otherManagementCosts")}
          <Tooltip
            kind="click"
            title="Par exemple, le maintien de bâtiments en bon état (ex&nbsp;: chauffage pour éviter le gel
          de canalisation ou la dégradation liée l'humidité), la taille de la végétation ou encore
          le règlement des factures d'eau ou d'électricité."
            id="other-management-expenses-info"
          />
        </>
      );
    case "security":
      return (
        <>
          {getLabelForExpensePurpose("security")}
          <Tooltip
            kind="click"
            title="Sauf en cas de défaillance de l'exploitant (faillite, liquidation judiciaire, etc.) les
      dépenses de gardiennage sont à la charge de ce dernier."
            id="security-expenses-info"
          />
        </>
      );
    case "illegalDumpingCost":
      return (
        <>
          {getLabelForExpensePurpose("illegalDumpingCost")}
          <Tooltip
            kind="click"
            title={
              <span>
                Le dépot sauvage est l’abandon de déchets par des personnes (particuliers ou
                entreprises), soit sur un terrain privé sans l’accord de son propriétaire, soit dans
                l’espace public en dehors des endroits autorisés. <br />
                L'enquête menée en 2019 par l'ADEME indique un ratio moyen de 4,7 kg/hab/an et un
                coût moyen de 900 €/tonne (Nb&nbsp;: bien qu'on relève une occurrence non
                négligeable de dépenses plus élevées (500 à 1000 €/tonne voire supérieurs à 1000
                €/tonne), qui peuvent être liés à des typologies de déchets particulières (déchets
                dangereux, encombrants) ou à des besoins de gestion (évacuation ou traitement)
                spécifiques, une majorité des valeurs répertoriées sont comprises entre 100 et 500
                €/tonne).
                <br />
                <br />
                Sauf en cas de défaillance de l'exploitant (faillite, liquidation judiciaire, etc.)
                les dépenses de d'enlèvement de déchets sont à la charge de ce dernier.
              </span>
            }
            id="illegal-dumping-expenses-info"
          />
        </>
      );
    case "otherSecuringCosts":
      return (
        <>
          {getLabelForExpensePurpose("otherSecuringCosts")}
          <Tooltip
            kind="click"
            title="La sécurisation peut aussi passer, par exemple, par la mise en place de portail, clôture
            ou de cadenas, voire de protections sur les parties vitrées."
            id="other-security-expenses-info"
          />
        </>
      );
  }
};

const getBearerLabel = (bearer: "tenant" | "owner", siteNature: SiteNature) => {
  if (bearer === "owner") {
    return "À la charge du propriétaire";
  }
  return siteNature === "FRICHE" ? "À la charge du locataire" : "À la charge de l'exploitant";
};

const getTitle = (siteNature: SiteNature): string => {
  const baseTitle = `💸 Dépenses annuelles liées`;
  switch (siteNature) {
    case "FRICHE":
      return `${baseTitle} à la friche`;
    case "AGRICULTURAL_OPERATION":
      return `${baseTitle} à l'exploitation`;
    case "NATURAL_AREA":
      return `${baseTitle} à l'espace naturel`;
    case "URBAN_ZONE":
      return `${baseTitle} à la zone urbaine`;
  }
};

export default function SiteYearlyExpensesForm({
  onSubmit,
  onBack,
  siteManagementYearlyExpensesConfig,
  siteSecurityExpensesConfig,
  hasTenant,
  siteNature,
  currentValues,
  suggestions,
}: Props) {
  const emptyValues = typedFromEntries(
    [...siteManagementYearlyExpensesConfig, ...siteSecurityExpensesConfig].map(({ purpose }) => [
      purpose,
      { amount: undefined, bearer: undefined },
    ]),
  );

  const { handleSubmit, watch, register, control, formState, reset, setValue } =
    useForm<FormValues>({
      values: currentValues,
      defaultValues: emptyValues,
    });

  const expenseBearerOptions = [
    {
      label: getBearerLabel("tenant", siteNature),
      value: "tenant",
    },
    { label: getBearerLabel("owner", siteNature), value: "owner" },
  ];

  const title = getTitle(siteNature);

  const formValues = watch();

  const hasNoValuesFilled =
    typedObjectEntries(formValues).filter(([, value]) => typeof value?.amount === "number")
      .length === 0;

  const suggestedSwitchChecked = typedObjectEntries(formValues).every(
    ([name, value]) => suggestions?.values?.[name].amount === value.amount,
  );

  return (
    <WizardFormLayout title={title}>
      <form onSubmit={handleSubmit(onSubmit)}>
        {suggestions?.values && (
          <UseSuggestedValuesSwitch
            checked={suggestedSwitchChecked}
            badge={
              <>
                Valeur totale estimée:{" "}
                {formatMoney(
                  sumList(typedObjectEntries(suggestions.values).map(([, val]) => val.amount ?? 0)),
                )}
              </>
            }
            modalContent={{
              type: "node",
              children: <SiteYearlyExpensesFormSuggestionsExplanation siteNature={siteNature} />,
            }}
            onChange={(checked: boolean) => {
              if (checked) {
                reset(suggestions.values);
                return;
              }
              reset(suggestedSwitchChecked ? emptyValues : currentValues);
            }}
          />
        )}
        {siteSecurityExpensesConfig.length > 0 && (
          <h3 className="mb-0!">
            {siteNature === "AGRICULTURAL_OPERATION" ? "Exploitation du site" : "Gestion du site"}
          </h3>
        )}

        {siteManagementYearlyExpensesConfig.map(({ purpose, fixedBearer }) => {
          const amountEntered = !!formValues[purpose]?.amount;
          const askForBearer = fixedBearer === null && amountEntered;
          const bearerError = formState.errors[purpose]?.bearer;
          return (
            <React.Fragment key={purpose}>
              <FormRowNumericInput
                controller={{ name: `${purpose}.amount`, control }}
                hintText={
                  fixedBearer && hasTenant ? getBearerLabel(fixedBearer, siteNature) : undefined
                }
                addonText="€ / an"
                label={getLabelForExpense(purpose)}
                hintInputText={
                  suggestions?.values ? (
                    <DefaultValuesInputHintText
                      defaultValue={suggestions.values[purpose]?.amount}
                      value={formValues[purpose]?.amount}
                      resetField={() => {
                        setValue(`${purpose}.amount`, suggestions.values[purpose]?.amount);
                      }}
                    />
                  ) : undefined
                }
              />

              {askForBearer && (
                <RadioButtons
                  error={bearerError}
                  {...register(`${purpose}.bearer`, {
                    required: "Cette information est obligatoire.",
                  })}
                  options={expenseBearerOptions}
                />
              )}
            </React.Fragment>
          );
        })}

        {siteSecurityExpensesConfig.length > 0 && (
          <>
            <h3 className="mb-0! mt-6">Sécurisation du site</h3>
            {siteSecurityExpensesConfig.map(({ purpose, fixedBearer }) => {
              const amountEntered = !!formValues[purpose]?.amount;
              const askForBearer = fixedBearer === null && amountEntered;
              const amountError = formState.errors[purpose]?.amount;
              const bearerError = formState.errors[purpose]?.bearer;
              return (
                <React.Fragment key={purpose}>
                  <FormRowNumericInput
                    controller={{ name: `${purpose}.amount`, control }}
                    state={amountError ? "error" : "default"}
                    stateRelatedMessage={amountError?.message}
                    label={getLabelForExpense(purpose)}
                    hintText={
                      hasTenant && fixedBearer ? getBearerLabel(fixedBearer, siteNature) : undefined
                    }
                    addonText="€ / an"
                    hintInputText={
                      suggestions?.values ? (
                        <DefaultValuesInputHintText
                          defaultValue={suggestions.values[purpose]?.amount}
                          value={formValues[purpose]?.amount}
                          resetField={() => {
                            setValue(`${purpose}.amount`, suggestions.values[purpose]?.amount);
                          }}
                        />
                      ) : undefined
                    }
                  />
                  {askForBearer && (
                    <RadioButtons
                      error={bearerError}
                      {...register(`${purpose}.bearer`, {
                        required: "Cette information est obligatoire.",
                      })}
                      options={expenseBearerOptions}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </>
        )}

        <BackNextButtonsGroup
          onBack={onBack}
          nextLabel={hasNoValuesFilled ? "Passer" : "Valider"}
        />
      </form>
    </WizardFormLayout>
  );
}
