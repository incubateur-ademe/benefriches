import { fr } from "@codegouvfr/react-dsfr";

import { routes } from "@/app/router";
import classNames from "@/shared/views/clsx";

import { TILE_SHELL_CLASSES } from "./tileShell";

type Props = {
  siteId: string;
};

function NewProjectTile({ siteId }: Props) {
  return (
    <a
      {...routes.createProject({ siteId }).link}
      className={classNames(
        TILE_SHELL_CLASSES,
        "items-center justify-center gap-3 text-center",
        "border border-dashed border-(--border-action-high-blue-france)",
        "text-(--text-action-high-blue-france) font-bold",
        "bg-none hover:bg-(--background-default-grey-hover)",
      )}
    >
      <span className={fr.cx("fr-icon-add-line", "fr-icon--lg")} aria-hidden="true" />
      <span className="max-w-40">Évaluer un nouveau projet sur ce site</span>
    </a>
  );
}

export default NewProjectTile;
