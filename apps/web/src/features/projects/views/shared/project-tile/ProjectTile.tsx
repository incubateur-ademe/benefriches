import Button from "@codegouvfr/react-dsfr/Button";
import type { DevelopmentPlanType } from "shared";

import { routes } from "@/app/router";
import ArchiveProjectDialog from "@/features/archive-project/views/ArchiveProjectDialog";
import classNames from "@/shared/views/clsx";
import useDuplicateProject from "@/shared/views/project/useDuplicateProject";

import DemoProjectTooltipBadge from "../project-badge/DemoProjectBadge";
import { getProjectTypePictogram } from "../projectTypePictogram";
import ProjectTileMenu from "./ProjectTileMenu";
import { TILE_SHELL_CLASSES } from "./tileShell";

type Props = {
  projectId: string;
  projectName: string;
  projectType: DevelopmentPlanType;
  isDemoProject: boolean;
  // page the update-project and variant flows return to
  from: "evaluations" | "site";
  onArchiveSuccess: () => void;
};

const VARIANT_ENABLED_PROJECT_TYPES: ReadonlySet<DevelopmentPlanType> = new Set([
  "URBAN_PROJECT",
  "PHOTOVOLTAIC_POWER_PLANT",
]);

function ProjectTile({
  projectId,
  projectName,
  projectType,
  isDemoProject,
  from,
  onArchiveSuccess,
}: Props) {
  const { onDuplicateProject, duplicationState } = useDuplicateProject(projectId, from);
  const pictogram = getProjectTypePictogram(projectType);
  const archiveDialogId = `archive-project-tile-${projectId}`;
  const canEvaluateVariant = !isDemoProject && VARIANT_ENABLED_PROJECT_TYPES.has(projectType);

  return (
    <article
      className={classNames(
        TILE_SHELL_CLASSES,
        "border border-solid border-(--border-default-grey)",
        "bg-(--background-default-grey)",
        "hover:bg-(--background-default-grey-hover)",
        "focus-within:bg-(--background-default-grey-hover)",
      )}
    >
      <div className="grow flex flex-col items-center justify-center gap-2 text-center">
        <img
          src={pictogram.src}
          alt={pictogram.label}
          width={80}
          height={80}
          className="w-20 h-20"
        />
        <h4 className="m-0 text-base font-bold line-clamp-2 break-words">{projectName}</h4>
        {isDemoProject && <DemoProjectTooltipBadge className="shrink-1" />}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5 whitespace-nowrap">
        <Button
          size="small"
          iconId="fr-icon-arrow-right-line"
          iconPosition="left"
          linkProps={routes.projectImpactsSummary({ projectId }).link}
        >
          Voir l'évaluation <span className="fr-sr-only">du projet {projectName}</span>
        </Button>
        {!isDemoProject && (
          <Button
            size="small"
            priority="secondary"
            iconId="fr-icon-edit-line"
            iconPosition="left"
            linkProps={routes.updateProject({ projectId, from }).link}
          >
            Modifier <span className="fr-sr-only">le projet {projectName}</span>
          </Button>
        )}
        <ProjectTileMenu
          projectName={projectName}
          archiveDialogId={archiveDialogId}
          onEvaluateVariant={canEvaluateVariant ? onDuplicateProject : undefined}
        />
      </div>
      {duplicationState === "error" && (
        <p role="alert" className="fr-error-text justify-center mt-2 mb-0 text-center">
          La variante du projet n'a pas pu être créée. Veuillez réessayer.
        </p>
      )}
      <ArchiveProjectDialog
        dialogId={archiveDialogId}
        projectId={projectId}
        projectName={projectName}
        onSuccess={onArchiveSuccess}
      />
    </article>
  );
}

export default ProjectTile;
