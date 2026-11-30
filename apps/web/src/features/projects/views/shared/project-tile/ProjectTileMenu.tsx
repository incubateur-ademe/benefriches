import Button from "@codegouvfr/react-dsfr/Button";
import { Menu, MenuButton, MenuItems } from "@headlessui/react";
import { Fragment } from "react";

import classNames from "@/shared/views/clsx";
import MenuItemButton from "@/shared/views/components/Menu/MenuItemButton";
import { MENU_ITEMS_CLASSES } from "@/shared/views/components/Menu/classes";

type Props = {
  projectName: string;
  archiveDialogId: string;
  onEvaluateVariant?: () => void;
};

function ProjectTileMenu({ projectName, archiveDialogId, onEvaluateVariant }: Props) {
  return (
    <Menu>
      <MenuButton as={Fragment}>
        <Button
          priority="secondary"
          size="small"
          iconId="fr-icon-more-fill"
          title={`Plus d'actions sur le projet ${projectName}`}
        />
      </MenuButton>
      <MenuItems anchor="bottom end" transition className={classNames("z-40", MENU_ITEMS_CLASSES)}>
        {onEvaluateVariant && (
          <MenuItemButton iconId="ri-file-copy-line" onClick={onEvaluateVariant}>
            Évaluer une variante <span className="fr-sr-only">du projet {projectName}</span>
          </MenuItemButton>
        )}
        <MenuItemButton
          iconId="fr-icon-delete-line"
          className="text-error-ultradark"
          nativeButtonProps={{
            "aria-controls": archiveDialogId,
            "data-fr-opened": true,
          }}
        >
          Supprimer <span className="fr-sr-only">le projet {projectName}</span>
        </MenuItemButton>
      </MenuItems>
    </Menu>
  );
}

export default ProjectTileMenu;
