// Disposable dev-only page (BEN-114): shows the current and the new project tiles and site card
// side by side on fixed data. Registered only in dev builds, see `app/devPages.ts`.
// Delete it together with the old components once the new ones are validated.
import { fr } from "@codegouvfr/react-dsfr";
import type { ReactNode } from "react";
import { useId } from "react";

import ArchiveProjectDialogButton from "@/features/archive-project/views/ArchiveProjectDialogButton";
import NewProjectTile from "@/features/projects/views/shared/project-tile/NewProjectTile";
import ProjectTile from "@/features/projects/views/shared/project-tile/ProjectTile";
import OldNewProjectTile from "@/shared/views/components/ProjectTile/NewProjectTile";
import OldProjectOverviewTile from "@/shared/views/components/ProjectTile/ProjectOverviewTile";

import type { UserSiteEvaluation } from "../../core/types";
import OldSiteCard from "../my-evaluations-page/MyEvaluationItem";
import SiteEvaluationCard from "../site-card/SiteEvaluationCard";

type SampleProject = UserSiteEvaluation["reconversionProjects"][number];

const noop = () => {};

const PROJECT_CASES: { title: string; project: SampleProject }[] = [
  {
    title: "Projet urbain",
    project: {
      id: "dev-urban",
      name: "Écoquartier",
      projectType: "URBAN_PROJECT",
      isExpressProject: false,
    },
  },
  {
    title: "Centrale photovoltaïque",
    project: {
      id: "dev-photovoltaic",
      name: "Centrale de production EnR photovoltaïque",
      projectType: "PHOTOVOLTAIC_POWER_PLANT",
      isExpressProject: false,
    },
  },
  {
    title: "Projet démo",
    project: {
      id: "dev-demo",
      name: "Centre commercial",
      projectType: "URBAN_PROJECT",
      isExpressProject: true,
    },
  },
  {
    title: "Nom long",
    project: {
      id: "dev-long-name",
      name: "Reconversion de l'ancienne zone industrielle et commerciale des Bas-Prés en quartier mixte avec logements, commerces, équipements publics et parc urbain",
      projectType: "URBAN_PROJECT",
      isExpressProject: false,
    },
  },
];

const buildProjects = (casePrefix: string, count: number): SampleProject[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `${casePrefix}-project-${index + 1}`,
    name: index === 1 ? "Centrale photovoltaïque" : `Projet ${count - index}`,
    projectType: index === 1 ? "PHOTOVOLTAIC_POWER_PLANT" : "URBAN_PROJECT",
    isExpressProject: index === 2,
  }));

const buildSite = (
  casePrefix: string,
  siteName: string,
  projectsCount: number,
  isExpressSite = false,
): UserSiteEvaluation => ({
  siteId: `${casePrefix}-site`,
  siteName,
  siteNature: "FRICHE",
  isExpressSite,
  isEditable: !isExpressSite,
  notEditableReason: isExpressSite ? "NOT_CUSTOM" : null,
  reconversionProjects: buildProjects(casePrefix, projectsCount),
});

const SITE_CASES: { title: string; site: UserSiteEvaluation }[] = [
  { title: "Site sans projet", site: buildSite("dev-0", "Friche industrielle de Joinville", 0) },
  { title: "Site avec 1 projet", site: buildSite("dev-1", "Anciens abattoirs", 1) },
  {
    title: "Site démo avec 3 projets",
    site: buildSite("dev-3", "Ancienne carrière d'argile de Blajan", 3, true),
  },
  { title: "Site avec 5 projets", site: buildSite("dev-5", "Friche de Coutances", 5) },
];

function ComparisonRow({
  title,
  oldVersion,
  newVersion,
}: {
  title: string;
  oldVersion: ReactNode;
  newVersion: ReactNode;
}) {
  const headingId = useId();

  return (
    <section className="mb-12" aria-labelledby={headingId}>
      <h2 id={headingId} className="text-xl">
        {title}
      </h2>
      <div className="grid grid-cols-[repeat(2,max-content)] gap-8 overflow-x-auto">
        <div>
          <p className="text-sm font-bold uppercase text-(--text-mention-grey)">Actuel</p>
          {oldVersion}
        </div>
        <div>
          <p className="text-sm font-bold uppercase text-(--text-mention-grey)">Nouveau</p>
          {newVersion}
        </div>
      </div>
    </section>
  );
}

// width of one column of the new site card grid at desktop size
const NEW_TILE_WIDTH = "w-[360px]";

export default function DevTilesComparisonPage() {
  return (
    <main className="bg-(--background-contrast-grey) min-h-full">
      <div className={fr.cx("fr-container--fluid", "fr-px-4w", "fr-py-4w")}>
        <h1>Comparaison des tuiles projet (dev)</h1>
        <p>
          Page de développement, absente des builds de production. Survolez les tuiles pour voir
          l'état « hover ».
        </p>

        {PROJECT_CASES.map(({ title, project }) => (
          <ComparisonRow
            key={project.id}
            title={`Tuile projet : ${title}`}
            oldVersion={
              <OldProjectOverviewTile
                id={`old-${project.id}`}
                projectName={project.name}
                projectType={project.projectType}
                isExpressProject={project.isExpressProject}
                siteName="Friche de Coutances"
                from="evaluations"
                className="w-[216px]"
                archiveButton={
                  <ArchiveProjectDialogButton
                    projectId={`old-${project.id}`}
                    projectName={project.name}
                  />
                }
              />
            }
            newVersion={
              <div className={NEW_TILE_WIDTH}>
                <ProjectTile
                  projectId={`new-${project.id}`}
                  projectName={project.name}
                  projectType={project.projectType}
                  isDemoProject={project.isExpressProject}
                  from="evaluations"
                  onArchiveSuccess={noop}
                />
              </div>
            }
          />
        ))}

        <ComparisonRow
          title="Tuile « Évaluer un nouveau projet »"
          oldVersion={<OldNewProjectTile siteId="dev-site" className="w-[216px]" />}
          newVersion={
            <div className={NEW_TILE_WIDTH}>
              <NewProjectTile siteId="dev-site" />
            </div>
          }
        />

        {SITE_CASES.map(({ title, site }) => (
          <ComparisonRow
            key={site.siteId}
            title={`Carte site : ${title}`}
            oldVersion={
              <div className="w-[1200px]">
                <OldSiteCard
                  evaluation={{
                    ...site,
                    siteId: `old-${site.siteId}`,
                    reconversionProjects: site.reconversionProjects.map((project) => ({
                      ...project,
                      id: `old-${project.id}`,
                    })),
                  }}
                  onRemoveProjectFromList={noop}
                  onRemoveSiteFromList={noop}
                />
              </div>
            }
            newVersion={
              <div className="w-[1200px]">
                <SiteEvaluationCard
                  siteEvaluation={{
                    ...site,
                    siteId: `new-${site.siteId}`,
                    reconversionProjects: site.reconversionProjects.map((project) => ({
                      ...project,
                      id: `new-${project.id}`,
                    })),
                  }}
                  onProjectArchived={noop}
                  onSiteArchived={noop}
                />
              </div>
            }
          />
        ))}
      </div>
    </main>
  );
}
