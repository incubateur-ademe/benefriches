---
name: commit-message
description: Commit message convention. Use when writing a commit message or committing.
---

Conventional commits: `type(scope): subject`.

- Type: `feat`, `fix`, `refactor`, `test`, `docs`, `chore` or `ci`.
- Scope: the workspace touched (`web`, `api`, `shared`, `admin`, `e2e-tests`, `agents`, `rules`). Omit it when a change spans several.
- Subject: imperative, lower-case.
- Keep commits small: one coherent step each.

Examples: `fix(web): rename project features route to /caracteristiques`, `chore(agents): remove the reflect skill, superseded by retro`.
