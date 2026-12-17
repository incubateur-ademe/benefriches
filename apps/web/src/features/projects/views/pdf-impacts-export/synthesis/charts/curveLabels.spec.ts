import { placeCurveLabels } from "./curveLabels";

describe("placeCurveLabels", () => {
  it("puts the end label above the last point and the break-even label in the upper left corner of its point on a rising curve", () => {
    const labels = placeCurveLabels({
      points: [
        { x: 0, y: 180 },
        { x: 200, y: 100 },
        { x: 400, y: 20 },
      ],
      zeroY: 100,
      plotArea: { left: 0, right: 400, bottom: 200 },
      labelHeight: 10,
      endLabelWidth: 100,
      marker: { point: { x: 200, y: 100 }, labelWidth: 80 },
      gap: 5,
      clearance: 2,
    });

    expect(labels).toEqual({
      endLabel: { left: 295, top: 5, width: 100, height: 10, align: "right" },
      markerLabel: { left: 115, top: 85, width: 80, height: 10, align: "right" },
    });
  });

  it("moves the break-even label to the lower right corner of its point when it would leave the plot area on the left", () => {
    const labels = placeCurveLabels({
      points: [
        { x: 0, y: 150 },
        { x: 40, y: 100 },
        { x: 400, y: 20 },
      ],
      zeroY: 100,
      plotArea: { left: 0, right: 400, bottom: 200 },
      labelHeight: 10,
      endLabelWidth: 100,
      marker: { point: { x: 40, y: 100 }, labelWidth: 80 },
      gap: 5,
      clearance: 2,
    });

    expect(labels).toEqual({
      endLabel: { left: 295, top: 5, width: 100, height: 10, align: "right" },
      markerLabel: { left: 45, top: 105, width: 80, height: 10, align: "left" },
    });
  });

  it("puts the end label below the last point when the curve comes down onto the position above it", () => {
    const labels = placeCurveLabels({
      points: [
        { x: 0, y: 100 },
        { x: 200, y: 120 },
        { x: 400, y: 180 },
      ],
      zeroY: 100,
      plotArea: { left: 0, right: 400, bottom: 200 },
      labelHeight: 10,
      endLabelWidth: 100,
      gap: 5,
      clearance: 2,
    });

    expect(labels).toEqual({
      endLabel: { left: 295, top: 185, width: 100, height: 10, align: "right" },
      markerLabel: undefined,
    });
  });

  it("lifts the end label clear of the curve when there is no room below a last point at the bottom", () => {
    const labels = placeCurveLabels({
      points: [
        { x: 0, y: 100 },
        { x: 200, y: 120 },
        { x: 400, y: 195 },
      ],
      zeroY: 50,
      plotArea: { left: 0, right: 400, bottom: 200 },
      labelHeight: 10,
      endLabelWidth: 100,
      gap: 5,
      clearance: 2,
    });

    expect(labels).toEqual({
      endLabel: { left: 295, top: 105, width: 100, height: 10, align: "right" },
      markerLabel: undefined,
    });
  });

  it("puts the end label below the last point when the position above it sits on the zero line", () => {
    const labels = placeCurveLabels({
      points: [
        { x: 0, y: 200 },
        { x: 250, y: 112 },
        { x: 400, y: 110 },
      ],
      zeroY: 100,
      plotArea: { left: 0, right: 400, bottom: 200 },
      labelHeight: 10,
      endLabelWidth: 100,
      gap: 5,
      clearance: 2,
    });

    expect(labels).toEqual({
      endLabel: { left: 295, top: 115, width: 100, height: 10, align: "right" },
      markerLabel: undefined,
    });
  });

  it("puts the break-even label beside the end label when the cost is compensated in the last years", () => {
    const labels = placeCurveLabels({
      points: [
        { x: 0, y: 180 },
        { x: 380, y: 100 },
        { x: 400, y: 90 },
      ],
      zeroY: 100,
      plotArea: { left: 0, right: 400, bottom: 200 },
      labelHeight: 10,
      endLabelWidth: 100,
      marker: { point: { x: 380, y: 100 }, labelWidth: 80 },
      gap: 5,
      clearance: 2,
    });

    expect(labels).toEqual({
      endLabel: { left: 295, top: 75, width: 100, height: 10, align: "right" },
      markerLabel: { left: 210, top: 85, width: 80, height: 10, align: "right" },
    });
  });
});
