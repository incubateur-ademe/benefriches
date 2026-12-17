import type { LetterGrade } from "shared";

import { LETTER_GRADE_COLORS } from "../../project-development-score/layout/colors";

// The validated mockups are drawn at 794 × 1123 px (A4 at 96 dpi); the PDF is in points (72 dpi).
// Sizes are written as in the mockups and converted here.
export const px = (mockupPixels: number): number => mockupPixels * 0.75;

export const A4_WIDTH = 595.28;
export const A4_HEIGHT = 841.89;

export const COLORS = {
  text: "#161616",
  textMuted: "#3a3a3a",
  textLight: "#666666",
  blueFrance: "#000091",
  positive: "#18753c",
  negative: "#ce0500",
  // lighter shades of the two: the areas of the curve, the bars of the detail lines
  positiveArea: "#dcefe2",
  negativeArea: "#f9d6d5",
  positiveLight: "#8cc5a0",
  negativeLight: "#ee9e9b",
  greyBackground: "#f6f6f6",
  border: "#dddddd",
  divider: "#eeeeee",
  axis: "#929292",
  // the summary cards of the app's Aperçu tab (theme colours of main.css)
  breakEvenBadge: "#daf2fb", // blue-ultralight
  breakEvenIcon: "#22afe5", // blue-medium
  gainBadge: "#b8fec9", // success-ultralight
  lossBadge: "#ffe9e9", // error-ultralight
} as const;

export const getAmountColor = (amount: number): string => {
  if (amount > 0) return COLORS.positive;
  if (amount < 0) return COLORS.negative;
  return COLORS.text;
};

// For an amount printed in thousands of euros: under 500 € it reads "0 k€" and takes no colour.
export const getThousandsAmountColor = (amount: number): string =>
  getAmountColor(Math.round(amount / 1000) + 0);

// Whether an amount printed in thousands of euros shows as something other than "0 k€".
export const isVisibleInThousands = (amount: number): boolean => Math.round(amount / 1000) !== 0;

// The grade colours of the app's score page: white text on A, B, D and E, dark text on C.
export const getGradeColors = (grade: LetterGrade): { background: string; text: string } => ({
  background: LETTER_GRADE_COLORS[grade].hex,
  text: LETTER_GRADE_COLORS[grade].textHex,
});

type TextMetrics = {
  fontSize: number;
  lineHeight: number;
  marginTop: number;
  marginBottom: number;
};

// ascent (1.1) + descent (0.4) of Marianne, in em
const MARIANNE_CONTENT_HEIGHT = 1.5;

// Size and line height of a text, in points. They always go together, for two react-pdf rules:
// - a unitless lineHeight is resolved against the fontSize of the same style object (18 when it
//   has none), not against the inherited size;
// - the first baseline sits at the font ascent from the top of the line, where a browser centres
//   the glyphs in the line box. The margins shift the text by that difference (the half-leading),
//   so that a tight line height keeps capitals centred, as in the mockups.
export const fontInPoints = (fontSize: number, lineHeight = 1.45): TextMetrics => {
  const halfLeading = ((lineHeight - MARIANNE_CONTENT_HEIGHT) / 2) * fontSize;
  return { fontSize, lineHeight, marginTop: halfLeading, marginBottom: -halfLeading };
};

// Same, for a size written in mockup pixels.
export const font = (mockupPixels: number, lineHeight = 1.45): TextMetrics =>
  fontInPoints(px(mockupPixels), lineHeight);
