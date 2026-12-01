import Button from "@codegouvfr/react-dsfr/Button";
import { Menu, MenuButton, MenuItems, MenuSeparator } from "@headlessui/react";
import { Fragment, useId } from "react";

import { routes } from "@/app/router";
import ArchiveSiteDialog from "@/features/archive-site/views/ArchiveSiteDialog";
import NewProjectTile from "@/features/projects/views/shared/project-tile/NewProjectTile";
import ProjectTile from "@/features/projects/views/shared/project-tile/ProjectTile";
import UpdateSiteMenuItem from "@/features/update-site/views/UpdateSiteMenuItem";
import classNames from "@/shared/views/clsx";
import Badge from "@/shared/views/components/Badge/Badge";
import MenuItemButton from "@/shared/views/components/Menu/MenuItemButton";
import { MENU_ITEMS_CLASSES } from "@/shared/views/components/Menu/classes";

import type { UserSiteEvaluation } from "../../core/types";

type Props = {
  siteEvaluation: UserSiteEvaluation;
  onProjectArchived: (projectId: string) => void;
  onSiteArchived: () => void;
};

export default function SiteEvaluationCard({
  siteEvaluation,
  onProjectArchived,
  onSiteArchived,
}: Props) {
  const { siteId, siteName, isExpressSite, isEditable, notEditableReason, reconversionProjects } =
    siteEvaluation;
  const projectsHeadingId = useId();
  const archiveSiteDialogId = `archive-site-card-${siteId}`;

  return (
    <article className="rounded-lg overflow-hidden bg-(--background-default-grey) border border-solid border-(--border-default-grey)">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 px-6 py-4 bg-(--background-alt-grey)">
        <h2 className="m-0 text-xl">
          <a {...routes.siteActionsList({ siteId }).link} className="bg-none">
            {siteName}
          </a>
        </h2>
        {isExpressSite && (
          <Badge small style="blue">
            Site démo
          </Badge>
        )}
        <div className="grow" aria-hidden="true" />
        <a className="fr-link fr-link--sm" {...routes.siteFeatures({ siteId }).link}>
          Voir toutes les données du site
        </a>
        <Menu>
          <MenuButton as={Fragment}>
            <Button
              priority="tertiary no outline"
              size="small"
              iconId="fr-icon-more-fill"
              title={`Plus d'actions sur le site ${siteName}`}
            />
          </MenuButton>
          <MenuItems
            anchor="bottom end"
            transition
            className={classNames("z-40", "w-80", MENU_ITEMS_CLASSES)}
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
                "aria-controls": archiveSiteDialogId,
                "data-fr-opened": true,
              }}
            >
              Supprimer le site
            </MenuItemButton>
          </MenuItems>
        </Menu>
        <ArchiveSiteDialog
          dialogId={archiveSiteDialogId}
          siteId={siteId}
          siteName={siteName}
          onSuccess={onSiteArchived}
        />
      </header>
      <section aria-labelledby={projectsHeadingId} className="px-10 pt-4 pb-6">
        <h3 id={projectsHeadingId} className="mb-4 text-base">
          Projets évalués
        </h3>
        <ul className="list-none m-0 p-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {reconversionProjects.map((project) => (
            <li key={project.id} className="p-0">
              <ProjectTile
                projectId={project.id}
                projectName={project.name}
                projectType={project.projectType}
                isDemoProject={project.isExpressProject}
                from="evaluations"
                onArchiveSuccess={() => {
                  onProjectArchived(project.id);
                }}
              />
            </li>
          ))}
          <li className="p-0">
            <NewProjectTile siteId={siteId} />
          </li>
        </ul>
      </section>
    </article>
  );
}
