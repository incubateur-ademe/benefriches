import Button from "@codegouvfr/react-dsfr/Button";
import { Menu, MenuButton, MenuItems, MenuSeparator } from "@headlessui/react";
import { Fragment } from "react/jsx-runtime";

import { routes } from "@/app/router";
import ArchiveProjectDialogButton from "@/features/archive-project/views/ArchiveProjectDialogButton";
import ArchiveSiteDialog from "@/features/archive-site/views/ArchiveSiteDialog";
import UpdateSiteMenuItem from "@/features/update-site/views/UpdateSiteMenuItem";
import classNames from "@/shared/views/clsx";
import Badge from "@/shared/views/components/Badge/Badge";
import MenuItemButton from "@/shared/views/components/Menu/MenuItemButton";
import { MENU_ITEMS_CLASSES } from "@/shared/views/components/Menu/classes";
import NewProjectTile from "@/shared/views/components/ProjectTile/NewProjectTile";
import ProjectOverviewTile from "@/shared/views/components/ProjectTile/ProjectOverviewTile";

import type { UserSiteEvaluation } from "../../core/types";

type Props = {
  evaluation: UserSiteEvaluation;
  onRemoveProjectFromList: (props: { siteId: string; projectId: string }) => void;
  onRemoveSiteFromList: () => void;
};

const TILE_CLASSNAME = "w-[216px]";

function MyEvaluationItem({ evaluation, onRemoveProjectFromList, onRemoveSiteFromList }: Props) {
  const { siteName, siteId, reconversionProjects, isExpressSite, isEditable, notEditableReason } =
    evaluation;

  return (
    <div className="rounded-2xl">
      <div className="rounded-t-2xl bg-(--background-alt-grey) p-6 flex flex-wrap justify-between items-center">
        <div className="flex items-center gap-4">
          <a {...routes.siteActionsList({ siteId }).link} className="bg-none">
            <h2 className="mb-0 text-2xl">{siteName}</h2>
          </a>
          {isExpressSite && (
            <Badge small style="blue">
              Site démo
            </Badge>
          )}
        </div>

        <div className="flex items-center justify-center gap-2">
          <a {...routes.siteFeatures({ siteId }).link}>Voir toutes les données du site</a>

          <Menu>
            <MenuButton as={Fragment}>
              {({ active, hover }) => (
                <Button
                  className="text-text-light hover:bg-white hover:dark:bg-black"
                  priority={active || hover ? "tertiary" : "tertiary no outline"}
                  iconId="fr-icon-more-fill"
                  title="Voir plus de fonctionnalités"
                />
              )}
            </MenuButton>
            <MenuItems
              anchor="bottom end"
              transition
              className={classNames("z-40", MENU_ITEMS_CLASSES)}
            >
              <UpdateSiteMenuItem
                siteId={siteId}
                isEditable={isEditable}
                notEditableReason={notEditableReason}
                from="evaluations"
              />
              <MenuSeparator className="my-1 h-px bg-border-grey mx-3" />
              <MenuItemButton
                iconId="fr-icon-delete-line"
                className="text-error-ultradark"
                nativeButtonProps={{
                  "aria-controls": `archive-site-${siteId}`,
                  "data-fr-opened": true,
                }}
              >
                Supprimer le site
              </MenuItemButton>
            </MenuItems>
          </Menu>
          <ArchiveSiteDialog
            dialogId={`archive-site-${siteId}`}
            siteId={siteId}
            siteName={siteName}
            onSuccess={onRemoveSiteFromList}
          />
        </div>
      </div>
      <div className="rounded-b-2xl bg-(--background-default-grey) flex flex-wrap">
        <div className="p-8 flex flex-col">
          <h3 className="text-xl">Projets évalués</h3>
          <div className="flex flex-wrap gap-3 m-auto">
            {reconversionProjects.map(({ projectType, name, id, isExpressProject }) => (
              <ProjectOverviewTile
                from="evaluations"
                projectType={projectType}
                projectName={name}
                siteName={siteName}
                id={id}
                isExpressProject={isExpressProject}
                key={id}
                className={TILE_CLASSNAME}
                archiveButton={
                  <ArchiveProjectDialogButton
                    projectId={id}
                    projectName={name}
                    onSuccess={() => {
                      onRemoveProjectFromList({ projectId: id, siteId });
                    }}
                  />
                }
              />
            ))}
            <NewProjectTile className={TILE_CLASSNAME} siteId={evaluation.siteId} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default MyEvaluationItem;
