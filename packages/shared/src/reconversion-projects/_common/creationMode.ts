import { z } from "zod";

export const reconversionProjectCreationModeSchema = z.enum([
  "demo",
  "custom",
  "duplicated",
  "csv-import",
]);
export type ReconversionProjectCreationMode = z.infer<typeof reconversionProjectCreationModeSchema>;
