# Release notes

Publishes a French release note after a production deploy, as a GitHub Release and as an Adaptive Card in Microsoft Teams: summarises the commits since the previous production deploy with Claude. Run in CI by the `notify-release` job of [deploy-production.yml](../../.github/workflows/deploy-production.yml); it never fails the workflow, failures show as warnings on the run.

- Each production deploy has its own git tag, `production-v<run number>`, created by the job and never moved. The previous deploy is the tag with the highest run number below the current one.
- Every deploy gets a Release, even when the LLM call or the Teams post fails. Without new commits (redeploy, rollback), the Release says so and nothing is posted to Teams. Re-running the job updates the Release and posts to Teams again.
- [src/note.ts](src/note.ts) builds the content once; [src/card.ts](src/card.ts) and [src/github-release.ts](src/github-release.ts) only render it.
- Run by Node directly (type stripping, no build step): `pnpm --filter release-notes start`.
- `pnpm --filter release-notes dry-run` (`--dry-run`) prints the card JSON and the Release markdown and publishes nothing, but still calls the LLM when `RELEASE_NOTES_ANTHROPIC_API_KEY` is set.
- Env vars: `RUN_NUMBER`, `CURRENT_COMMIT`, `GITHUB_REPOSITORY`, `PREVIOUS_COMMIT` (missing: Release without the list of changes, nothing posted to Teams), `RELEASE_NOTES_ANTHROPIC_API_KEY` (missing: plain commit list), `RELEASE_TAG` and `GH_TOKEN` (missing: no Release), `TEAMS_RELEASES_WEBHOOK_URL` (missing: no Teams post). The last three are not needed with `--dry-run`.
- The Claude model name is a single constant, `MODEL` in [src/llm.ts](src/llm.ts).
- It reads the root [CONTEXT.md](../../CONTEXT.md) glossary at runtime to word the note: keep that file's French UI terms accurate.
- No unit tests, by decision: check changes with `--dry-run`.
