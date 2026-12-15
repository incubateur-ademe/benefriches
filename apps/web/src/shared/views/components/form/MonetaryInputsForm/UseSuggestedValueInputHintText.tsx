import { fr } from "@codegouvfr/react-dsfr";

import classNames from "@/shared/views/clsx";

type Props = {
  resetField: () => void;
  defaultValue: number | undefined;
  value: number | undefined;
};
export default ({ defaultValue, value, resetField }: Props) => {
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
