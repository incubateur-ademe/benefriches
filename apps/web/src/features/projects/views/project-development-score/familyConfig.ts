import type { LetterGrade } from "shared";

// Titles and one-line descriptions of the four impact-score families, shared by the score page
// and the PDF synthesis.

const isPositive = (grade: LetterGrade) => grade === "A" || grade === "B";

export const FAMILY_CONFIG = {
  localAuthorityEconomicScore: {
    title: "Finances de la collectivité locale",
    anchor: "finances-publiques",
    getDescription: (grade: LetterGrade) => {
      if (isPositive(grade)) return "Le projet a un impact économique positif pour la collectivité";
      if (grade === "C") return "Le projet a un impact économique neutre pour la collectivité";
      return "Le projet a un impact économique négatif pour la collectivité";
    },
  },
  fullTimeJobsScore: {
    anchor: "emploi",
    title: "Emploi",
    getDescription: (grade: LetterGrade) => {
      if (grade === "D") return "Le projet supprime des emplois";
      if (grade === "C") return "Le projet ne crée pas ou peu d'emplois";
      return "Le projet crée des emplois";
    },
  },
  localPeopleQualityOfLifeScore: {
    anchor: "qualite-de-vie",
    title: "Qualité de vie des riverains",
    getDescription: (grade: LetterGrade) => {
      if (isPositive(grade)) return "Le projet améliore le quotidien de nombreuses personnes";
      if (grade === "C") return "Le projet n'a pas d'impact positif sur le quotidien des riverains";
      return "Le projet a un impact négatif sur le quotidien des riverains";
    },
  },
  environmentScore: {
    anchor: "environnement",
    title: "Environnement",
    getDescription: (grade: LetterGrade) => {
      if (isPositive(grade)) return "Le projet préserve ou améliore l'environnement";
      if (grade === "C") return "Le projet n'a pas d'impact significatif sur l'environnement";
      return "Le projet a un impact néfaste sur l'environnement";
    },
  },
} as const;
