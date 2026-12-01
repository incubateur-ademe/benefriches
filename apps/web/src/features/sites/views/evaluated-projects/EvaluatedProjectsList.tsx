import NewProjectTile from "@/features/projects/views/shared/project-tile/NewProjectTile";
import ProjectTile from "@/features/projects/views/shared/project-tile/ProjectTile";

import type { SiteView } from "../../core/site.types";

type Props = {
  siteId: string;
  projects: SiteView["reconversionProjects"];
  onRemoveProjectFromList: (projectId: string) => void;
};

export default function EvaluatedProjectsList({
  siteId,
  projects,
  onRemoveProjectFromList,
}: Props) {
  return (
    <section>
      <h3 className="text-2xl">Projets évalués</h3>
      <ul className="list-none m-0 p-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {projects.map((project) => (
          <li key={project.id} className="p-0">
            <ProjectTile
              projectId={project.id}
              projectName={project.name}
              projectType={project.type}
              isDemoProject={project.express}
              from="site"
              onArchiveSuccess={() => {
                onRemoveProjectFromList(project.id);
              }}
            />
          </li>
        ))}
        <li className="p-0">
          <NewProjectTile siteId={siteId} />
        </li>
      </ul>
    </section>
  );
}
