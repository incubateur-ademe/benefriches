import { renderCard } from "./card.ts";
import { type Commit, isKnownCommit, listNonMergeCommits } from "./commits.ts";
import { publishRelease, renderMarkdown } from "./github-release.ts";
import { readGlossary, summariseCommits } from "./llm.ts";
import {
  buildPlainBlocks,
  buildSummaryBlocks,
  buildTitle,
  type Note,
  type NoteBlock,
} from "./note.ts";

// On GitHub Actions, emit a workflow command so the warning shows on the run summary page
// (the job never fails, so a plain stderr line would leave the run looking green and silent).
const escapeWorkflowCommand = (message: string) =>
  message.replaceAll("%", "%25").replaceAll("\r", "%0D").replaceAll("\n", "%0A");

const warn = (message: string) => {
  if (process.env["GITHUB_ACTIONS"] === "true") {
    process.stdout.write(`::warning::${escapeWorkflowCommand(message)}\n`);
  } else {
    process.stderr.write(`warning: ${message}\n`);
  }
};

const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const requireEnv = (name: string): string => {
  const value = process.env[name];
  if (value === undefined || value === "") throw new Error(`Missing environment variable ${name}`);
  return value;
};

const findPreviousCommit = (): string | undefined => {
  const previousCommit = process.env["PREVIOUS_COMMIT"];
  if (previousCommit === undefined || previousCommit === "") {
    warn("no previous commit: release note without changes, not posted to Teams");
    return undefined;
  }
  if (!isKnownCommit(previousCommit)) {
    warn(
      `previous commit ${previousCommit} is not in git history: release note without changes, not posted to Teams`,
    );
    return undefined;
  }
  return previousCommit;
};

const buildBlocks = async (commits: Commit[], repository: string): Promise<NoteBlock[]> => {
  try {
    const summary = await summariseCommits(
      commits,
      readGlossary(),
      requireEnv("RELEASE_NOTES_ANTHROPIC_API_KEY"),
    );
    if (summary.unclassifiedCommitIds.length > 0) {
      warn(
        `${summary.unclassifiedCommitIds.length} commit(s) not covered by the model, listed as "Non classés"`,
      );
    }
    return buildSummaryBlocks(summary, commits, repository);
  } catch (error: unknown) {
    warn(`LLM summary failed, using the plain commit list: ${errorMessage(error)}`);
    return buildPlainBlocks(commits);
  }
};

const postToTeams = async (note: Note): Promise<void> => {
  const response = await fetch(requireEnv("TEAMS_RELEASES_WEBHOOK_URL"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(renderCard(note)),
  });
  if (!response.ok) throw new Error(`Teams webhook answered ${response.status}`);
};

const main = async () => {
  const dryRun = process.argv.includes("--dry-run");
  const runNumber = requireEnv("RUN_NUMBER");
  const currentCommit = requireEnv("CURRENT_COMMIT");
  const repository = requireEnv("GITHUB_REPOSITORY");

  const previousCommit = findPreviousCommit();
  const commits =
    previousCommit === undefined ? [] : listNonMergeCommits(previousCommit, currentCommit);
  const noChangesText =
    previousCommit === undefined
      ? "Déploiement précédent inconnu : liste des changements indisponible."
      : "Aucun nouveau commit depuis le déploiement précédent (redéploiement ou retour arrière).";

  const note: Note = {
    title: buildTitle(`v${runNumber}`, new Date()),
    compareUrl:
      previousCommit === undefined
        ? undefined
        : `https://github.com/${repository}/compare/${previousCommit}...${currentCommit}`,
    blocks:
      commits.length === 0
        ? [{ kind: "notice", text: noChangesText }]
        : await buildBlocks(commits, repository),
  };

  if (dryRun) {
    process.stdout.write(`${JSON.stringify(renderCard(note), null, 2)}\n\n`);
    process.stdout.write(`${note.title}\n\n${renderMarkdown(note)}`);
    return;
  }

  try {
    publishRelease(requireEnv("RELEASE_TAG"), repository, note);
  } catch (error: unknown) {
    warn(`could not publish the GitHub Release: ${errorMessage(error)}`);
  }

  if (commits.length === 0) {
    process.stderr.write("no commits in range: nothing posted to Teams\n");
    return;
  }
  try {
    await postToTeams(note);
  } catch (error: unknown) {
    warn(`could not post to Teams: ${errorMessage(error)}`);
  }
};

main().catch((error: unknown) => {
  warn(errorMessage(error));
});
