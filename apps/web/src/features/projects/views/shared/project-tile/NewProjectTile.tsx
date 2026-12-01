import { fr } from "@codegouvfr/react-dsfr";

import { routes } from "@/app/router";
import classNames from "@/shared/views/clsx";

import { DASHED_ACTION_TILE_CLASSES } from "./tileShell";

type Props = {
  siteId: string;
};

function NewProjectTile({ siteId }: Props) {
  return (
    <a
      {...routes.createProject({ siteId }).link}
      className={classNames(DASHED_ACTION_TILE_CLASSES)}
    >
      <span className={fr.cx("fr-icon-add-line", "fr-icon--lg")} aria-hidden="true" />
      <span className="max-w-40">Évaluer un nouveau projet sur ce site</span>
    </a>
  );
}

export default NewProjectTile;
