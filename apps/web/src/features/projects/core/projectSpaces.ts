import { sumListWithKey } from "shared";

import type { ProjectFeatures } from "./projects.types";

type ProjectSpace = ProjectFeatures["soilsDistribution"][number];

const isGrassPublicSpace = ({ spaceCategory, soilType }: ProjectSpace): boolean =>
  spaceCategory === "PUBLIC_SPACE" && soilType === "ARTIFICIAL_GRASS_OR_BUSHES_FILLED";

// The "Espaces" grouping of an urban project's soils: grassed public spaces count as public green
// spaces, not as public spaces.
export const groupProjectSpaces = (soilsDistribution: ProjectSpace[]) => {
  const livingAndActivitySpaces = soilsDistribution.filter(
    ({ spaceCategory }) => spaceCategory === "LIVING_AND_ACTIVITY_SPACE",
  );
  const otherPublicSpaces = soilsDistribution.filter(
    (space) => space.spaceCategory === "PUBLIC_SPACE" && !isGrassPublicSpace(space),
  );
  const grassPublicSpacesSurfaceArea = sumListWithKey(
    soilsDistribution.filter(isGrassPublicSpace),
    "surfaceArea",
  );
  const publicGreenSpacesSurfaceArea = sumListWithKey(
    soilsDistribution.filter(({ spaceCategory }) => spaceCategory === "PUBLIC_GREEN_SPACE"),
    "surfaceArea",
  );

  return {
    livingAndActivitySpaces,
    livingAndActivitySpacesSurfaceArea: sumListWithKey(livingAndActivitySpaces, "surfaceArea"),
    otherPublicSpaces,
    otherPublicSpacesSurfaceArea: sumListWithKey(otherPublicSpaces, "surfaceArea"),
    grassPublicSpacesSurfaceArea,
    publicGreenSpacesSurfaceArea,
    publicGreenAndGrassSpacesSurfaceArea:
      publicGreenSpacesSurfaceArea + grassPublicSpacesSurfaceArea,
  };
};
