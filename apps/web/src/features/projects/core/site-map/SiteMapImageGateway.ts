export type SiteLocation = { lat: number; long: number };

// A raster map centred on the site, with the attribution its tile provider requires and the page
// the attribution links to.
export type SiteMapImage = { imageDataUrl: string; attribution: string; attributionUrl: string };

export interface SiteMapImageGateway {
  getSiteMapImage(location: SiteLocation): Promise<SiteMapImage>;
}
