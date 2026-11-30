import Button from "@codegouvfr/react-dsfr/Button";
import type { DevelopmentPlanType } from "shared";

import { routes } from "@/app/router";
import ArchiveProjectDialog from "@/features/archive-project/views/ArchiveProjectDialog";
import classNames from "@/shared/views/clsx";
import useDuplicateProject from "@/shared/views/project/useDuplicateProject";

import ExpressProjectTooltipBadge from "../project-badge/ExpressProjectBadge";
import ProjectTileMenu from "./ProjectTileMenu";
import { getProjectTypePictogram } from "./projectTypePictogram";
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
  const { onDuplicateProject } = useDuplicateProject(projectId, from);
  const pictogram = getProjectTypePictogram(projectType);
  const archiveDialogId = `archive-project-tile-${projectId}`;
  const canEvaluateVariant = !isDemoProject && VARIANT_ENABLED_PROJECT_TYPES.has(projectType);

  return (
    <article
      className={classNames(
        TILE_SHELL_CLASSES,
        "border border-solid border-(--border-default-grey)",
        "bg-(--background-default-grey)",
        "transition-shadow",
        "hover:shadow-[0_6px_18px_0_rgba(0,0,18,0.16)]",
        "focus-within:shadow-[0_6px_18px_0_rgba(0,0,18,0.16)]",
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
        <p className="m-0 font-bold line-clamp-2 break-words">{projectName}</p>
        {isDemoProject && <ExpressProjectTooltipBadge className="shrink-1" />}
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
