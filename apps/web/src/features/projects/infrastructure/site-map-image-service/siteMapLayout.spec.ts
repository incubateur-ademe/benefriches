import { describe, expect, it } from "vitest";

import { computeSiteMapLayout } from "./siteMapLayout";

describe("computeSiteMapLayout", () => {
  it("covers the viewport with the tiles around the centre, placed relative to its top-left corner", () => {
    // At zoom 1 the world is 2×2 tiles of 256 px; (0, 0) is at world pixel (256, 256).
    // A 300×380 viewport centred there starts at (106, 66).
    const layout = computeSiteMapLayout({
      center: { lat: 0, long: 0 },
      zoom: 1,
      width: 300,
      height: 380,
    });

    expect(layout).toEqual({
      tiles: [
        { x: 0, y: 0, zoom: 1, left: -106, top: -66 },
        { x: 1, y: 0, zoom: 1, left: 150, top: -66 },
        { x: 0, y: 1, zoom: 1, left: -106, top: 190 },
        { x: 1, y: 1, zoom: 1, left: 150, top: 190 },
      ],
      pin: { x: 150, y: 190 },
    });
  });

  it("wraps tile columns around the antimeridian", () => {
    // Longitude -180 is world pixel x = 0: the left half of the viewport shows the last column.
    const layout = computeSiteMapLayout({
      center: { lat: 0, long: -180 },
      zoom: 1,
      width: 300,
      height: 380,
    });

    expect(layout).toEqual({
      tiles: [
        { x: 1, y: 0, zoom: 1, left: -106, top: -66 },
        { x: 0, y: 0, zoom: 1, left: 150, top: -66 },
        { x: 1, y: 1, zoom: 1, left: -106, top: 190 },
        { x: 0, y: 1, zoom: 1, left: 150, top: 190 },
      ],
      pin: { x: 150, y: 190 },
    });
  });

  it("lands the pin on the site, off the whole pixel the viewport is aligned on", () => {
    // Segré-en-Anjou Bleu (47.68, -0.87) at zoom 14 is world pixel (2087015.77, 1463555.17),
    // in tile (8152, 5717). The viewport starts at the rounded pixel (2086866, 1463365).
    const layout = computeSiteMapLayout({
      center: { lat: 47.68, long: -0.87 },
      zoom: 14,
      width: 300,
      height: 380,
    });

    expect(layout).toEqual({
      tiles: [
        { x: 8151, y: 5716, zoom: 14, left: -210, top: -69 },
        { x: 8152, y: 5716, zoom: 14, left: 46, top: -69 },
        { x: 8151, y: 5717, zoom: 14, left: -210, top: 187 },
        { x: 8152, y: 5717, zoom: 14, left: 46, top: 187 },
      ],
      pin: { x: expect.closeTo(149.77, 2), y: expect.closeTo(190.17, 2) },
    });
  });
});
