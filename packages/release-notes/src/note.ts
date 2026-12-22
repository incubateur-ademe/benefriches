import type { Commit } from "./commits.ts";
import { AREAS, type OtherChange, type ReleaseSummary } from "./llm.ts";

// The content of a release note, independent of where it is published (Teams card, GitHub Release).
export type NoteBlock =
  | { kind: "section" | "group" | "subtitle" | "description" | "notice" | "change"; text: string }
  | { kind: "commit"; text: string; body: string };

export type Note = {
  title: string;
  compareUrl: string | undefined;
  blocks: NoteBlock[];
};

const CONVENTIONAL_TYPE_REGEX = /^(\w+)(\([^)]*\))?!?:/;
const OTHER_TYPE = "other";
const SHORT_ID_LENGTH = 7;

const getCommitType = (subject: string): string =>
  CONVENTIONAL_TYPE_REGEX.exec(subject)?.[1]?.toLowerCase() ?? OTHER_TYPE;

const groupByType = (commits: Commit[]): Map<string, Commit[]> => {
  const groups = new Map<string, Commit[]>();
  for (const commit of commits) {
    const type = getCommitType(commit.subject);
    groups.set(type, [...(groups.get(type) ?? []), commit]);
  }
  return groups;
};

const formatDate = (date: Date): string =>
  new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" }).format(date);

export const buildTitle = (version: string, date: Date): string =>
  `Bénéfriches ${version} - ${formatDate(date)}`;

const buildCommit = (commit: Commit): NoteBlock => ({
  kind: "commit",
  text: `${commit.subject} (\`${commit.id.slice(0, SHORT_ID_LENGTH)}\`)`,
  body: commit.body,
});

const buildSubtitle = (text: string): NoteBlock => ({ kind: "subtitle", text });

export const buildPlainBlocks = (commits: Commit[]): NoteBlock[] =>
  [...groupByType(commits)].flatMap(([type, typeCommits]) =>
    [buildSubtitle(`${type} (${typeCommits.length})`)].concat(typeCommits.map(buildCommit)),
  );

const buildChange = (summary: string, commitIds: string[], repository: string): NoteBlock => {
  const links = commitIds
    .map((id) => `[${id.slice(0, SHORT_ID_LENGTH)}](https://github.com/${repository}/commit/${id})`)
    .join(", ");
  return { kind: "change", text: `${summary} (${links})` };
};

const buildChangeGroup = (
  title: string,
  changes: OtherChange[],
  repository: string,
): NoteBlock[] =>
  changes.length === 0
    ? []
    : [
        { kind: "group", text: title },
        ...AREAS.flatMap((area): NoteBlock[] => {
          const areaChanges = changes.filter((change) => change.area === area);
          return areaChanges.length === 0
            ? []
            : [buildSubtitle(area)].concat(
                areaChanges.map(({ summary, commitIds }) =>
                  buildChange(summary, commitIds, repository),
                ),
              );
        }),
      ];

export const buildSummaryBlocks = (
  summary: ReleaseSummary,
  commits: Commit[],
  repository: string,
): NoteBlock[] => {
  const unclassified = commits.filter((commit) =>
    summary.unclassifiedCommitIds.includes(commit.id),
  );
  const fixes = summary.otherChanges.filter((change) => change.userVisibleFix);
  const internal = summary.otherChanges.filter((change) => !change.userVisibleFix);

  const features: NoteBlock[] =
    summary.features.length === 0
      ? [{ kind: "notice", text: "Aucune nouveauté dans cette version." }]
      : summary.features.flatMap((feature): NoteBlock[] => [
          buildSubtitle(feature.title),
          { kind: "description", text: feature.description },
        ]);

  const unclassifiedBlocks: NoteBlock[] =
    unclassified.length === 0
      ? []
      : [
          buildSubtitle("Non classés"),
          ...unclassified.map((commit) => buildChange(commit.subject, [commit.id], repository)),
        ];

  return [
    { kind: "section", text: "Nouveautés" },
    ...features,
    { kind: "section", text: "Autres changements" },
    ...buildChangeGroup("Corrections visibles par les utilisateurs", fixes, repository),
    ...buildChangeGroup("Changements internes", internal, repository),
    ...unclassifiedBlocks,
  ];
};
