# Handoff Summary: autobyteus-19 (codex-relay-https-19)

## What Changed

A relayed node, such as a Docker node paired with the user's desktop, can now run Codex on the relay node's ChatGPT login through the existing `openai` provider relay, with no HTTPS. Codex runs with a custom provider on the loopback relay and a placeholder `auth.json` in `<app-data-dir>/codex-relay-home` (folder 0700, file 0600). The placeholder holds no credential. The relay node attaches the real login for each call and never writes the login file. `AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKEN_RUNTIMES` accepts `codex_app_server`. The refusals for a missing, expired or switched-off login are shown in the run.

- Classification: `task_size` Medium, `architectural_risk` High, route Reviewed. Reviews passed: ARCH-REV-001, CRR-001..004. API/E2E passed: API-REV-001 and API-REV-002.
- Product code: `ccc09d2282`. Later changes: the test fix IR-002 (`1435d16b90`) after the base merge, and docs.

## Integrated State

- Branch `feature/codex-relay-https-19`.
- Base merges:
  - round 1: `origin/personal` @ `8e1609ec00` (merge `bc23191b1a`);
  - round 2: `origin/personal` @ `218a3f119c` (merge `29de9ea206`).
- Integration method: merge. The checks after each merge are in release-deployment-report.md. After round 2, both typechecks are at baseline. The round-2 base changed no server, web, lockfile or test-setup source.
- Evidence after the round-1 merge:
  - the gated live suite reran in full (r5, 5/5);
  - the server typecheck is at baseline (IMP-09);
  - the architecture tests pass, 73/73 (IMP-10).

## Verification

- Every critical acceptance criterion is directly proven. Final confidence is 95.3%.
- AC-005's live Claude and Gemini answers are `Accepted Unverified Risk (DEC-007)`, closed by FU-002 after the next release.
- No user check is needed.

## Release

- No release, per the Task. The change ships with the next beta or stable release.

## Follow-Ups (`follow-ups.md`; none urgent)

- FU-001: FU-581-07 is superseded.
- FU-002: after the release, run one Claude turn and one Gemini turn on docker-8001, and one Codex turn once Codex is listed there. This closes AC-005's live part.
- FU-003: the settings page and API refuse the two relay settings whose names contain `TOKEN`.

## Residual Risks

- R-1: a newer Codex may change its custom-provider ChatGPT use. Rerun the gated suite `codex-login-token-relay-docker.e2e.test.ts` for a new server image.
- R-2: the relay node's Codex login expires after about ten days without use. The refusal text tells the owner.
- Relayed Codex spends the login owner's ChatGPT quota.
