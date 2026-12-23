import csvToJson from "convert-csv-to-json";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const schema = z.object({
  label: z.string(),
  value: z.number(),
  unit: z.string(),
  source: z
    .object({
      label: z.string().optional(),
      url: z.url().optional(),
    })
    .optional(),
  year: z.number().int().optional(),
  updatedAt: z.string().min(1).optional(),
});

const path = fileURLToPath(import.meta.resolve("../data/values.csv"));
const csv = readFileSync(path, "utf8").replace(/^\uFEFF/, "");

const rows = csvToJson
  .fieldDelimiter(",")
  .supportQuotedField(true)
  .trimHeaderFieldWhiteSpace(true)
  .csvStringToJson(csv.replace(/^\uFEFF/, ""));

const data = Object.fromEntries(
  rows.map((l) => {
    const cle = l["Cléd'identificationdanslecode"]?.trim();
    const brut = l["Valeur"]?.replace(/\s/g, "").replace(",", ".");
    const valeur = Number(brut);
    if (!cle || !brut || Number.isNaN(valeur)) {
      throw new Error(`Ligne invalide : ${JSON.stringify(l)}`);
    }
    const sourceLabel = l["Source"] || undefined;
    const sourceUrl = l["Url"] || undefined;
    return [
      cle,
      schema.parse({
        label: l["Libellé"],
        value: valeur,
        unit: l["Unité"],
        source:
          sourceUrl || sourceLabel
            ? { label: sourceLabel, url: sourceUrl }
            : undefined,
        year: Number(l["Annéederéférence"]) || undefined,
        updatedAt: l["Vérifiéle"] || undefined,
      }),
    ];
  }),
);

writeFileSync(
  new URL("../src/values.ts", import.meta.url),
  `// Fichier généré depuis le CSV, ne pas modifier à la main
export default ${JSON.stringify(data, null, 2)} as const;
`,
);
