import { createAppAsyncThunk } from "@/app/store/appAsyncThunk";

import type { SiteLocation, SiteMapImage } from "./SiteMapImageGateway";

// The map is a nice-to-have in the exported document: past this delay the document goes without it.
const SITE_MAP_IMAGE_TIMEOUT_MS = 5000;

const rejectAfter = (delayInMs: number) => {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const promise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error(`Site map image not received within ${delayInMs} ms`));
    }, delayInMs);
  });
  return { promise, cancel: () => clearTimeout(timeoutId) };
};

export const siteMapImageRequested = createAppAsyncThunk<SiteMapImage, SiteLocation>(
  "projects/siteMapImageRequested",
  async (location, { extra }) => {
    const timeout = rejectAfter(SITE_MAP_IMAGE_TIMEOUT_MS);
    try {
      return await Promise.race([
        extra.siteMapImageService.getSiteMapImage(location),
        timeout.promise,
      ]);
    } finally {
      timeout.cancel();
    }
  },
);
