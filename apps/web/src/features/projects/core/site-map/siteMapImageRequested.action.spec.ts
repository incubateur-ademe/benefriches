import { afterEach, describe, expect, it, vi } from "vitest";

import { StoreBuilder } from "../../application/project-impacts/__tests__";
import { InMemorySiteMapImageService } from "../../infrastructure/site-map-image-service/InMemorySiteMapImageService";
import { siteMapImageRequested } from "./siteMapImageRequested.action";

describe("siteMapImageRequested", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns the map image of the site's location", async () => {
    const siteMapImageService = new InMemorySiteMapImageService();
    siteMapImageService._willReturn({
      imageDataUrl: "data:image/png;base64,c2l0ZS1tYXA=",
      attribution: "© les contributeurs d’OpenStreetMap",
      attributionUrl: "https://www.openstreetmap.org/copyright",
    });
    const store = new StoreBuilder().withAppDependencies({ siteMapImageService }).build();

    const result = await store.dispatch(siteMapImageRequested({ lat: 47.68, long: -0.87 }));

    expect(result.payload).toEqual({
      imageDataUrl: "data:image/png;base64,c2l0ZS1tYXA=",
      attribution: "© les contributeurs d’OpenStreetMap",
      attributionUrl: "https://www.openstreetmap.org/copyright",
    });
    expect(siteMapImageService.requestedLocations).toEqual([{ lat: 47.68, long: -0.87 }]);
  });

  it("fails when the map image cannot be produced", async () => {
    const siteMapImageService = new InMemorySiteMapImageService();
    siteMapImageService._willFail(new Error("Tile could not be loaded"));
    const store = new StoreBuilder().withAppDependencies({ siteMapImageService }).build();

    const result = await store.dispatch(siteMapImageRequested({ lat: 47.68, long: -0.87 }));

    expect(siteMapImageRequested.rejected.match(result)).toBe(true);
    expect(result.payload).toBeUndefined();
    expect("error" in result && result.error.message).toBe("Tile could not be loaded");
  });

  it("gives up when the map image takes more than 5 seconds", async () => {
    vi.useFakeTimers();
    const siteMapImageService = new InMemorySiteMapImageService();
    siteMapImageService._willAnswerWith(new Promise(() => {}));
    const store = new StoreBuilder().withAppDependencies({ siteMapImageService }).build();

    const pendingResult = store.dispatch(siteMapImageRequested({ lat: 47.68, long: -0.87 }));
    await vi.advanceTimersByTimeAsync(5000);
    const result = await pendingResult;

    expect(siteMapImageRequested.rejected.match(result)).toBe(true);
    expect("error" in result && result.error.message).toBe(
      "Site map image not received within 5000 ms",
    );
  });

  it("still returns the map image when it arrives just before 5 seconds", async () => {
    vi.useFakeTimers();
    const siteMapImageService = new InMemorySiteMapImageService();
    siteMapImageService._willAnswerWith(
      new Promise((resolve) => {
        setTimeout(() => {
          resolve({
            imageDataUrl: "data:image/png;base64,c2l0ZS1tYXA=",
            attribution: "© les contributeurs d’OpenStreetMap",
            attributionUrl: "https://www.openstreetmap.org/copyright",
          });
        }, 4999);
      }),
    );
    const store = new StoreBuilder().withAppDependencies({ siteMapImageService }).build();

    const pendingResult = store.dispatch(siteMapImageRequested({ lat: 47.68, long: -0.87 }));
    await vi.advanceTimersByTimeAsync(5000);
    const result = await pendingResult;

    expect(result.payload).toEqual({
      imageDataUrl: "data:image/png;base64,c2l0ZS1tYXA=",
      attribution: "© les contributeurs d’OpenStreetMap",
      attributionUrl: "https://www.openstreetmap.org/copyright",
    });
  });
});
