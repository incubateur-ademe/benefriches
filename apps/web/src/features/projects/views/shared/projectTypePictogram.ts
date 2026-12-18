import type { DevelopmentPlanType } from "shared";

export const getProjectTypePictogram = (
  projectType: DevelopmentPlanType,
): { src: string; label: string } => {
  switch (projectType) {
    case "URBAN_PROJECT":
      return { src: "/img/pictograms/development-plans/urban-project.svg", label: "Projet urbain" };
    case "PHOTOVOLTAIC_POWER_PLANT":
      return {
        src: "/img/pictograms/development-plans/renewable-energy-production.svg",
        label: "Centrale photovoltaïque",
      };
  }
};
