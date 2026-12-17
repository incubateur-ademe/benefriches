import { describe, expect, it } from "vitest";

import { tileUrl } from "./OpenStreetMapSiteMapImageService";

describe("tileUrl", () => {
  it("spreads the tiles over the a, b and c hosts that the CSP allows, as Leaflet does", () => {
    const urls = [
      tileUrl({ x: 8151, y: 5716, zoom: 14 }),
      tileUrl({ x: 8152, y: 5716, zoom: 14 }),
      tileUrl({ x: 8151, y: 5717, zoom: 14 }),
      tileUrl({ x: 8152, y: 5717, zoom: 14 }),
    ];

    // (x + y) % 3: 13867 → 1 (b), 13868 → 2 (c), 13868 → 2 (c), 13869 → 0 (a)
    expect(urls).toEqual([
      "https://b.tile.openstreetmap.org/14/8151/5716.png",
      "https://c.tile.openstreetmap.org/14/8152/5716.png",
      "https://c.tile.openstreetmap.org/14/8151/5717.png",
      "https://a.tile.openstreetmap.org/14/8152/5717.png",
    ]);
  });
});
