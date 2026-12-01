import z from "zod";

import { addressSchema, fricheActivitySchema, siteNatureSchema } from "../../site";
import { surfaceAreaSchema } from "../../surface-area";

const baseDemoSiteDtoSchema = z.object({
  id: z.string(),
  surfaceArea: surfaceAreaSchema,
  address: addressSchema,
  nature: siteNatureSchema,
});

export const createDemoSiteDtoSchema = z.discriminatedUnion("nature", [
  baseDemoSiteDtoSchema.extend({
    nature: z.literal("FRICHE"),
    fricheActivity: fricheActivitySchema,
    builtSurfaceArea: surfaceAreaSchema.optional(),
    hasContaminatedSoils: z.boolean().optional(),
  }),
  baseDemoSiteDtoSchema.extend({
    nature: z.literal("AGRICULTURAL_OPERATION"),
    activity: z.string(),
  }),
  baseDemoSiteDtoSchema.extend({
    nature: z.literal("NATURAL_AREA"),
    type: z.string(),
  }),
]);

export type CreateDemoSiteDto = z.infer<typeof createDemoSiteDtoSchema>;
