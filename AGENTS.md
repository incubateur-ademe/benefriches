# Benefriches

Bénéfriches (ADEME incubator, beta.gouv) helps land-development project managers ("chargés d'opération d'aménagement") assess the economic, social and environmental impacts of reconverting a site, so that more brownfields get reconverted. The UI and all user-facing copy are in French.

Core flow: describe a **site** → describe a **reconversion project** on it → view the project's **impacts** over an evaluation period, compared with leaving the site as is.

- Site natures (`siteNatureSchema`): `FRICHE` (brownfield), `AGRICULTURAL_OPERATION`, `NATURAL_AREA`, `URBAN_ZONE`
- Project types (`developmentPlanTypeSchema`): `URBAN_PROJECT`, `PHOTOVOLTAIC_POWER_PLANT`
- Creation modes: `express` (generated from defaults) or `custom` (step-by-step wizard); sites can also come from `csv-import`, projects can be `duplicated`
- `soilsDistribution`: surface area per soil type, the input to most impact calculations
- Domain glossary: [CONTEXT.md](CONTEXT.md). Entries are named after the code terms and give the French UI wording; use these terms when naming things or talking about the domain, and update it with the `domain-modeling` skill when a term changes.
- Economic impact formulas (in French): [documentation-calculs-impacts.md](packages/shared/src/reconversion-project-impacts/documentation-calculs-impacts.md)

## Workspaces

pnpm monorepo; each workspace has its own AGENTS.md:

- `apps/api`: NestJS REST API, PostgreSQL/Knex, Clean Architecture — [apps/api/AGENTS.md](apps/api/AGENTS.md)
- `apps/web`: React SPA, Vite + Redux, Clean Architecture — [apps/web/AGENTS.md](apps/web/AGENTS.md)
- `apps/e2e-tests`: Playwright end-to-end tests — [apps/e2e-tests/AGENTS.md](apps/e2e-tests/AGENTS.md)
- `packages/shared`: framework-free TypeScript used by api and web — [packages/shared/AGENTS.md](packages/shared/AGENTS.md)
- `packages/release-notes`: posts the French release note to Teams after a production deploy (`notify-release` job in `.github/workflows/deploy-production.yml`); run directly by Node (type stripping, no build step) — [packages/release-notes/AGENTS.md](packages/release-notes/AGENTS.md)

Full-stack feature walkthrough: [docs/feature-example.md](docs/feature-example.md).

Feature docs (`docs/<feature>.md`, e.g. [lifecycle-emails.md](docs/lifecycle-emails.md)) give the business intent the code can't: what the feature does for users, its business rules and why, where to look, what must not break. Keep one under ~250 lines. Leave out what the code or tests already say (SQL, log lines, copy, file trees, test lists), ticket history, and follow-ups (Linear). Update it only when the intent, a rule or an invariant changes. Manual QA steps go in the Linear ticket, not the repo.

Skills live in `.agents/skills/` (canonical); `.claude/skills/<name>` are symlinks maintained by `pnpm agent-skills:sync` — edit under `.agents/skills/` and run it after adding a skill.

## Rules and nested instructions

Path-scoped rules live in `.claude/rules/`; Claude loads them automatically when it reads a matching file. Other agents (e.g. Codex): before creating or editing a file, read every rule with a glob matching its repo-relative path. One file can match several rules: a `*.controller.integration-spec.ts` matches `api-http`, `api-testing` and `testing`.

- [testing.md](.claude/rules/testing.md): `apps/**/*.spec.ts`, `apps/**/*.spec.tsx`, `apps/**/*.integration-spec.ts`, `packages/**/*.spec.ts`
- [api/api-core.md](.claude/rules/api/api-core.md): `apps/api/src/**/*.usecase.ts`, `apps/api/src/**/*.usecase.spec.ts`, `apps/api/src/**/core/events/*.event.ts`, `apps/api/src/**/*.module.ts`, `apps/api/src/**/*.handler.ts`, `apps/api/src/**/adapters/primary/*Handler.ts`, `apps/api/src/shared-kernel/adapters/events/**/*.ts`
- [api/api-persistence.md](.claude/rules/api/api-persistence.md): `apps/api/src/**/core/gateways/*Query.ts`, `apps/api/src/**/core/gateways/*Repository.ts`, `apps/api/src/**/Sql*Query.ts`, `apps/api/src/**/Sql*Repository.ts`, `apps/api/src/**/InMemory*Query.ts`, `apps/api/src/**/InMemory*Repository.ts`, `apps/api/src/**/Sql*.integration-spec.ts`
- [api/api-http.md](.claude/rules/api/api-http.md): `apps/api/src/**/*.controller.ts`, `apps/api/src/**/*.controller.integration-spec.ts`
- [api/api-db-migrations.md](.claude/rules/api/api-db-migrations.md): `apps/api/src/shared-kernel/adapters/sql-knex/migrations/*.ts`, `apps/api/src/shared-kernel/adapters/sql-knex/tableTypes.d.ts`
- [api/api-testing.md](.claude/rules/api/api-testing.md): `apps/api/src/**/*.spec.ts`, `apps/api/src/**/*.integration-spec.ts`, `apps/api/test/**/*.ts`

Also read each nested `AGENTS.md` on the path to the file: the five workspace ones listed above, and `apps/web/src/shared/core/wizard-form/AGENTS.md`. For e2e work, also read `.agents/skills/run-e2e-tests/SKILL.md` and `.agents/skills/create-e2e-test/SKILL.md`.

## Conventions

- Run scripts with pnpm, not npm: `pnpm --filter <api|web|shared|e2e-tests> <script>`.
- Keep `packages/shared` free of framework dependencies: it runs in both Node and the browser.
- Before writing a Zod schema, look for one to reuse in `packages/shared` (e.g. `surfaceAreaSchema`, `soilsDistributionSchema`).
- Enum-like types: `z.enum([...])` + `z.infer`; read the values with `.options`.
- Dates: use `date-fns`.
- New env var: add it to the app's `.env.example` (empty/off), then run `pnpm env-files:check` (also runs in pre-commit and CI): it names every other file to update.
- Database schema changes: use the `/create-database-migration` skill.
- To silence a lint rule on one line, use `// eslint-disable-next-line <rule>` (oxlint honours it).

## Changing `packages/shared`

The apps only pick up a change once shared is rebuilt and reinstalled:

```bash
pnpm --filter shared build
pnpm --filter api install && pnpm --filter web install
```

While iterating, `pnpm --filter shared dev` rebuilds on every change.

## Testing

How we design tests (what to test, structure, placement): [.claude/rules/testing.md](.claude/rules/testing.md). Read it when planning or brainstorming tests, not only when editing spec files.

- Unit (`*.spec.ts`): no real I/O, next to the code under test. HTTP adapter tests with a mocked transport (e.g. `mock.fn()` on `HttpService`) are unit tests.
- Integration (`*.integration-spec.ts`, in `adapters/`): real database via testcontainers, or real network calls.
- E2E (`apps/e2e-tests/tests/`): full user flows against the running stack; run them with the `/run-e2e-tests` skill.

`pnpm verify` is the definition of green, for you and for CI: repo checks, typecheck, lint, format check, and every workspace's unit and integration tests (not e2e). It needs Docker running for the API integration tests.

The pre-commit hook runs Talisman (secret scan), lint and format checks, not tests. While iterating, run the narrower commands below:

| Change            | Run                                                                                                                                                     |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/shared` | `pnpm --filter shared test`, `pnpm --filter api test`, `pnpm --filter web test`, `pnpm --filter e2e-tests typecheck` (page objects import shared types) |
| `apps/api`        | `pnpm --filter api test` (unit + integration)                                                                                                           |
| `apps/web`        | `pnpm --filter web test`                                                                                                                                |

Single file (paths are relative to the app directory):

- api unit, from `apps/api`: `node --import ./test/swc-esm-loader.mjs --test src/path/to/file.spec.ts` (`test:unit` appends the path to its glob, so it would run the whole suite)
- api integration: `pnpm --filter api test:integration:file src/path/to/file.integration-spec.ts`
- web: `pnpm --filter web test src/path/to/file.spec.ts`

## Git

Trunk-based: every push to `main` runs CI and deploys to staging; production deploy is manual, and a successful production deploy posts a release note to Teams. Don't bypass the pre-commit hook with `--no-verify`: a hook blocks it in Claude and trusted Codex sessions, not in other agents or untrusted Codex sessions.

Commits follow conventional commits, `type(scope): subject`, where the type is one of `feat`, `fix`, `refactor`, `test`, `docs` or `chore` and the scope is the workspace touched (`web`, `api`, `shared`, `e2e-tests`, `agents`; omit it when a change spans several). Write the subject in the imperative, lower-case, and keep commits small: one coherent step each.
