import { format } from "date-fns";

import { formatNumberFr } from "@/shared/core/format-number/formatNumber";

import { formatETPImpact } from "../../shared/formatImpactValue";
import {
  formatMonetaryImpactPdf,
  formatNumberPdf,
  formatSurfaceAreaImpactPdf,
  formatSurfaceAreaPdf,
  replaceNonBreakingSpacePdf,
} from "../pdf-export/format";

const NO_BREAK_SPACE = String.fromCharCode(160);

// A figure and its unit must stay on one line ("+246 909 €"). Marianne has a glyph for the plain
// no-break space and react-pdf never breaks on it; the narrow one that Intl outputs has no glyph.
export const keepOnOneLine = (formatted: string): string =>
  replaceNonBreakingSpacePdf(formatted).replaceAll(" ", NO_BREAK_SPACE);

const NARROW_NO_BREAK_SPACE = String.fromCharCode(0x202f);

// French puts a space before ";", ":", "?", "!" and inside « »: a line must not break there.
// The copy the app writes for its cards ("+246 909 €") separates thousands with narrow no-break
// spaces, which Marianne cannot draw: they become plain no-break spaces.
export const withFrenchSpacing = (text: string): string =>
  text
    .replaceAll(NARROW_NO_BREAK_SPACE, NO_BREAK_SPACE)
    .replaceAll(/ ([;:?!»])/g, `${NO_BREAK_SPACE}$1`)
    .replaceAll("« ", `«${NO_BREAK_SPACE}`);

type SignOption = { withSign: boolean };

export const formatEuros = (amount: number): string =>
  keepOnOneLine(formatMonetaryImpactPdf(amount));

// "+323 k€": amounts rounded to the thousand, as announced on the page that uses it.
export const formatThousandEuros = (
  amount: number,
  { withSign }: SignOption = { withSign: true },
): string => {
  // "+ 0" turns the -0 of a small negative amount into 0
  const thousands = Math.round(amount / 1000) + 0;
  const formatted = formatNumberFr(thousands, {
    maximumFractionDigits: 0,
    signDisplay: withSign ? "exceptZero" : "never",
  });
  return keepOnOneLine(`${formatted} k€`);
};

export const formatFullTimeJobs = (
  value: number,
  { withSign }: SignOption = { withSign: true },
): string => keepOnOneLine(formatETPImpact(value, { withSignPrefix: withSign }));

export const formatSurfaceAreaImpact = (value: number): string =>
  keepOnOneLine(formatSurfaceAreaImpactPdf(value));

export const formatSurfaceArea = (value: number): string =>
  keepOnOneLine(formatSurfaceAreaPdf(value));

// whole tonnes: "+12 346 t"
export const formatCo2Tons = (value: number): string => {
  const formatted = formatNumberFr(Math.round(value) + 0, {
    maximumFractionDigits: 0,
    signDisplay: "exceptZero",
  });
  return keepOnOneLine(`${formatted} t`);
};

export const formatQuantity = (value: number, unit: string): string =>
  keepOnOneLine(`${formatNumberPdf(value)} ${unit}`);

export const formatDate = (date: Date): string => format(date, "dd/MM/yyyy");

// Impact labels are written for the web lists, with a leading emoji the PDF does not use.
export const withoutLeadingEmoji = (label: string): string =>
  label.replace(/^[^\p{L}\p{N}]+/u, "").trim();

export const lowerFirst = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1);

export const upperFirst = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
