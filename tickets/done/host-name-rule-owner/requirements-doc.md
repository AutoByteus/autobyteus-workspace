# Round 27 · The node's host-name rule moves to node-access (api <-> remote-access)

## Document Status

- Status: **Approved** (SR-001, 2026-12-20; revised SR-004, DI-001) by the Solution Designer within the user's standing direction for Task 98 ("you decide, same approach, slowly and steady"; 2026-12-16: "Let's continue") and Task autobyteus-133's saved text. No decision needs the user.
- Task **autobyteus-133** (part of autobyteus-98). Requested by: /project_task_manager. Base origin/personal `279813a777`.
- Evidence: investigation-notes.md E1–E13.

## Problem And Desired Outcome

- **The problem:** `api` and `remote-access` depend on each other. api serves remote access (8 files); remote-access reaches up into api once, for a dependency-free host-name rule kept in `api/security` (E1, E2).
- **Desired:** the rule lives in `node-access/domain` beside its sibling address rule (E4); the pair disappears at depths 1, 2 and 3; nothing the node accepts or refuses changes.

## Stakeholders, Actors And Outcomes

- Browsers, phones and peers reaching the node: the same Host and Origin decisions. Maintainers: one dependency direction (api → remote-access).

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Structure · Changed | Module-cycle check | Pair at d1, d2, d3 (E6) | Gone at all three; 0 new | Task text |
| UC-002 | Behaviour · Passing through | A request reaches the node (Host gate, browser access, the agent-tools MCP local access) | `Host` parsed and compared by `parseRequestHostName` / `hostNameOfUrl` / `normalizeHostName` (E3) | Unchanged | Task text |
| UC-003 | Behaviour · Passing through | Pairing checks whether a host belongs to a pending session or paired device | `hostNameOfUrl` (E1) | Unchanged | Task text |

### Rejected Or Unclear Scenarios

- None.

## Scope Guardrail (Mandatory)

### In Scope

- Move `S/src/api/security/request-host-name.ts` → `S/src/node-access/domain/request-host-name.ts`, content unchanged.
- The import path in its 5 importers and `S/tests/unit/remote-access/request-host.test.ts`.
- `S/docs/features/remote_access.md:14`: the file's new path.
- (SR-004, DI-001) In the five importers, the `export` keyword of the nine declarations nothing imports (E14): `NodeBrowserAccess`, `ConfiguredOrigins`, `ConfiguredHosts`, `ConfiguredClientNetworks`, `parseConfiguredClientNetworks` (`node-browser-access.ts`), `RequestHostPolicy`, `RequestHostPolicyInput` (`remote-access-request-host.ts`), `AgentToolsMcpLocalAccessDecision` (`agent-tools-mcp-local-access.ts`), `buildMobileUrlFromServerBaseUrl` (`remote-access-pairing-service.ts`). The declarations stay.

### Out Of Scope

- Any behaviour or rule text; the rest of `api/security`; the test-only reset functions `resetNodeBrowserAccessForTests` and `resetRemoteAccessPairingServiceForTests` (FU-002, DEC-007); exports that tests import (`parseConfiguredOrigins`, `parseConfiguredHosts`, `isLoopbackHostHeader`, `RemoteAccessPairingService`: live production code whose export tests read); the test file's location; rule files; `app-data-migrations/frozen/`.

### Non-Goals

- Extracting `api/security` as a module (multi-round); other pairs, one per round.

### Preserved Behavior Boundary

- Commit 1 (the move): the moved file's emitted JavaScript byte-identical; the importers' identical apart from the import specifier (E8). Commit 2 (the export drops): identical to commit 1's output apart from the two `export ` keywords of `parseConfiguredClientNetworks` and `buildMobileUrlFromServerBaseUrl` (7 bytes each, E14); the seven types are erased.

### Prerequisites

- None.

### Review Authority

- Standing user rule: architecture review, then an independent code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | remote-access imports nothing from api. `request-host-name.ts` moves with `git mv`, content unchanged, to `node-access/domain/`; every importer imports it from there; no file remains at, or re-exports from, the old path. | E1–E5 · DEC-002 |
| REQ-002 | UC-002, UC-003 | No behaviour change: emitted JavaScript as in the Preserved Behavior Boundary; the existing host tests pass. | E8, E9 |
| REQ-004 | All | (SR-004) The nine unused `export` modifiers in the touched importers are removed (E14), in a commit of their own after the move; each declaration stays, and is used in its file. Declaration emit stays at 0 errors. | E14 · DEC-006 |
| REQ-003 | All | The pair is gone at d1/d2/d3 (totals 80/222/256) with 0 new pairs. Typecheck at its baseline; declaration emit 0 errors; the affected suites pass. The docs line names the new path. | E6, E7, E9, E11 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-003 · UC-001 | `grep -rnE "from ['\"](\.\./)+api/" S/src/remote-access` is empty; `S/src/api/security/request-host-name.ts` does not exist; `git log --follow` shows the rename. `check.mjs --ticket`: `api <-> remote-access` gone at d1 and `api/security <-> remote-access/services` at d2/d3, totals 80/222/256, 0 new pairs, review "no finding". | Grep, git, cycle check |
| AC-002 | REQ-002, REQ-004 · UC-002, UC-003 | Emitted JavaScript (`ts.transpileModule`, `module: ESNext`, comments removed). **Commit 1:** the moved file equals the base byte for byte; each importer equals the base with only the import specifier replaced. **Commit 2:** each file equals commit 1's output, except `node-browser-access.ts` and `remote-access-pairing-service.ts`, which differ only by the removed `export ` before `parseConfiguredClientNetworks` and `buildMobileUrlFromServerBaseUrl`. Declaration emit 0 errors after each commit. The diff is the rename, 6 one-line import changes, the docs line and the nine `export` keywords. | Emitted-JS comparison per commit, diff |
| AC-003 | REQ-003 · UC-002, UC-003 | Typecheck at its baseline (production 0; tests 848 in 275). The 13 test files listed in E9 pass; `codex-agent-tools-empty-list.e2e.test.ts` skips by its own gate unless `RUN_CODEX_E2E=1`; `brief-studio-agent-tool-mcp.integration.test.ts` runs on a built Brief Studio bundle (an unbuilt bundle is an environment cause, recorded as such). | Typecheck, suites |

## UI, Interaction, And Experience Requirements

- None.

## Quality And Non-Functional Requirements

- The file keeps its doc comments.

## Data Continuity And Acceptable Loss

- Nothing stored changes.

## External Contracts And Dependencies

- None.

## Supplemental Artifacts

None behaviour-defining. Evidence: SD-01.

## Assumptions

- None.

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | The user's standing Task 98 rule: the Solution Designer chooses each round; one cut per round. | User · Applies |
| DEC-002 | The rule's owner is `node-access/domain`: it is how the node compares host names for admission, beside `client-address.ts`, how it normalizes client addresses (E4); every user already imports node-access and node-access imports none of them (E5). `server-addressing` was considered (the node's own listen and candidate addresses): it is the node's address list, not its admission comparison, and it forms a pair with remote-access already. The file keeps its name. | Solution Designer · Decided |
| DEC-003 | The test file stays at `tests/unit/remote-access/request-host.test.ts`: it also tests `remote-access-request-host.ts`; only its import path changes. | Solution Designer · Decided |
| DEC-004 | No fresh-start proof: no workspace-package import, script, config or other build input changes (E10). | Solution Designer · Decided |
| DEC-006 | (SR-004, DI-001) Design principle 17 applies to every touched file, as in Rounds 22–24: the nine `export`s nothing imports in the five importers go (E14). E12 had checked only the moved file. A separate commit keeps commit 1's exact proofs and makes commit 2's emit change exactly the two runtime `export` keywords. | Solution Designer · Decided |
| DEC-007 | (SR-004, DI-001; reason restated SR-005, ARCH-REV-002 AR-001) `resetNodeBrowserAccessForTests` (`node-browser-access.ts:135`) and `resetRemoteAccessPairingServiceForTests` (`remote-access-pairing-service.ts:213`) are production code only tests call, which DESIGN.md rule 11 does not allow; "it predates" or "it needs a test change" is no reason to keep them (rule 11). They stay in this ticket because they are two instances of one repository-wide test-isolation pattern: `src` has 37 exported `…ForTests` functions in 37 files, and 70 test files call a `…ForTests` hook (47 of them one of those 37 functions; the rest `…ForTests` methods such as `appConfigProvider.resetForTests`). The e2e files reset singletons together: `tests/e2e/remote-access/phone-access-running-routes.e2e.test.ts:522–529` `resetRemoteAccessSingletons()` calls six hooks, five of them in files this ticket does not touch (remote-access settings service and store, node identity, paired-device service and store). Removing two here would split one helper across two isolation styles. The pattern is FU-002, to be replaced as a whole. | Solution Designer · Decided |
| DEC-005 | Standing user rules: architecture review, code review, finalization without asking, no release (the #882 release hold also stands). Tell the Project Task Manager the merge commit. | User · Applies |

## Traceability

- UC-001 → REQ-001, REQ-003 → AC-001, AC-003
- UC-002, UC-003 → REQ-002, REQ-003, REQ-004 → AC-002, AC-003

## Architecture Phase Input

- DEC-002–004, E1–E13.

## Readiness Check

### Content Ready For Approval

- Yes.

### Approved Basis Ready For Design

- Yes. SR-001.
