# API/E2E Execution Coverage Report · autobyteus-161 (Round 37) `dead-exports-sweep-6`

## Round

- Coverage investigation (the plan; it lists the upstream documents): [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md)
- API/E2E revision record and current revision ID: [api-e2e-revision-record.md](api-e2e-revision-record.md), `API-REV-001`
- Test progress log (when used): [api-e2e-test-progress.md](api-e2e-test-progress.md)
- Round and trigger: 1; code review passed, CRR-002
- Prior round reviewed: none
- Base merged since the prior round: `No` (`origin/personal` still `952947ea34`)
- Deviations from the investigation's plan, and why:
  - API-09 was added while API-03 ran (a refused re-install removed the installed application), and REPO-02 after the other cases (a stand-in MCP server can run the edited suite). Both went into the plan first.
  - API-07 also calls the media service's store method directly: production reaches it from a reply's media links, which the stand-in model does not produce.
  - API-02 was cut by an application restart at its last entry; see its row.
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/home/autobyteus/workspace/.codex/worktrees/dead-exports-sweep-6/tickets/in-progress/dead-exports-sweep-6/evidence`

## Routing Classification

- Task size (`Small`/`Medium`/`Large`): `Small`
- Architectural risk (`Low`/`High`): `Low`
- Input route (`Reviewed`/`Direct Low-Risk`): `Direct Low-Risk`
- Successful-output route (`Code Review`/`Delivery`): `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `8a527cc0d4` | Linux aarch64 (Docker), uid 0 | Node v22.23.5; vitest; server built with `pnpm -C autobyteus-server-ts build` | `env -i`, empty scratch `HOME`; one heavy job at a time |
| ENV-2 | `8a527cc0d4`, base control `952947ea34` | same | built server, `dist` of head; for the base, the 34 changed files compiled from `952947ea34` into a copy of that `dist`, bind-mounted over it in a private mount namespace | each server on its own throwaway data root; `env -i`; no credentials; `AUTOBYTEUS_TEMPORARY_COMPUTER=1` where a server lives past an update pass, so it installs no agent runtime |

## Cases

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`/`Next Round`) | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| REU-01 | UC-001 · AC-001 | flags, unused names, scans | Reused: IMP-04, IMP-05, IMP-07, IMP-20, IMP-26, IMP-29 | — | Pass | — | — | The source is unchanged since `4ab3ead70d`, where IMP-26 counted the flags: **1579**, not the 1582 written in AC-001 before the review fix removed three more exports (IMP-27). |
| REU-02 | all · AC-003, REQ-004 | typecheck, cycles, gates | Reused: IMP-02, IMP-08, IMP-10, IMP-18, IMP-23, IMP-25 | — | Pass | — | — | The one later source commit is covered by IMP-25 and changes no import (IMP-27). |
| REU-03 | UC-002–UC-005 · AC-002 | emitted JavaScript | Reused: IMP-06, IMP-27 | — | Pass | — | — | Same source. These hold the line-by-line judgement of what differs. |
| REU-04 | UC-002–UC-005 · AC-003, REQ-002 | server suites, harnesses, `others` | Reused: IMP-09, IMP-11 to IMP-17, IMP-19, IMP-21, IMP-22, IMP-24, IMP-28 | — | Pass | — | — | Files changed since each run are only what IMP-19 and IMP-28 rerun. IMP-11's one failure, `extension-agent-kit-application-runs`, fails the same way on the base (SD-04, FU-006): pre-existing, out of scope. |
| API-01 | UC-002–UC-005 · AC-002 | built `dist`, head and base | build head; compile the base control; `cmp` every `.js` | ENV-2 | Pass | `API-01-built-js-diff.txt` | "JavaScript files compared: 2275. Differ: 31. Only in head: 0." | Also proves the base control holds the removed names. |
| REPO-01 | UC-002 · AC-003 | built standalone host | the five standalone-host suites the implementer had not run, scripted gates on | ENV-1 | Pass | `REPO-01-standalone-host-suites.txt` | run 1 "Tests  12 passed (12)", run 2 "Tests  2 passed (2)": 5 files, 14 tests | The fifth file did not load in run 1: I had not set `ANTIGRAVITY_CLI_COMMAND`. |
| REPO-02 | UC-005 · AC-003 | `mcp-config-service.integration.test.ts` | its SQLite-gated cases with the repository's stdio MCP fixture standing in | ENV-1 | Pass | `REPO-02-mcp-config-suite-with-fixture.txt` | "Tests  3 passed \| 1 skipped (4)" | The protocol over stdio is real; the server is not SQLite. The Google case still skips. |
| API-02 | UC-002–UC-005 · AC-004, REQ-003 | the suites under SD-05's faults | `SD-05-mutants.py new` on the committed head, one fault at a time | ENV-1 | Pass | `API-02-faults-on-head.log` | "head catches 46 faults, base 42. Caught on base and not on head: none." and "Caught on head and not on base: U23 T01 T02 T03." | An application restart stopped the run during K03 (81 of 82 done) and left that fault in `skill-service.ts`. I checked the diff was exactly K03, restored it and reran K03. |
| API-03 | UC-002 · AC-002 | built server, GraphQL, signed listing stand-in, data folder | install from the list, failed update, busy refusals, update, remove, reinstall; file install, replace, refusals; folder import, reload, remove; restart; moved folders | ENV-2 | Pass | `API-03-application-packages.txt` | "Lines: head 180, base 180" and "Head and base are identical after the first line." | My first two runs were replaced: a wrong side marker, then a details query that compared nothing and a step that removed the wrong package. Found FU-010 and FU-011, both the same on base. |
| API-04 | UC-003 · AC-002 | built server, real scheduler, clock and random; GitHub stand-in | package and skill source from GitHub; node closed two days; first pass; notifications; automatic updates with one broken download; checks off 150 s, then on | ENV-2 | Pass | `API-04-update-pass.txt` | "Lines: head 53, base 53"; the only difference is the log's request counter (`req-11` against `req-p`) | First pass came between 60 and 135 s after start. Before it no source was checked: 2 requests, as many as a start makes for the extension catalog (P6 lists those two). |
| API-05 | UC-004 · AC-002 | built server, native run, stand-in model, MCP server, stored run folder | tools changed while idle and during a turn, MCP server removed and restored, terminate, change, continue | ENV-2 | Pass | `API-05-tool-list-notices.txt` | "Compared: 137 lines each; differences after normalising: 0"; "new notices: 1" at S2 S4 S7 S9 S10 S11 S12 S14 and "new notices: 0" at S3 S5 S6 S8 S13 S15 | The first two runs tested no definition change (I had picked always-present tools) and were replaced. Only trace-id milliseconds are normalised. |
| API-06 | UC-005 · AC-002 | built server, GitHub stand-in | edit an agent, a team, a team-local agent and an org in an installed package, then update | ENV-2 | Pass | `API-06-package-update-with-edits.txt` | "Lines: head 19, base 19", identical; `personal-settings.json` holds all four edits | — |
| API-07 | UC-005 · AC-002 | built server, GraphQL and REST; the built media storage service | skills and a skill source; MCP server preview, configure, discover, import, delete; media upload, list, get, delete and refusals; then 96 direct store calls | ENV-2 | Pass | `API-07-skills-mcp-media.txt` | "Lines: head 54, base 54", identical; "96 calls and the resulting files" identical | A first run compared nothing for four MCP steps (my query builder wrote empty selections) and was replaced. |
| API-09 | UC-002 | built server, registry file, application data | install a folder, save a setting and a secret, install it again, look, restart, install once more | ENV-2 | Pass (same as base); **pre-existing fault found** | `API-09-folder-installed-twice.txt` | "3 \| applications" `[]` after "Application package already exists." | Not caused by this ticket: identical on the base. Recorded as FU-010, out of scope. |
| API-08 | all | repository gates after my commits | secret scan, artifact hygiene, licensing, test catalog | ENV-1 | Pass | `API-08-gates.txt` | "secret gate: PASS (no secrets found)"; four times "exit 0" | Run on `f5ef2dddd2`, the commit that holds this run's evidence. |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical (`Yes`/`No`) | Proven By Case IDs | Result (`Proven`/`Not Proven`/`Only The User Can Check`/`Accepted Unverified Risk (DEC-*)`) | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-001 | No | REU-01 | Proven (flag count 1579, see REU-01) | — |
| AC-002 | Yes | REU-03, API-01; behaviour head against base: API-03 to API-07 | Proven | — |
| AC-003 | Yes | REU-02, REU-04, REPO-01, REPO-02 | Proven | — |
| AC-004 | Yes | API-02 | Proven | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score (`0-100%`/`N/A`) | Final Score (`0-100%`/`N/A`) | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 95 | 100 | all four criteria: REU-01 to REU-04, API-01, API-02, REPO-01, REPO-02; then API-03 to API-07 | none material; AC-001's written count is stale and explained | — |
| Changed-boundary execution directness | 90 | 95 | API-03 to API-07 drive every changed use case on the built server | the agent-runtime kind of the update pass rests on suites (IMP-11); the media store method was called directly | a live runtime update and a real model reply with media |
| Cross-boundary integration realism and mock gap | 90 | 95 | real server, GraphQL, REST, MCP over stdio, real timers | model, GitHub and the listing publisher are stand-ins; no changed line is specific to a provider | real providers |
| Environment, configuration, identity, and fixture fidelity | 90 | 95 | built server on throwaway data, both builds in the same conditions | one platform (Linux aarch64, root); no platform branch changed | other platforms |
| Failure, edge-case, lifecycle, and recovery evidence | 90 | 95 | failed updates, rollback, busy and broken inputs, moved folders, restart, checks off, stop and continue | none specific to the change | — |
| User-surface, browser, and desktop-shell confidence | N/A | N/A | no web file, desktop code, GraphQL document or schema change; what a user sees is the server's answers, compared head against base | — | — |
| Durable regression coverage quality and relevance | 90 | 90 | API-02: nothing the base's tests catch gets past; four faults more are caught | 28 of the injected faults survive on both sides: behaviour no test checked before (FU-004) | tests for those, in their own Task |

- Overall post-repository confidence: 90.8%
- Overall final confidence: 95.0%
- Calculation method: mean of the six applicable categories
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: untested behaviours older than this ticket (FU-004); Linux only

## Broader Validation Decision (Mandatory)

- Decision: `Required`
- Execution mode: `Live API` and `Lifecycle` (built server; native run with a stand-in model)
- Confidence gap or residual risk it addresses, and the expected gain: the suites do not show that the composed server answers, writes and times as before; comparing it with the base on the same journeys does (90.8% to 95.0%)
- Browser validation needed, and why or why not: no; no web file, GraphQL document or schema changes
- If `Not Required`: the cases that already exercise the real changed boundary: —
- If `Blocked`: the exact unavailable dependency or access, and what you tried: —

## Persisted-Data Transition Checks

- Approved persisted-data decision: `Not Affected` (nothing stored changes)
- Representative existing data used: the registry file, application data, seen tool names, personal settings and media folders, each written by both builds and compared
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the direct-use, discard/rebuild, or migration outcome: API-03, API-05, API-06, API-07
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: none known

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: —
- Upstream recipient notified: —

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, moved, or removed this round: `No`
- Added, updated or moved paths attached for proportional test-code review: `Not Applicable`
- Diff or repository evidence supplied for removed paths: —

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Model | stand-in answering LM Studio's API (API-05); scripted AGY CLI (REPO-01) | no provider call allowed | no changed line reads a model's answer differently |
| GitHub | preload in the server process answering its three hosts (API-04, API-06) | no real call or token | GitHub's own limits and errors not exercised |
| Application listing publisher | local server with its own signing key (API-03) | the real list cannot be changed for a test | — |
| MCP server | the repository's stdio fixture (API-05, API-07, REPO-02) | external servers need credentials or hosts | — |
| Media URL source | local HTTP server (API-07) | no network | — |

## Temporary Methods And Cleanup

| Item | Owned By This Run (`Yes`/`No`) | Cleanup Action | Result |
| --- | --- | --- | --- |
| Base control and probe data folders, `autobyteus-server-ts/tests/.tmp/api161*` | Yes | deleted | gone |
| Scratch `/var/tmp/api161`, `/tmp/api161-tests.txt` | Yes | reusable probes copied to my memory folder (`scripts/`: tool list notices, update pass and its GitHub stand-in, application packages, skills/MCP/media), then deleted | gone |
| Probe servers and fixture processes | Yes | ended by their probes | none left (`ps`) |
| `autobyteus-server-ts/dist` (build output, ignored by git) | Yes | left as a normal build | — |
| Five untracked `dist/` folders in the worktree | build output | left, never committed | untracked |
| `tests/.tmp/app-listing-*`, `/tmp/r37*` (older than this run) | No | not touched | — |

The user's node, data and running agents were not touched.

## Not Tested

Windows and macOS; real models and real GitHub; Docker and the Computer Engine; the released-build upgrade suites; web specs and browser probes of the picked groups; an agent-runtime update on a live node. `agent-runtime-graphql.e2e.test.ts` needs a real runtime: its edit is the new `forgetProcessInstance(SkillService)` call, which other suites run (IMP-11), and three default values written inline, which typecheck covers.

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk (IDs, with `DEC-*`): `None`
- Evidence decisions requested (criterion, date sent, `DEC-*` once decided): `None`
- Preliminary classification and recommended owner (on `Fail`): —
- Next recipient from `get_handoff_rules`: `/delivery_engineer`
- Notes: two faults older than this ticket are recorded as follow-ups, FU-010 (installing an installed folder again removes the application) and FU-011 (unclear text on Reload of a moved folder). Neither is urgent.
