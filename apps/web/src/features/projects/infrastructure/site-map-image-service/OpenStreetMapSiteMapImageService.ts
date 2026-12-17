import type {
  SiteLocation,
  SiteMapImage,
  SiteMapImageGateway,
} from "../../core/site-map/SiteMapImageGateway";
import { computeSiteMapLayout } from "./siteMapLayout";

// Same tiles as the map of the project's Aperçu tab (ProjectSummaryMap), on the a/b/c hosts that the
// Content-Security-Policy's img-src allows (apps/web/scalingo/nginx.conf.erb).
const TILE_HOSTS = ["a", "b", "c"] as const;
export const tileUrl = ({ x, y, zoom }: { x: number; y: number; zoom: number }) =>
  `https://${TILE_HOSTS[Math.abs(x + y) % TILE_HOSTS.length]}.tile.openstreetmap.org/${zoom}/${x}/${y}.png`;

// Required by the OpenStreetMap licence (https://www.openstreetmap.org/copyright/fr).
const OPENSTREETMAP_ATTRIBUTION = "© les contributeurs d’OpenStreetMap";
const OPENSTREETMAP_ATTRIBUTION_URL = "https://www.openstreetmap.org/copyright";

// The PDF shows the map about 150 × 190 px: render it at twice that size for print. One zoom level
// above the Aperçu map's 13 at twice the size shows the same area around the site.
const PRINT_SCALE = 2;
const IMAGE_WIDTH = 150 * PRINT_SCALE;
const IMAGE_HEIGHT = 190 * PRINT_SCALE;
const ZOOM = 14;

// The app's pin: DSFR icon fr-icon-map-pin-2-fill in blue-ultradark (24 × 24 viewBox, tip at 12, 22.728).
const PIN_PATH =
  "M18.364 3.636a9 9 0 0 1 0 12.728L12 22.728l-6.364-6.364A9 9 0 0 1 18.364 3.636ZM12 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z";
const PIN_TIP = { x: 12, y: 22.728 };
const PIN_HEIGHT_IN_PIXELS = 32 * PRINT_SCALE;
const PIN_COLOR = "#0d536e";
// OpenStreetMap's land colour, shown if a tile has gaps.
const BACKGROUND_COLOR = "#f2efe9";

// crossOrigin "anonymous" makes the browser request the tile with CORS (OpenStreetMap answers with
// Access-Control-Allow-Origin: *), so drawing it does not taint the canvas and toDataURL() works.
// An <img> rather than fetch(): the CSP allows the tile hosts in img-src, not in connect-src.
const loadTile = (url: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.addEventListener(
      "load",
      () => {
        resolve(image);
      },
      { once: true },
    );
    image.addEventListener(
      "error",
      () => {
        reject(new Error(`Map tile could not be loaded: ${url}`));
      },
      { once: true },
    );
    image.src = url;
  });

const drawPin = (context: CanvasRenderingContext2D, tip: { x: number; y: number }) => {
  const scale = PIN_HEIGHT_IN_PIXELS / 24;
  context.save();
  context.translate(tip.x - PIN_TIP.x * scale, tip.y - PIN_TIP.y * scale);
  context.scale(scale, scale);
  context.fillStyle = PIN_COLOR;
  // eslint-disable-next-line unicorn/no-array-fill-with-reference-type -- canvas fill, not Array.fill
  context.fill(new Path2D(PIN_PATH));
  context.restore();
};

export class OpenStreetMapSiteMapImageService implements SiteMapImageGateway {
  async getSiteMapImage(location: SiteLocation): Promise<SiteMapImage> {
    const layout = computeSiteMapLayout({
      center: location,
      zoom: ZOOM,
      width: IMAGE_WIDTH,
      height: IMAGE_HEIGHT,
    });

    const tiles = await Promise.all(
      layout.tiles.map(async (tile) => ({ tile, image: await loadTile(tileUrl(tile)) })),
    );

    const canvas = document.createElement("canvas");
    canvas.width = IMAGE_WIDTH;
    canvas.height = IMAGE_HEIGHT;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas 2D context is not available");

    context.fillStyle = BACKGROUND_COLOR;
    context.fillRect(0, 0, IMAGE_WIDTH, IMAGE_HEIGHT);
    for (const { tile, image } of tiles) {
      context.drawImage(image, tile.left, tile.top);
    }
    drawPin(context, layout.pin);

    // Throws a SecurityError if a tile tainted the canvas (no CORS header): the export then goes
    // without the map.
    return {
      imageDataUrl: canvas.toDataURL("image/png"),
      attribution: OPENSTREETMAP_ATTRIBUTION,
      attributionUrl: OPENSTREETMAP_ATTRIBUTION_URL,
    };
  }
}
