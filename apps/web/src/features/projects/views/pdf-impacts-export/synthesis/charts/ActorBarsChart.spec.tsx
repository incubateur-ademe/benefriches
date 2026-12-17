import { getPdfBlockFills, getPdfBlockTexts } from "../__tests__/pdfTree";
import ActorBarsChart from "./ActorBarsChart";

const GREEN = "#18753c";
const RED = "#ce0500";
const LIGHT_GREEN = "#8cc5a0";
const LIGHT_RED = "#ee9e9b";
const AXIS_GREY = "#929292";

// Each row draws the zero axis, then its bar.
describe("ActorBarsChart", () => {
  it("draws an actor's total in a dark colour and the lines that make it up in a lighter one", () => {
    const chart = (
      <ActorBarsChart
        width={400}
        groups={[
          [
            { label: "Aménageur · bilan de l'opération", amount: -351999, level: "total" },
            { label: "Transaction foncière", amount: 120000, level: "detail" },
            { label: "Aménagement du site", amount: -471999, level: "detail" },
          ],
          [{ label: "Riverains", amount: 53411, level: "total" }],
        ]}
      />
    );

    expect({ texts: getPdfBlockTexts(chart), fills: getPdfBlockFills(chart) }).toEqual({
      texts: [
        "Aménageur · bilan de l'opération",
        "-352 k€",
        "Transaction foncière",
        "+120 k€",
        "Aménagement du site",
        "-472 k€",
        "Riverains",
        "+53 k€",
      ],
      fills: [AXIS_GREY, RED, AXIS_GREY, LIGHT_GREEN, AXIS_GREY, LIGHT_RED, AXIS_GREY, GREEN],
    });
  });

  it("draws only the axis for an amount that prints as 0 k€", () => {
    const chart = (
      <ActorBarsChart
        width={400}
        groups={[
          [{ label: "Riverains", amount: 300, level: "total" }],
          [{ label: "Société française et mondiale", amount: -321700, level: "total" }],
        ]}
      />
    );

    expect({ texts: getPdfBlockTexts(chart), fills: getPdfBlockFills(chart) }).toEqual({
      texts: ["Riverains", "0 k€", "Société française et mondiale", "-322 k€"],
      fills: [AXIS_GREY, AXIS_GREY, RED],
    });
  });
});
