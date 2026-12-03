# Handoff — application-sdk-npm-publishing (autobyteus-45): Architecture Design Complete

- Result: `Architecture Design Complete`; `task_size=Large`, `architectural_risk=High` → independent architecture review (`/architecture_reviewer`, handoff rules 2026-12-02).
- Package: Project Task `autobyteus-45` (Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`); requested by `/project_task_manager` at Ryan's direction (via the autobyteus-36 Solution Designer).
- Current solution revision: `SR-005` (revised for ARCH-REV-001 AR-001..AR-005 and ARCH-REV-002 AR-006; see solution-revision-record.md SR-004, SR-005).
- Workspace: worktree `/home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing`, branch `codex/application-sdk-npm-publishing`, base `origin/personal` at `5dd41fbd33`; finalization target `origin/personal`.
- Ticket folder: `/home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing/tickets/in-progress/application-sdk-npm-publishing/`

## Original request (summary)

Let an application be built outside the AutoByteus repository: publish `@autobyteus/application-sdk-contracts`, `-frontend-sdk`, `-backend-sdk` and `-devkit` to npm, give the devkit a standalone host that needs no server source, record versioning and publishing in `RELEASE.md`, and show the outside-project path in the docs and the starter. Owner actions (npm org, publish credential) are Ryan's; the credential is never printed, committed or sent to anyone. Do not break in-repo apps or contract versions. Done when merged, published after Ryan's owner actions, verified from a clean empty folder, cleaned up, and the autobyteus-36 designer told.

## Approval basis

- REQ-001..REQ-012, REQ-003/REQ-007 refinements, DEC-001..DEC-006, DEC-008: Solution Designer within the direction, Ryan informed (2026-12-02).
- REQ-013 / DEC-007 (third exception to DESIGN.md rule 9: the devkit's engine entry stays stable across versions; a deliberate break only through a new major devkit version with a raised minimum AutoByteus): **Ryan**, 2026-12-02 (quote in requirements-doc.md, Document Status).
- DESIGN.md rule 9 exception text already written in the worktree (Solution Designer owns DESIGN.md).

## Key decisions

- DEC-001: the devkit runs the AutoByteus engine of the developer's installation in a separate process (a runner shipped in the devkit calls the server's existing exports `validateStandaloneApplicationPackage` / `startStandaloneApplicationHost`); no server in the devkit.
- DEC-002: `pack` needs no installation; `validate` (standalone), `dev`, `start` do; `--target package` engine-free.
- DEC-003/DEC-004: one shared semver version, first `0.1.0`; GitHub Actions workflow on `application-sdk-v*` tags with a dry run, provenance, token only in the `npm-publish` environment secret.
- DEC-008: refuse installations older than the devkit's recorded minimum AutoByteus version (earliest `v*` release whose SDK `src` equals the release commit's).

## Evidence

Probes on the released v1.5.14 Linux arm64 desktop (extracted AppImage), all from outside any checkout: engine validate (`VALID`), engine host (`READY`, `GET 200`, `CLOSED`), version from `app.asar` (`1.5.14`), old-engine refusal text, IPC in Node mode, child exit on parent `kill -9`. Details: investigation-notes.md.

## Open risks and expected next steps

- RSK-001: the `@autobyteus` npm scope is unclaimed; Ryan asked to create the org (owner action).
- RSK-002: autobyteus-39 Round B's `config` command imports the server in-process; whichever lands second routes it through the engine process (design spec, Risks).
- DEC-006: macOS/Windows default discovery verified by unit tests only; explicit `--autobyteus` always works.
- The first publish needs an AutoByteus release that carries the current application contracts (next beta after merge), then Ryan's owner actions.
- Follow-ups: FU-001 (FW-012 in-repo bin), FU-002 (managed Linux discovery), in `follow-ups.md`.
- Next: architecture review of the design; on Pass, implementation.

## Route record

- 2026-12-02: `get_handoff_rules` → Large/High rule → `/architecture_reviewer`.
- 2026-12-02: ARCH-REV-001 Fail (Design Impact, AR-001..AR-005) received; design revised (SR-004); `get_handoff_rules` → Large/High rule → `/architecture_reviewer` (round 2).
- 2026-12-02: ARCH-REV-002 Fail (AR-006) received; design revised (SR-005); `get_handoff_rules` → Large/High rule → `/architecture_reviewer` (round 3).
- 2026-12-02: ARCH-REV-003 Pass (SR-005; AR-001..AR-006 resolved; report design-review-report.md). The reviewer handed off to `/implementation_engineer`; no Solution Designer handoff needed.
- 2026-12-02: Code review CRR-001 Fail (feb098e3c2); CR-003 `Design Impact` accepted. SR-006: terminal close (SIGHUP) added to the stop rule in runner and devkit, terminal write errors never end a stop (pty probe), AC-005 verification aligned with REQ-006, DESIGN.md anti-pattern case. Large/High unchanged → `/architecture_reviewer` for the SR-006 delta; implementation engineer told the design answer (it asked directly) so CR-001..CR-004 land in one round after the review.
- 2026-12-02: ARCH-REV-004 Pass (SR-006 delta, CR-003 terminal close; no findings; report design-review-report.md). The reviewer handed off to `/implementation_engineer`; no Solution Designer handoff needed.

## Result 2026-12-02 — `Blocked` (`User/External Prerequisite`), after delivery DR-001

- Delivery DR-001 (release-deployment-report.md, handoff-summary.md, docs-sync-report.md, delivery-revision-record.md) ended `Blocked`. Nothing failed. The repository is finalized: `--no-ff` merge 1dac456a3c and record 83229dc3d2 on `origin/personal`; both GitHub verify runs succeeded with publish skipped. AC-001..AC-010 are Proven by evidence; AC-011 (install from npm in an empty folder) is open.
- Verified by the Solution Designer, read-only, 2026-12-02:
  - 83229dc3d2 is on `origin/personal`.
  - No `v*` tag contains 8bc8a19c1f; the newest tag is v1.5.15-beta.7.
  - The GitHub environments list shows only `desktop-release-signing`.
  - The npm registry answers `Scope not found` for `autobyteus`.
- Waiting for (Ryan; the Task makes these his owner actions, asked in the Solution Designer's conversation):
  1. A release decision: cut the next AutoByteus beta, so the devkit's minimum AutoByteus version names a release that carries the SDK sources (DEC-008; RELEASE.md "Release Decision").
  2. Create the npm organization `autobyteus`.
  3. Create the GitHub environment `npm-publish` with the deployment tag rule `application-sdk-v*`, and store the npm token in it as the secret `NPM_TOKEN`, himself. The token never reaches an agent.
  4. Ryan's go for the first publication (REQ-012).
- Then: the Solution Designer messages `/delivery_engineer` to run DR-002 (RELEASE.md "Application SDK packages (npm)": `application-sdk:version 0.1.0`, compatibility row, tag `application-sdk-v0.1.0`, `verify-packed --registry`, AC-011 from an empty folder, then archive and cleanup). After `Delivery Completed`: verify the receipt, return `Terminal`, and tell the autobyteus-36 designer through `/project_task_manager`.
- Kept on purpose: the worktree, the branch `codex/application-sdk-npm-publishing` and the ticket in `tickets/in-progress/`, for DR-002.
- Follow-ups FU-001..FU-005 (none urgent) sent to `/project_task_manager` with this result.
- Accepted risks: DEC-006 (macOS/Windows default discovery, unit tests only). Residual: API-23, a live Codex run when the terminal closes, was not run (no OpenAI key in the test vault). The terminal-close stop is proven with the real server folder (DEL evidence).
- 2026-12-03: New evidence while guiding Ryan's owner setup. The npm site banner and the GitHub changelog 2026-07-08 ("npm install-time security and GAT bypass2fa deprecation") say granular tokens that bypass 2FA lost account and package management actions in August 2026, and lose direct publishing around January 2027: they can then only stage a publish that a human approves. The publish job's token path (RELEASE.md "Credential", DEC-004) therefore works for the first publish only. The switch to npm trusted publishing (OIDC), which RELEASE.md calls optional ("may switch"), becomes required before January 2027. npm docs: trusted publishing needs npm CLI >= 11.5.1 and `id-token: write`, gives provenance by default, and is configured on an existing package. Plan: Ryan's token gets a short expiry. After the first publish, a solution revision (Design Impact on DEC-004 and the workflow) moves `publish` to OIDC and removes `NPM_TOKEN`. Not yet routed.
- 2026-12-03: Ryan's owner setup verified by the Solution Designer, read-only. The npm registry answers `{}` for `-/org/autobyteus/package` (before: "Scope not found"): the org exists, with no packages yet. Ryan created it with a new account, ryan@autobyteus.com, because his first account is locked for 72 h after using a recovery code; that account becomes a second owner later. GitHub environment `npm-publish` exists with the tag policy `application-sdk-v*` (type tag) and the secret `NPM_TOKEN` (created 2026-12-03T06:01:43Z; its value was not read). Still open: Ryan's decision to cut the AutoByteus beta (the minimum, DEC-008) and his go for 0.1.0.
- 2026-12-03: AutoByteus `v1.5.15-beta.8` was released from another machine (tag created 2026-12-03T06:56:47Z; Desktop, Docker and Android release runs succeeded; iOS was still running). It contains the last SDK `src` change 8bc8a19c1f and this ticket's merge 1dac456a3c, and it is the earliest `v*` tag containing 8bc8a19c1f, so the DEC-008 minimum is `1.5.15-beta.8`. Ryan's go for the first publication (REQ-012): "everything is setup on github now try" (2026-12-03), after the owner setup was verified.

## Result 2026-12-03 — `Release Requested` (DR-002, the npm publication)

- Request (Ryan, 2026-12-03): "everything is setup on github now try". The blockers of DR-001 are resolved: the beta exists (`v1.5.15-beta.8`), the npm org `autobyteus` exists, and the environment `npm-publish` has the tag rule `application-sdk-v*` and the secret `NPM_TOKEN`.
- What to do: RELEASE.md "Application SDK packages (npm)", version `0.1.0`:
  1. `pnpm application-sdk:version 0.1.0` on a finalize branch; it should print the minimum `1.5.15-beta.8`.
  2. Fill in the compatibility row: manifest 5, frontend SDK 6, backend definition 7, backend bundle 1, minimum AutoByteus 1.5.15-beta.8.
  3. Merge into `origin/personal`, then tag `application-sdk-v0.1.0` and watch `verify` and `publish`.
  4. `pnpm application-sdk:verify-packed --registry`, then AC-011 from an empty folder with no checkout: install from npm, then `autobyteus-app validate`, `pack` and `dev` on a small application, using the released beta.8 as the installation.
  5. Archive the ticket and clean up the worktree and branches.
- Credential: the token was made by Ryan's new npm account (ryan@autobyteus.com), with a 30-day expiry. It is never printed, read or sent.
- After 0.1.0: npm ends direct publishing with 2FA-bypass tokens around January 2027 (handoff note 2026-12-02). The switch to trusted publishing is a separate Solution Designer revision; it is not part of DR-002.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing`, branch `codex/application-sdk-npm-publishing`, base `origin/personal`.
