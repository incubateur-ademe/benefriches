import csvToJson from "convert-csv-to-json";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const schema = z.object({
  label: z.string(),
  value: z.number(),
  unit: z.enum(["%", "€", "kgCO2e", "kWh", "habitants"]),
  source: z.object({
    label: z.string().min(1),
    url: z.url().optional(),
  }),
  year: z.number().int(),
  updatedAt: z.string().min(1),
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
    const cle = l["Clé"]?.trim();
    const brut = l["Valeur"]?.replace(/\s/g, "").replace(",", ".");
    const valeur = Number(brut);
    if (!cle || !brut || Number.isNaN(valeur)) {
      throw new Error(`Ligne invalide : ${JSON.stringify(l)}`);
    }
    return [
      cle,
      schema.parse({
        label: l["Libellé"],
        value: valeur,
        unit: l["Unité"],
        source: { label: l["Source"], url: l["Url"] || undefined },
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
