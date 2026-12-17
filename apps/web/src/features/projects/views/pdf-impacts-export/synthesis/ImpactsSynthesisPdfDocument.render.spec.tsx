import type * as ReactPdf from "@react-pdf/renderer";
import { Font, renderToBuffer, type PageProps } from "@react-pdf/renderer";

import { impactsSynthesisPdfFixtures } from "./__tests__/impactsSynthesisPdf.fixture";

// A real react-pdf render (layout, text shaping with the Marianne fonts, pagination), where the
// other specs only read the element tree.
//
// Each page of the synthesis is one sheet that never wraps: react-pdf prints one page per page
// component whatever its content, and what does not fit slides under the footer or off the
// sheet. Here every page wraps instead, on a sheet shorter than A4 by the spare height it must
// keep: content that does not fit with that margin flows onto an extra page.
//
// The web app serves the fonts by URL: here they are read from its public folder. The header
// logos and the map are not embedded: react-pdf warns that it cannot open their URL as a file,
// and leaves them out. Giving it the files does not work in this environment (pdfkit's image
// loader rejects a buffer under jsdom, a data URL included); their boxes keep their size.
const sheet = vi.hoisted(() => ({ spareHeight: 0 }));

vi.mock("@react-pdf/renderer", async (importOriginal) => {
  const actual = await importOriginal<typeof ReactPdf>();
  const { A4_HEIGHT, A4_WIDTH } = await import("./theme");
  const WrappingPage = ({ style, ...props }: PageProps) => {
    // the pinned height of the real page would keep the overflow on it
    const {
      minHeight: _minHeight,
      maxHeight: _maxHeight,
      ...pageStyle
    } = Object.assign({}, ...[style].flat()) as Record<string, unknown>;
    return (
      <actual.Page
        {...props}
        size={[A4_WIDTH, A4_HEIGHT - sheet.spareHeight]}
        wrap
        style={pageStyle as PageProps["style"]}
      />
    );
  };
  return { ...actual, Page: WrappingPage };
});

const PUBLIC_DIR = decodeURI(
  import.meta.url.replace(/^file:\/\//, "").replace(/\/src\/.*$/, "/public"),
);

const SITE_MAP = {
  imageDataUrl: "/img/site-map.png",
  attribution: "© les contributeurs d'OpenStreetMap",
  attributionUrl: "https://www.openstreetmap.org/copyright",
};

// room every page keeps free, in points, for a longer copy or a different font rendering
const SPARE_HEIGHT = 24;

const countPages = (pdf: Uint8Array): number =>
  new TextDecoder("latin1").decode(pdf).match(/\/Type \/Page\b/g)?.length ?? 0;

const renderPages = async (
  props: (typeof impactsSynthesisPdfFixtures)["urbanProjectOnRailwayFriche"] & {
    siteMap?: typeof SITE_MAP;
  },
  spareHeight: number,
): Promise<number> => {
  sheet.spareHeight = spareHeight;
  vi.spyOn(console, "warn").mockImplementation(() => {});
  const registerFont = Font.register.bind(Font);
  vi.spyOn(Font, "register").mockImplementation((font) => {
    if ("fonts" in font) {
      registerFont({
        ...font,
        fonts: font.fonts.map((source) => ({ ...source, src: `${PUBLIC_DIR}${source.src}` })),
      });
    }
  });
  // imported after the fonts are redirected: the styles module registers them when loaded
  const { default: ImpactsSynthesisPdfDocument } = await import("./ImpactsSynthesisPdfDocument");

  return countPages(await renderToBuffer(<ImpactsSynthesisPdfDocument {...props} />));
};

describe("ImpactsSynthesisPdfDocument rendered by react-pdf", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const cases = Object.entries(impactsSynthesisPdfFixtures).flatMap(([name, fixture]) => [
    { name: `${name} without a site map`, props: fixture },
    { name: `${name} with a site map`, props: { ...fixture, siteMap: SITE_MAP } },
  ]);

  for (const { name, props } of cases) {
    it(`fits ${name} on 2 pages with ${SPARE_HEIGHT} pt to spare on each`, async () => {
      const pages = await renderPages(props, SPARE_HEIGHT);

      expect(pages).toBe(2);
    });
  }

  it("spreads onto more pages a synthesis that does not fit its sheets", async () => {
    const pages = await renderPages(impactsSynthesisPdfFixtures.urbanProjectOnRailwayFriche, 300);

    expect(pages).toBeGreaterThan(2);
  });
});
