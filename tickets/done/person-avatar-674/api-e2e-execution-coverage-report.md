# API/E2E Execution Coverage Report

## Round

- Coverage investigation: `tickets/in-progress/person-avatar-674/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `tickets/in-progress/person-avatar-674/api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `tickets/in-progress/person-avatar-674/api-e2e-test-progress.md`
- Round and trigger: round 1; IR-001 (code `3ed8a6c847`, handoff `de060194e9`), direct from implementation.
- Prior round reviewed: none.
- Deviations from the plan:
  - The probe's first run stopped in its setup: the Org channel's `send` waited for a `TURN_COMPLETED` frame that an
    Org member's turn did not deliver on that socket within 90 s (load 150–200). The Org send now waits for the message in
    the member's projection, which is what the "You" row is drawn from. The rerun passed.
  - The web suite's `languageDetector.spec.ts` timed out in its Monaco `beforeAll` (10 s) at load 450; alone at load 77 it
    passes 38/38 (API-004).
- Evidence folder: `tickets/in-progress/person-avatar-674/evidence/api-e2e/`

## Routing Classification

- Task size: `Medium`
- Architectural risk: `Low`
- Input route: `Direct`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not required` by policy (direct route, Small/Medium and Low)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings |
| --- | --- | --- | --- | --- |
| ENV-1 | `de060194e9` (code `3ed8a6c847`), plus my test edits (committed `fb98445b12`) | macOS arm64, Node 22 | server `prebuild` and `build`, `build:mobile-web` (07:26); built-server E2E | `env -i`, HOME a fresh real path; load 150–270 (other work) |
| ENV-2 | same | macOS arm64, headless Chrome | `person-avatar-probe.mjs`: the worktree's node on its own data root and HOME, scripted AGY CLI, `nuxt dev`, the phone bundle at `/mobile` (`192.168.77.69` mapped to 127.0.0.1) | desktop 1440×900, phone 390×844 |
| ENV-3 | same | macOS arm64, headless Chrome | `mobile-shell-probe.mjs --cases=MSP-124`: probe nodes alpha and beta (paired peers), the phone bundle | phone 390×844 |
| ENV-4 | same | macOS arm64, Node 22 | server unit and integration, web suite, typechecks, `codegen:check`, guards, literal audit | load 268 at the start, 455 at the end |
| ENV-5 | `fb98445b12`, fresh `git clone --no-local` | macOS arm64, Node v22.23.1, pnpm 10.28.2 | `pnpm install --frozen-lockfile`, the release job's macOS ARM64 build | unsigned (`CSC_IDENTITY_AUTO_DISCOVERY=false`), `GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace`; load 117 at the start |

## Cases

| Case ID | Criteria | Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-001 | AC-001, AC-004 | built server: GraphQL, `/rest/upload-file`, `/rest/files`, a native-runtime turn | `vitest run tests/e2e/person-profile/person-avatar-built-server.e2e.test.ts` | ENV-1 | Pass | `API-001-built-server/built-server-e2e.txt` | `PA-E2E-001` (round trip, `person-profile.json`, bytes, restart, clears) and `PA-E2E-002` (no address in model requests, stream frames, run memory or work journal); `Tests 2 passed (2)` | |
| API-002 | AC-001, AC-002, AC-004 | desktop Settings and conversations; phone conversations | `person-avatar-probe.mjs --output-dir <dir>` (with my O-001 and P-002) | ENV-2 | Pass | `API-002-probe/person-avatar-probe.json`, 14 screenshots, `probe-run.log` | `9 passed, 0 failed`. S-001: Profile first in the menu, Upload → the preview 80×80 round, `person-profile.json` keeps the address, the bytes served. D-001…D-003 and **O-001 (Org member)**: 36×36, round, "You", the bound node's address. P-001: 22×22 from `blob:`, `Authorization: Bearer <phone credential>`, no key in the address. **P-002: the phone's Team member and Org member, 22×22, drawn**. B-001: the icon at 36 and 22. R-001: Remove → `{}` and the icon | phone console: 20 × 401 on `/favicon.ico` only (the backend log), the browser's own request; one 404 (B-001's broken address, intended); one `nuxt dev` 504 (Vite re-optimization) |
| API-003 | AC-003, REQ-004, DEC-003 | the phone (the same `AgentEventMonitor` as the desktop, where the peer decision is made) | `mobile-shell-probe.mjs --cases=MSP-124` (new `mobile-person-avatar-cases.mjs`) | ENV-3 | Pass | `API-003-peer/msp124-cases.json`, `MSP-124-own-run-picture.png`, `MSP-124-peer-run-icon.png` | alpha and beta each keep their own address; alpha's own run: 5 "You" rows, picture, drawn, one object URL; the peer run (`…/peer_agent:publisher_…`) after the phone's message reached beta (`messageOnBeta: true`): 2 "You" rows, `fallback`, the icon, no `src`; `pictureRequests` only alpha's; `betaPictureRequested: false` | the peer run's first "You" row is the delegation from alpha's agent; it is stored as a user message (base behaviour; FU-001's sender marker) |
| API-004 | AC-005, preserved | suites and gates | `typecheck` (server, web), `test:unit`, `vitest run tests/integration`, `codegen:check`, both guards, `audit:localization-literals`, `test:nuxt --run` | ENV-4 | Pass (one load timeout, rerun Pass) | `API-004-suites/*` | server unit `9306 passed`; integration `523 passed`; web `823 passed`, `6362 passed`; `languageDetector.spec.ts` `Hook timed out in 10000ms` at load 455, alone `38 passed (38)`; typechecks production 0, tests at baseline; `generated/graphql.ts is current`; guards and audit pass | the 40 skipped = 38 of that file + the usual 2; no file under `utils/highlighting` changed; integration skips 4 Brief Studio files without `test:integration:prepare` |
| API-005 | Build (TESTING.md "Fresh-start build": `autobyteus-web/generated/graphql.ts` changed) | release build of the head | fresh clone of `fb98445b12`; `pnpm install --frozen-lockfile`; the job's macOS ARM64 build command; "Verify bundled Prisma ARM64 engine target"; "Verify packaged terminal runtime ARM64" | ENV-5 | Pass | `API-005-fresh-start/fresh-build-steps.txt`, `build-electron-mac-arm64.log`, `verify-prisma.log`, `verify-terminal.log` | `install 0`, `build 0`, `verify-prisma 0`, `verify-terminal 0`; guards, audit, `production errors: 0` (tests at baseline), both smoke checks; `[terminal-runtime] ok: node-pty spawn probe`; no tracked file changed | not tested: signing, notarization, macOS x64, Windows, Linux, the Docker image |
| API-006 | REQ-006, AC-005 (demo) | docs; demo | read `autobyteus-server-ts/docs/modules/person_profile.md`, `README.md`, `autobyteus-web/docs/settings.md` "Settings: Profile", `agent_management.md`; the demo's `GetPersonProfile` and `unreachable-operations.json` | — | Pass | (this row) | the file `<app-data>/person-profile.json`, the GraphQL fields and the input rule, the upload and serving routes and access, Settings → Profile, per node; the demo answers `GetPersonProfile` with null and lists `SetPersonAvatar` as `settings` | |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By | Result | Notes |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-001, API-002 (S-001, R-001) | Proven | upload, reload, change, remove; the node stores the address, then `{}` |
| AC-002 | Yes | API-002 (D-001…D-003, O-001, P-001, P-002, B-001, R-001) | Proven | agent, Team member, Org member and stored runs on the desktop; agent, stored, Team member and Org member on the phone; broken address and Remove show the icon |
| AC-003 | Yes | API-003 (rendered), the implementation's spec | Proven | |
| AC-004 | Yes | API-001 (PA-E2E-002), API-002 (P-001 network log), the 403 spec | Proven | the peer 403 by the spec with the real gate and routes |
| AC-005 | Yes | API-004, API-006 | Proven | |

## Test-Code Changes

| File | Change |
| --- | --- |
| `autobyteus-web/tests/e2e/person-avatar-probe.mjs` | an Org run (member `planner`) in the data; O-001 (desktop Org member), P-002 (phone Team and Org members); `openOrgMember`, `openPhoneMember`; the Org channel's send (its payload names the root and member; it waits for the message in the member's projection) |
| `autobyteus-web/tests/e2e/mobile-person-avatar-cases.mjs` (new), `mobile-shell-probe.mjs` | MSP-124 and its registration |

## Confidence

- Result: **Pass**. Confidence: **96%**.
- Every criterion is proven on a real node, rendered on the desktop and the phone, with a real peer pair for AC-003 and
  a fresh-start release build.
- What lowers confidence:
  - the peer's 403 on the picture rests on the spec with the real gate (a probe cannot sign as a peer);
  - one web spec needed a rerun under the machine's load.
