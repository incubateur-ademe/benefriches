import { fr } from "@codegouvfr/react-dsfr";
import Alert from "@codegouvfr/react-dsfr/Alert";

import { routes } from "@/app/router";
import { DASHED_ACTION_TILE_CLASSES } from "@/features/projects/views/shared/project-tile/tileShell";
import classNames from "@/shared/views/clsx";
import Badge from "@/shared/views/components/Badge/Badge";
import HtmlTitle from "@/shared/views/components/HtmlTitle/HtmlTitle";
import LoadingSpinner from "@/shared/views/components/Spinner/LoadingSpinner";

import type { UserSiteEvaluation } from "../../core/types";
import SiteEvaluationCard from "../site-card/SiteEvaluationCard";
import MyEvaluationsPageHeader from "./MyEvaluationsPageHeader";

type Props = {
  loadingState: "idle" | "loading" | "error" | "success";
  evaluations: UserSiteEvaluation[];
  onRemoveProjectFromList: (props: { siteId: string; projectId: string }) => void;
  onRemoveSiteFromList: (siteId: string) => void;
};

function MyEvaluationsPage({
  loadingState,
  evaluations,
  onRemoveProjectFromList,
  onRemoveSiteFromList,
}: Props) {
  if (loadingState === "loading")
    return (
      <section className={fr.cx("fr-container", "fr-py-4w")}>
        <HtmlTitle>Chargement... - Mes évaluations</HtmlTitle>
        <MyEvaluationsPageHeader />
        <LoadingSpinner />
      </section>
    );

  if (loadingState === "error")
    return (
      <section className={fr.cx("fr-container", "fr-py-4w")}>
        <HtmlTitle>Erreur - Mes évaluations</HtmlTitle>
        <MyEvaluationsPageHeader />
        <Alert
          description="Une erreur est survenue lors du chargement de vos évaluations. Veuillez recharger la page."
          severity="error"
          title="Chargement des évaluations"
          className="my-7"
        />
      </section>
    );

  if (loadingState === "success") {
    return (
      <div className="bg-(--background-contrast-grey) h-full">
        <section className={fr.cx("fr-container", "fr-py-4w")}>
          <HtmlTitle>Mes évaluations</HtmlTitle>
          <MyEvaluationsPageHeader displayActions={evaluations.length > 0} />
          {evaluations.length === 0 ? (
            <>
              <p className="py-5 text-xl">Vous n'avez pas encore d'évaluation.</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <a
                  {...routes.createSite({ creationMode: "custom" }).link}
                  className={classNames(DASHED_ACTION_TILE_CLASSES, "text-lg")}
                >
                  <span
                    aria-hidden="true"
                    className={classNames("fr-icon--xl", fr.cx("fr-icon-add-line"))}
                  />
                  Évaluer mon site
                  <Badge style="green-emeraude" small>
                    Analyse des impacts socio-économiques
                  </Badge>
                </a>
                <a
                  {...routes.createSite({ creationMode: "demo" }).link}
                  className={classNames(DASHED_ACTION_TILE_CLASSES, "text-lg")}
                >
                  <span
                    aria-hidden="true"
                    className={classNames("fr-icon--xl", "fr-icon-mode-demo")}
                  />
                  Évaluer un site et un projet démo
                  <Badge style="grey" small>
                    Découverte de l’outil en 30 secondes
                  </Badge>
                </a>
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-10">
              {evaluations.map((evaluation) => (
                <SiteEvaluationCard
                  key={evaluation.siteId}
                  siteEvaluation={evaluation}
                  onProjectArchived={(projectId) => {
                    onRemoveProjectFromList({ siteId: evaluation.siteId, projectId });
                  }}
                  onSiteArchived={() => {
                    onRemoveSiteFromList(evaluation.siteId);
                  }}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }
}

export default MyEvaluationsPage;
