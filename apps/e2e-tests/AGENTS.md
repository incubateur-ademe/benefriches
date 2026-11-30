# E2E tests

Playwright tests of full user flows, run against the e2e docker-compose stack described by `.e2e-stack` at the repository root (written by `node scripts/e2e-stack.ts up <slot>`), else the default stack on `http://localhost:3001` (see [playwright.config.ts](playwright.config.ts)). To start the stack and run tests, use the `run-e2e-tests` skill. To write a test (page object, fixtures, spec), use the `create-e2e-test` skill.

## Targets

`E2E_TARGET_ENV` selects the target ([target-environment.ts](target-environment.ts)):

- `local-stack` (default): the docker e2e stack. Emails are read from its MailCatcher. `lifecycleEmails` is on: the API sends lifecycle emails such as the welcome email.
- `production-like`: a deployed app at `BASE_URL`, e.g. staging. Emails go through Brevo and are read from a [testmail.app](https://testmail.app/docs/) namespace (`<namespace>.<tag>@inbox.testmail.app`), which needs `E2E_TESTMAIL_NAMESPACE` and `E2E_TESTMAIL_API_KEY`. An email can take up to 45 s to arrive, so the default test timeout is 90 s instead of 30 s. `lifecycleEmails` is off, so the welcome-email test skips. [global-setup.ts](global-setup.ts) fails the run before any test if a variable is missing or `BASE_URL` is unreachable.

The [nightly workflow](../../.github/workflows/e2e-tests-staging.yml) runs the suite as `production-like` against staging every night and on manual trigger (`gh workflow run e2e-tests-staging.yml`). It runs in the `staging` GitHub environment (`WEBAPP_BASE_URL` variable, passed as `BASE_URL`), reads the testmail.app repository secrets, uploads the HTML report and fails red with no notification.

## Monkey agent

`pnpm --filter e2e-tests monkey` lets a Claude Code agent explore a deployed webapp through Playwright MCP, needs `BASE_URL` and the testmail.app variables, and writes each run to `monkey-runs/<timestamp>/`. It stops at the first budget it exhausts: 150 turns, 30 minutes, $5 or 5 distinct hard errors (`MONKEY_MAX_TURNS`, `MONKEY_TIMEOUT_MINUTES`, `MONKEY_MAX_COST_USD`, `MONKEY_MAX_HARD_ERRORS`). It exits with 1 on a hard error, 2 when it fails, 0 otherwise. The [Monkey agent on staging workflow](../../.github/workflows/monkey-agent-staging.yml) runs it against staging every Monday at 04:00 UTC and on manual trigger (`gh workflow run monkey-agent-staging.yml`), writes the run's summary to the job summary and uploads the run folder as the `monkey-run` artifact. [monkey/README.md](monkey/README.md) describes the run, the workflow and how to read a report.

## Checks

Run `pnpm --filter e2e-tests typecheck && pnpm --filter e2e-tests lint && pnpm --filter e2e-tests format:check`, and `pnpm --filter e2e-tests test` for the unit tests of `monkey/`. They don't need the stack. `pnpm --filter e2e-tests test:monkey-browser` tests the monkey hard-error detector in Playwright's Chromium.

## Layout

- `pages/`: page objects, one per page or wizard. Specs hold no selectors.
- [fixtures/auth.fixtures.ts](fixtures/auth.fixtures.ts): `authenticatedPage` registers a fresh user (unique email) through the API for each test, so tests share no data and run in parallel; `authenticatedApiClient` is an API client logged in as that user.
- `fixtures/helpers/`: API seeding ([site-creation.helpers.ts](fixtures/helpers/site-creation.helpers.ts), [reconversion-project-creation.helpers.ts](fixtures/helpers/reconversion-project-creation.helpers.ts)), fr-FR formats ([format.helpers.ts](fixtures/helpers/format.helpers.ts)).
- [target-environment.ts](target-environment.ts): `E2E_TARGET_ENV` selects the target, its mail strategy and capabilities (see Targets). `E2E_WORKERS`, `E2E_RETRIES` and `E2E_TIMEOUT_MS` override the Playwright defaults.
- [fixtures/mail-inbox.fixtures.ts](fixtures/mail-inbox.fixtures.ts): `mailInbox` reads emails on the target (`create()` returns a unique recipient address, `waitForEmail(address, subject)` the plain-text body); `targetEnv` exposes the target. Never import a `MailInbox` implementation from `fixtures/mail-inbox/` in a spec or feature fixture. A test that needs a capability skips with a reason: `test.skip(({ targetEnv }) => !targetEnv.capabilities.lifecycleEmails, "…")`.
- `tests/<feature>/`: a single-flow feature has `<feature>.fixtures.ts` and `<feature>.spec.ts`. A feature with several site natures or project types has one `fixtures.ts` and a folder per type holding `<mode>-<type>.spec.ts`, e.g. [tests/site-creation/](tests/site-creation/) with `friche/create-custom-friche.spec.ts`.
- [monkey/](monkey/README.md): not a test suite (see Monkey agent).

## Tests that hit external services

- Tag `@external` every test whose outcome depends on a live third-party service: the BAN address search (`data.geopf.fr`, behind `SiteCreationPage.fillAddress`) or geo.api.gouv.fr (commune names on the local-authority steps). Tag the `test.describe` when all its tests depend on it: `test.describe("…", { tag: "@external" }, () => …)`.
- Only `@external` tests get retries: they run in the `chromium-external` project with 2 retries (`E2E_RETRIES` overrides it), the others in `chromium` with none locally. A test that fails only on retry is a flake to report, not a pass to ignore.
- Never mock these services. Wait for their response instead of a longer timeout: start `page.waitForResponse(…)` before the action that fires the request and await it after, as `SiteCreationPage.waitForMunicipalityLookup` does.

## Seed preconditions through the API, not the flow under test

- Only the flow under test goes through the UI. Create the site or project it starts from in a feature fixture, with `authenticatedApiClient` and the `create*ViaApi` helpers: [tests/project-update/urban/fixtures.ts](tests/project-update/urban/fixtures.ts).
- Never use the API client to perform or check the flow under test.

## Gotchas

- The app imports the DSFR JS asynchronously: it can still be loading after the page's `load` event, so after `page.goto()` resolves. A button that opens a DSFR modal from code (`modal.open()`) throws "window.dsfr is not a function" if clicked before DSFR has loaded, and the modal never opens: first wait for `#<modal id>[data-fr-js-modal]`, the attribute DSFR sets once it has bound the modal (`AccessBenefrichesPage.clickContinueWithEmail`).
- DSFR labels overlay native radio and checkbox inputs, so `.check()` fails with "intercepts pointer events": use `.check({ force: true })`.
- `CreateCustomSiteDto` is a discriminated union on `nature`: narrow it with `Extract<CreateCustomSiteDto, { nature: "AGRICULTURAL_OPERATION" }>`, not `Omit<>` on the whole union.
- `MonthYearInput` formats as you type, so `fill()` doesn't work: `pressSequentially("092027")` for "09/2027".
- Many wizard steps (expenses, revenue) are pre-filled with computed defaults, so their button reads "Valider" instead of "Passer": match `/Valider|Passer/` when both can happen.
- Don't guess French labels: read the exact `label` prop in the component's `.tsx`.
- Match fr-FR numbers exactly: the app's `formatMoney` and `formatSurfaceArea` ([formatNumber.ts](../web/src/shared/core/format-number/formatNumber.ts)) use a narrow no-break space as thousands separator. Build the expected string with `asEuroAmount`, `asSquareMeters` and the other helpers of `format.helpers.ts` instead of a loose regex like `/5\s?000/`.
- Site creation and update specs assert the accessibility tree of `<main>` against committed baselines (`expectWizardAriaSnapshot` in [SiteCreationPage.ts](pages/SiteCreationPage.ts) and [SiteUpdatePage.ts](pages/SiteUpdatePage.ts), files in `*.spec.ts-snapshots/*.aria.yml`). A deliberate UI change on those steps fails them: rerun with Playwright's `--update-snapshots` and review the `.aria.yml` diff.
