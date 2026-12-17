import type { SiteLocation } from "../../core/site-map/SiteMapImageGateway";

const TILE_SIZE = 256;

type Viewport = {
  center: SiteLocation;
  zoom: number;
  // size of the image, in pixels
  width: number;
  height: number;
};

type PlacedTile = {
  x: number;
  y: number;
  zoom: number;
  // position of the tile's top-left corner in the image, in pixels
  left: number;
  top: number;
};

type SiteMapLayout = {
  tiles: PlacedTile[];
  // where the site lands in the image, in pixels
  pin: { x: number; y: number };
};

// Web Mercator, as used by slippy-map tiles (https://wiki.openstreetmap.org/wiki/Slippy_map_tilenames).
const toWorldPixel = ({ lat, long }: SiteLocation, zoom: number) => {
  const worldSize = TILE_SIZE * 2 ** zoom;
  const latInRadians = (lat * Math.PI) / 180;
  return {
    x: ((long + 180) / 360) * worldSize,
    y:
      ((1 - Math.log(Math.tan(latInRadians) + 1 / Math.cos(latInRadians)) / Math.PI) / 2) *
      worldSize,
  };
};

const wrap = (value: number, modulo: number) => ((value % modulo) + modulo) % modulo;

// Which tiles cover an image centred on the site, where to draw each one and where the pin goes.
// The image is aligned on whole world pixels so that tiles are drawn without resampling.
export const computeSiteMapLayout = ({ center, zoom, width, height }: Viewport): SiteMapLayout => {
  const centerPixel = toWorldPixel(center, zoom);
  const originX = Math.round(centerPixel.x - width / 2);
  const originY = Math.round(centerPixel.y - height / 2);
  const tilesPerAxis = 2 ** zoom;

  const firstColumn = Math.floor(originX / TILE_SIZE);
  const lastColumn = Math.floor((originX + width - 1) / TILE_SIZE);
  const firstRow = Math.max(0, Math.floor(originY / TILE_SIZE));
  const lastRow = Math.min(tilesPerAxis - 1, Math.floor((originY + height - 1) / TILE_SIZE));

  const tiles: PlacedTile[] = [];
  for (let row = firstRow; row <= lastRow; row++) {
    for (let column = firstColumn; column <= lastColumn; column++) {
      tiles.push({
        x: wrap(column, tilesPerAxis),
        y: row,
        zoom,
        left: column * TILE_SIZE - originX,
        top: row * TILE_SIZE - originY,
      });
    }
  }

  return { tiles, pin: { x: centerPixel.x - originX, y: centerPixel.y - originY } };
};
