import type { ProjectDevelopmentScore } from "shared";

export type DevelopmentScoreFamilyKey = keyof ProjectDevelopmentScore["details"];

// The four impact-score families, in the order the score page and the PDF synthesis show them
// (not sorted by grade).
export const DEVELOPMENT_SCORE_FAMILY_KEYS = [
  "localAuthorityEconomicScore",
  "fullTimeJobsScore",
  "localPeopleQualityOfLifeScore",
  "environmentScore",
] as const satisfies readonly DevelopmentScoreFamilyKey[];
