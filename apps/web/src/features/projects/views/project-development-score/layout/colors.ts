import type { LetterGrade } from "shared";

import type { ClassValue } from "@/shared/views/clsx";

// Tailwind classes must stay literal for its scanner; the raw hex values are for the PDF.
export const LETTER_GRADE_COLORS = {
  A: {
    bgLightColor: "bg-[#03814114]",
    bgColor: "bg-[#038141]",
    textColor: "text-[#ffffff]",
    hex: "#038141",
    textHex: "#ffffff",
  },
  B: {
    bgLightColor: "bg-[#85bb2f1a]",
    bgColor: "bg-[#85bb2f]",
    textColor: "text-[#ffffff]",
    hex: "#85bb2f",
    textHex: "#ffffff",
  },
  C: {
    bgLightColor: "bg-[#fecb021a]",
    bgColor: "bg-[#fecb02]",
    textColor: "text-[#161616]",
    hex: "#fecb02",
    textHex: "#161616",
  },
  D: {
    bgLightColor: "bg-[#ee81001a]",
    bgColor: "bg-[#ee8100]",
    textColor: "text-[#ffffff]",
    hex: "#ee8100",
    textHex: "#ffffff",
  },
  E: {
    bgLightColor: "bg-[#e63e111a]",
    bgColor: "bg-[#e63e11]",
    textColor: "text-[#ffffff]",
    hex: "#e63e11",
    textHex: "#ffffff",
  },
} as const satisfies Record<
  LetterGrade,
  {
    bgLightColor: ClassValue;
    bgColor: ClassValue;
    textColor: ClassValue;
    hex: string;
    textHex: string;
  }
>;
