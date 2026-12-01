import { v4 as uuid } from "uuid";

import { createAppAsyncThunk } from "@/app/store/appAsyncThunk";

// Resolves with the id of the new project, so the caller can open its update flow.
export const projectDuplicationRequested = createAppAsyncThunk<
  string,
  { reconversionProjectId: string }
>("projects/duplicationRequested", async ({ reconversionProjectId }, { extra }) => {
  const newProjectId = uuid();
  await extra.duplicateProjectService.duplicate({ reconversionProjectId, newProjectId });
  return newProjectId;
});
