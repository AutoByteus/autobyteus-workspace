# API/E2E Execution Coverage Report

`T/` is this ticket's folder, `W/` is `autobyteus-web/`, `S/` is `autobyteus-server-ts/`.

**Release (for delivery):** DEC-001 / SR-002, the user's decision of 2026-12-23: after the merge into `personal`, a new
**beta** release with this fix. No stable release.

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 1; `/implementation_engineer`, IR-001, direct route
- Prior round reviewed: none
- Base merged since the prior round: `No`
- Deviations from the investigation's plan: `API-07` added during the run (in the plan before it ran)
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/claude-email-unknown-923/tickets/in-progress/claude-email-unknown-923/evidence/api-e2e/`

## Routing Classification

- Task size: `Small`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `2960ad6cf8` | macOS 25.5.0 arm64, Node 22.23.1 | server and phone page built from it; desktop page on `pnpm dev`; Google Chrome headless, phone at 390 px | own temp node; settings file holds a made-up `ANTHROPIC_API_KEY`; stand-in Claude; `@example.invalid` addresses |
| ENV-2 | `2960ad6cf8` | same | same | installed Claude 2.1.354 behind the node, `auth status` only, empty config folder, network blocked |
| ENV-3 | not repository code | same | installed Claude 2.1.354 alone | empty config folder; no network |

"Check as on the base": the one compiled expression of the Claude check put back to the base's, then restored.

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-001, UC-002; AC-001…003 | server unit, integration, e2e | `IMP-04`, `IMP-05`, `IMP-08` | — | `Pass` | implementation handoff | — | Reused: the only source change after IMP-04 removes unreachable branches; IMP-08 reran what exercises that file |
| API-02 | AC-002, AC-003 | installed Claude | `claude auth status --json`: no key; made-up key; made-up login token; both | ENV-3 | `Pass` | `API-02-real-claude-status.log`, `API-02-measure.mjs.txt` | `made-up ANTHROPIC_API_KEY … authMethod api_key, email no`; `made-up login token … loggedIn true … email no` | The real answers match the stand-ins, the login token's too (not observed before) |
| API-03 | UC-001; AC-001 | built phone page and desktop page on a built node | open Accounts and Agent Runtimes: check as on the base, then fixed, on the same node data | ENV-1 | `Pass` | `API-03-04-journey.log`, `API-03-04-05-journey.mjs.txt` | before: `phone, Claude: … In use: Email unknown`; after: `claude-own[at]example.invalid`; `organization":"North"` | The organization is in the node's list; screens show it only for two accounts with one email (498 REQ-002) |
| API-04 | UC-002; AC-002, AC-001 | the same, sign-in included | never signed in; Sign in on the desktop; then the sign-in ends | ENV-1 | `Pass` | same log | `Not signed in` with `Sign in buttons: 1`; after Sign in the email on both; `RESULT: Pass (10 of 10 checks)` | Sign-in itself is the stand-in's prompt |
| API-05 | UC-002; AC-002 | installed Claude behind the node | key in settings, no sign-in: check as on the base, then fixed | ENV-2 | `Pass` | `API-05-journey-real-claude.log` | before: `In use: Email unknown`; after: `phone, Claude: Claude Agent SDK Not signed in`; `API key in its environment: no` | |
| API-06 | — | repository gates | module cycles, licensing, hygiene, test catalog, diff check, secret gate; server `others` folder | — | `Pass` | `API-06-gates.log`, `API-06-server-others.log` | `no new reciprocal folder pair`; `secret gate: PASS`; `1 failed \| 181 passed`, the failure `NAS-86` | `NAS-86` is red on purpose until autobyteus-782. `git diff --check` reports a blank line at the end of the implementation's evidence logs only; clean outside `tickets/` |
| API-07 | UC-002; AC-002 | installed Claude | `claude auth login` for 12 s with and without a made-up key, sandboxed; never completed | ENV-3 | `Pass` | `API-07-real-claude-login-start.log`, `API-07-login.py.txt` | both lines: `still waiting after 12 s: yes; printed a sign-in link: yes` | The node still starts the sign-in command with the key (unchanged, by design) |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Part |
| --- | --- | --- | --- | --- |
| AC-001 (key and sign-in: email and organization, phone and desktop) | Yes | API-03, API-04, API-01 | `Proven` | |
| AC-002 (key, no sign-in: signed out) | Yes | API-05, API-04, API-02, API-01 | `Proven` | |
| AC-003 (no key, login token: as before) | Yes | API-01, API-02 | `Proven` | |

His own email on his own phone appears after he installs the beta; his account and key were not opened.

## Validation Confidence Scorecard

| Confidence Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 85% | 95% | API-01…05 | his own email not seen | the beta |
| Changed-boundary execution directness | 90% | 95% | API-03, API-05 | — | — |
| Cross-boundary integration realism and mock gap | 80% | 95% | API-02, API-05, API-07 | the installed Claude with a real sign-in: the designer's run (E-05), not mine | the beta |
| Environment, configuration, identity, and fixture fidelity | 80% | 95% | API-03, API-05: key loaded from the settings file, upgrade on the same data | stand-in accounts | — |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 95% | API-02, API-04 | a real login not completed | the user signing in |
| User-surface, browser, and desktop-shell confidence | 75% | 95% | API-03, API-04 | no physical phone or packaged app; no screen code changed | — |
| Durable regression coverage quality and relevance | 95% | 95% | the new unit and e2e cases | screens have no new test (unchanged) | — |

- Overall post-repository confidence: 85%
- Overall final confidence: 95%
- Calculation method: simple average
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: none that blocks

## Broader Validation Decision

- Decision: `Required` (run)
- Execution mode: browser (built phone page, desktop page), installed Claude in isolation
- Gap it addresses: the reported screen had not been run; the fix rests on how the installed Claude answers
- Browser validation needed: yes, the symptom is on a screen

## Desktop Application Validation

- Approach: the desktop page in a browser against a test node; nothing shell-specific changed
- Effect on any already-running desktop application: `None`

## Persisted-Data Transition Checks

- Approved persisted-data decision: `Not Affected`
- Representative existing data used: the node data written with the check as on the base, opened with the fixed one (API-03)
- Approved transition followed without an unnecessary migration: `Yes`
- Version-specific runtime branch or compatibility fallback observed: `No`
- Residual untested persisted-data risk: none

## Compatibility / Legacy Scope Check

- Backward compatibility introduced or described in scope: `No`
- Compatibility-only behavior observed: `No`
- Durable coverage for compatibility-only behavior: `No`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `No` (the implementation's new cases stand)

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Claude accounts and sign-in | stand-in program | the user's account is not touched | the signed-in answer of the installed program rests on E-05 |
| Anthropic key and login token | made-up strings | no real secret | none for the check: it starts no model request |
| Phone | Chrome at phone size | page unchanged | no device behavior |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Test nodes, dev server, headless browsers, temp roots | Yes | stopped and removed by the script | `processes left 0`, `temp root removed: yes` |
| Compiled check put back to the base's | Yes | restored | `compiled check restored: yes` |
| Claude config folders, sandbox, scripts, screenshots in `/tmp/api923.*` | Yes | folder removed after the commit (scripts copied to the evidence folder) | done |
| Build outputs (server, phone page) | Yes, ignored by Git | left in the worktree | — |
| The user's settings, keys, accounts, running app | No | not opened or changed; no keychain dialog appeared | — |

No screenshot is committed (public repository).

## Latest Authoritative Result

- Result: **`Pass`** (`API-REV-001`), confidence 95%
- Criteria not proven, parts only the user can check, or accepted as unverified risk: `None`
- Evidence decisions requested: `None`
- Next recipient from `get_handoff_rules`: `/delivery_engineer`
- Notes: worth a line in the beta's notes (approved change, AC-002): a node with only an Anthropic key and no Claude sign-in now shows Claude "Not signed in" and offers Sign in. Follow-ups `FU-923-01`, `FU-923-02` are the implementation's; none added.
