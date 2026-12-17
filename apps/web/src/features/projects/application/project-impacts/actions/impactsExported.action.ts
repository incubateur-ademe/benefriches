import type { ReportImpactsExportedRequestDto } from "shared";

import { createAppAsyncThunk } from "@/app/store/appAsyncThunk";

// Reports a download of the project's impacts to the API, which records it as an impacts export:
// the format, the document and, for the detailed report, its sections.
// Best effort: the download never waits for it and a failure is never shown to the user.
export const impactsExported = createAppAsyncThunk<
  void,
  { projectId: string } & ReportImpactsExportedRequestDto
>("projectImpacts/impactsExported", async ({ projectId, ...impactsExport }, { extra }) => {
  try {
    await extra.reconversionProjectImpacts.reportImpactsExported(projectId, impactsExport);
  } catch {
    // Swallowed on purpose: recording the export must never affect the user.
  }
});
