import { groupProjectSpaces } from "./projectSpaces";

describe("groupProjectSpaces", () => {
  it("counts grassed public spaces as public green spaces, not as public spaces", () => {
    const spaces = groupProjectSpaces([
      { spaceCategory: "PUBLIC_GREEN_SPACE", soilType: "PRAIRIE_GRASS", surfaceArea: 1000 },
      {
        spaceCategory: "PUBLIC_SPACE",
        soilType: "ARTIFICIAL_GRASS_OR_BUSHES_FILLED",
        surfaceArea: 300,
      },
      { spaceCategory: "PUBLIC_SPACE", soilType: "IMPERMEABLE_SOILS", surfaceArea: 500 },
      { spaceCategory: "LIVING_AND_ACTIVITY_SPACE", soilType: "BUILDINGS", surfaceArea: 2000 },
      {
        spaceCategory: "LIVING_AND_ACTIVITY_SPACE",
        soilType: "ARTIFICIAL_GRASS_OR_BUSHES_FILLED",
        surfaceArea: 400,
      },
    ]);

    expect(spaces).toMatchObject({
      publicGreenSpacesSurfaceArea: 1000,
      grassPublicSpacesSurfaceArea: 300,
      publicGreenAndGrassSpacesSurfaceArea: 1300,
      otherPublicSpacesSurfaceArea: 500,
      livingAndActivitySpacesSurfaceArea: 2400,
    });
    expect(spaces.otherPublicSpaces).toEqual([
      { spaceCategory: "PUBLIC_SPACE", soilType: "IMPERMEABLE_SOILS", surfaceArea: 500 },
    ]);
  });
});
