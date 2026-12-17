import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { reportImpactsExportedRequestDtoSchema } from "./reportImpactsExported.dto";

const sections = {
  siteFeatures: true,
  projectFeatures: true,
  economicBalance: false,
  socioEconomicImpacts: true,
  socialImpacts: false,
  environmentalImpacts: true,
  aboutBenefriches: false,
};

const getIssuePaths = (input: unknown) => {
  const result = reportImpactsExportedRequestDtoSchema.safeParse(input);
  return result.success ? "no issue" : result.error.issues.map(({ path }) => path);
};

describe("reportImpactsExportedRequestDtoSchema", () => {
  it("accepts a synthesis export, which has no sections", () => {
    assert.deepStrictEqual(
      reportImpactsExportedRequestDtoSchema.parse({ format: "pdf", document: "synthesis" }),
      { format: "pdf", document: "synthesis" },
    );
  });

  it("accepts a detailed report export with the selected sections", () => {
    assert.deepStrictEqual(
      reportImpactsExportedRequestDtoSchema.parse({
        format: "pdf",
        document: "detailed_report",
        sections,
      }),
      { format: "pdf", document: "detailed_report", sections },
    );
  });

  it("reads an export without document as a detailed report", () => {
    assert.deepStrictEqual(
      reportImpactsExportedRequestDtoSchema.parse({ format: "pdf", sections }),
      {
        format: "pdf",
        document: "detailed_report",
        sections,
      },
    );
  });

  it("drops the sections sent with a synthesis export", () => {
    assert.deepStrictEqual(
      reportImpactsExportedRequestDtoSchema.parse({
        format: "pdf",
        document: "synthesis",
        sections,
      }),
      { format: "pdf", document: "synthesis" },
    );
  });

  it("rejects a detailed report export without sections", () => {
    assert.deepStrictEqual(getIssuePaths({ format: "pdf", document: "detailed_report" }), [
      ["sections"],
    ]);
  });

  it("rejects an unknown document", () => {
    assert.deepStrictEqual(getIssuePaths({ format: "pdf", document: "summary", sections }), [
      ["document"],
    ]);
  });
});
