import { useState } from "react";
import { getDevelopmentScoreCardContent, toDevelopmentScoreCardInput } from "shared";
import type { Link } from "type-route";

import classNames from "@/shared/views/clsx";

import type { DevelopmentScoreDataView } from "../../application/project-impacts/selectors/projectDevelopmentScore.selectors";
import { DEVELOPMENT_SCORE_FAMILY_KEYS } from "../../core/developmentScoreFamilies";
import ProjectPageHeader from "../project-page/header";
import TabExplanation from "../project-page/tab-explanation/TabExplanation";
import ProjectDevelopmentEnvironmentScore from "./ProjectDevelopmentEnvironmentScore";
import ProjectDevelopmentFullTimeJobsScore from "./ProjectDevelopmentFullTimeJobsScore";
import ProjectDevelopmentLocalAuthorityFinancesScore from "./ProjectDevelopmentLocalAuthorityFinancesScore";
import ProjectDevelopmentLocalPeopleAndCompanyScore from "./ProjectDevelopmentLocalPeopleAndCompanyScore";
import DevelopmentScoreModalDescription from "./details-modals/DevelopmentScoreModalDescription";
import useOpenDescriptionModalLink from "./details-modals/useOpenDescriptionModalLink";
import { FAMILY_CONFIG } from "./familyConfig";
import ProjectDevelopmentGrade from "./layout/ProjectDevelopmentGrade";
import GradeScale from "./layout/ProjectDevelopmentScoreGradeScale";
import { LETTER_GRADE_COLORS } from "./layout/colors";

type Props = {
  projectId: string;
  routeParamsDetails?: string;
  getUpdateRouteDetailsFn: (details?: string) => { link: Link; push: () => void };
  developmentScore: DevelopmentScoreDataView["developmentScore"];
  modalsData: DevelopmentScoreDataView["modalsData"];
  disableExport?: boolean;
  disableStickyHeader?: boolean;
};

const FamilyScore = (props: {
  linkProps: Link;
  anchor: string;
  title: string;
  description: string;
  score: DevelopmentScoreDataView["developmentScore"]["score"];
}) => {
  return (
    <a
      href={`#${props.anchor}`}
      className={classNames(
        "group",
        "bg-none text-left",
        "rounded-lg hover:bg-grey-light focus:bg-grey-light dark:hover:bg-grey-dark dark:focus:bg-grey-dark",
        "px-1 py-2",
        "flex justify-between items-center",
      )}
    >
      <span className="flex flex-col">
        <strong className="text-lg">{props.title}</strong>
        <span>{props.description}</span>
      </span>
      <ProjectDevelopmentGrade score={props.score} />
    </a>
  );
};

export default function ProjectDevelopmentScore({
  projectId,
  developmentScore,
  modalsData,
  routeParamsDetails,
  getUpdateRouteDetailsFn,
  disableExport = false,
  disableStickyHeader = false,
}: Props) {
  const [isTitleInViewport, setIsTitleInViewPort] = useState(false);

  const { details, score } = developmentScore;

  const titleRef = (node: HTMLHeadingElement) => {
    const observer = new IntersectionObserver(([entry]) => {
      const entryIntersecting = entry?.isIntersecting ?? false;
      setIsTitleInViewPort(entryIntersecting);
    });
    observer.observe(node);

    return () => {
      observer.disconnect();
    };
  };

  const {
    localAuthorityEconomicScore,
    localPeopleQualityOfLifeScore,
    fullTimeJobsScore,
    environmentScore,
  } = details;

  const { bgColor, textColor } = LETTER_GRADE_COLORS[score.letterGrade];

  const getLink = useOpenDescriptionModalLink(getUpdateRouteDetailsFn);

  const { title, headline, body } = getDevelopmentScoreCardContent(
    toDevelopmentScoreCardInput(developmentScore),
  );

  return (
    <div className="flex flex-col gap-14">
      <div className="flex items-center justify-between">
        <DevelopmentScoreModalDescription
          routeParamsDetails={routeParamsDetails}
          getUpdateRouteDetailsFn={getUpdateRouteDetailsFn}
          developmentScore={developmentScore}
          modalsData={modalsData}
          disableExport={disableExport}
        />
        <h3 className="text-2xl mb-0" ref={titleRef}>
          Score d'impact
        </h3>
        <span className="px-4 py-2 font-medium rounded-sm text-(--text-action-high-blue-france) shadow-[inset_0_0_0_1px_var(--border-action-high-blue-france)]">
          Durée : 50 ans
        </span>
        {!isTitleInViewport && !disableStickyHeader && (
          <div
            className={classNames(
              "bg-dsfr-grey",
              "shadow-md",
              "left-0",
              "z-30",
              "w-full",
              "fixed",
              "top-0",
              "py-4 md:p-4",
            )}
          >
            <ProjectPageHeader projectId={projectId} className="fr-container" size="small" />
          </div>
        )}
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="group flex flex-col gap-4 items-start">
          <span
            className={classNames(
              "text-5xl whitespace-nowrap w-20 h-20 p-4 inline-block rounded-full text-center shrink-0 font-bold",
              bgColor,
              textColor,
            )}
          >
            {headline}
          </span>
          <h4 className="mb-0">{title}</h4>
          <p className="mt-1 opacity-90">{body}</p>
          <a
            {...getLink("global")}
            className="text-sm invisible group-hover:visible group-focus:visible"
          >
            Comment le score est-il calculé ?
          </a>
        </div>

        <div className="md:col-span-2 highcharts-no-xaxis flex flex-col gap-6">
          <GradeScale projectScore={score} />

          <ul className="list-none flex flex-col gap-2 pl-0">
            {DEVELOPMENT_SCORE_FAMILY_KEYS.map((key) => (
              <li key={key}>
                <FamilyScore
                  linkProps={getLink(key)}
                  description={FAMILY_CONFIG[key].getDescription(details[key].score.letterGrade)}
                  score={details[key].score}
                  anchor={FAMILY_CONFIG[key].anchor}
                  title={FAMILY_CONFIG[key].title}
                />
              </li>
            ))}
          </ul>
        </div>
      </div>

      {localAuthorityEconomicScore.indicators.localAuthorityFinances && (
        <ProjectDevelopmentLocalAuthorityFinancesScore
          anchor={FAMILY_CONFIG.localAuthorityEconomicScore.anchor}
          linkProps={getLink("localAuthorityEconomicScore")}
          {...localAuthorityEconomicScore}
        />
      )}

      <ProjectDevelopmentFullTimeJobsScore
        anchor={FAMILY_CONFIG.fullTimeJobsScore.anchor}
        linkProps={getLink("fullTimeJobsScore")}
        {...fullTimeJobsScore}
      />

      <ProjectDevelopmentLocalPeopleAndCompanyScore
        anchor={FAMILY_CONFIG.localPeopleQualityOfLifeScore.anchor}
        getLink={getLink}
        {...localPeopleQualityOfLifeScore}
      />

      <ProjectDevelopmentEnvironmentScore
        anchor={FAMILY_CONFIG.environmentScore.anchor}
        getLink={getLink}
        {...environmentScore}
      />

      {/* <div className="grid md:grid-cols-12 gap-12">
        <div className="md:col-span-4">
          <h4>Macroéconomie</h4>
          {macroEconomicScore.isSuccess ? <IconSuccess /> : <IconFail />}
        </div>

        <div className="md:col-start-5 md:col-span-8 highcharts-no-xaxis">
          <EconomicColumnChart
            title="💰 Impact économique pour les riverains et la société"
            legendText="Impact total pour les riverains et la société"
            legendTotal={macroEconomicScore.value}
            data={[
              {
                name: "Impact économique pour les riverains",
                y: macroEconomicScore.metrics.localPeopleOrCompany.total,
                color: "#038141",
              },
              {
                name: "Impact économique pour la société française et mondiale",
                y: macroEconomicScore.metrics.humanity.total,
                color: "#85BB2F40",
              },
            ]}
          />
        </div>
      </div> */}
      <div className="grid md:grid-cols-3 gap-6">
        <div aria-hidden={true} />

        <TabExplanation
          className="md:col-span-2"
          title="Mais au fait, le score d’impact, à quoi ça sert&nbsp;?"
          imgSrc="/img/pictograms/project-impacts-onboarding/score-impact.svg"
        >
          <p>
            Le score d'impact est une représentation simplifie des résultats du calcul des impacts
            de la réalisation du projet au travers d’une note globale, échelonnée de A à E,
            accompagnée d'une note pour chaque grande catégorie d’impacts : finances de la
            collectivité locale, emploi, qualité de vie des riverains et environnement.
          </p>
          <a {...getLink("global")}>Comment le score est-il calculé ?</a>
        </TabExplanation>
      </div>
    </div>
  );
}
