import { fr } from "@codegouvfr/react-dsfr";
import type { FieldValues } from "react-hook-form";

import classNames from "@/shared/views/clsx";

type Props<FieldValues> = {
  resetField: () => void;
  defaultValues: FieldValues | undefined;
  value: number | undefined;
  name: keyof FieldValues;
};
export default <TFieldValues extends FieldValues = FieldValues>({
  defaultValues,
  value,
  name,
  resetField,
}: Props<TFieldValues>) => {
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
          resetField();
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
