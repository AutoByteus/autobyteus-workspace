# Round 28 · The server's address helpers move to server-addressing (remote-access <-> server-addressing)

## Document Status

- Status: **Approved** (SR-001, 2026-12-20) by the Solution Designer within the user's standing direction for Task 98 ("you decide, same approach, slowly and steady"; 2026-12-16: "Let's continue") and Task autobyteus-136's saved text. No decision needs the user.
- Task **autobyteus-136** (part of autobyteus-98). Requested by: /project_task_manager. Base origin/personal `160544bea6`.
- Evidence: investigation-notes.md E1–E17.

## Problem And Desired Outcome

- **The problem:** `remote-access` and `server-addressing` depend on each other. remote-access reads one host fact from server-addressing (`runsInContainer`); server-addressing reaches into remote-access for two pure, import-free helpers, the IP address ranges and node base-URL normalization (E1, E2).
- **Desired:** the two helpers live in `server-addressing`, the owner of the node's own addresses and URL candidates (E4); the pair disappears at depths 1, 2 and 3; nothing the node does changes. The touched files carry no export nothing imports and no dead code (E14, E15).

## Stakeholders, Actors And Outcomes

- Phones pairing, peers pairing, memory-sync hubs, the Nodes and remote-access settings: the same addresses, URLs and decisions. Maintainers: one dependency direction (remote-access → server-addressing).

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Structure · Changed | Module-cycle check | Pair at d1, d2, d3 (E6) | Gone at all three; 0 new pairs | Task text |
| UC-002 | Behaviour · Passing through | The node lists its address candidates, classifies its network interfaces, or checks a pairing URL's host | `isIpv4Private` / `isIpv4LinkLocal` / `isIpv4TailscaleRange` / `isIpv6*` / `parseIpv4Address` (E3) | Unchanged | Task text |
| UC-003 | Behaviour · Passing through | A base URL is normalized: pairing (phone and peer), the peer directory, the memory-sync hub, client-facing URLs, the node network report | `normalizeNodeBaseUrl` (E3) | Unchanged; an invalid pairing URL still answers `REMOTE_ACCESS_PAIRING_URL_INVALID` with the normalizer's message (E15) | Task text |

### Rejected Or Unclear Scenarios

- None.

## Scope Guardrail (Mandatory)

### In Scope

- Move, content unchanged (`git mv`): `S/src/remote-access/services/ip-address-ranges.ts` → `S/src/server-addressing/ip-address-ranges.ts`; `S/src/remote-access/services/url-normalization.ts` → `S/src/server-addressing/url-normalization.ts`.
- Move their unit tests (`git mv`): `S/tests/unit/remote-access/{ip-address-ranges,url-normalization}.test.ts` → `S/tests/unit/server-addressing/`; only their import line changes.
- The import path in the 10 importing source files (E3).
- `S/docs/features/remote_access.md:24`: the file's new path.
- Commit 2, whole-file cleanup of the touched source files (E14–E16): the `export` keyword of the 16 declarations nothing outside their file imports, and of `RemoteAccessUrlError` once E15's condition is simplified; delete `resetClientFacingUrlResolverForTests`; simplify `pairing-url-policy.ts:93` to `error instanceof Error`.

### Out Of Scope

- Any behaviour, text or error code; `runs-in-container.ts` (E12); `node-access/domain/ip-network.ts` and the two encodings of the Tailscale range (E17, FU-001); the class name `RemoteAccessUrlError` (E15); the test-only reset functions `resetRemoteAccessPairingServiceForTests` and `resetServerAddressCandidateServiceForTests` (Round 27 FU-002, already sent; DEC-006); the tests' `describe` labels; rule files; `app-data-migrations/frozen/`.

### Non-Goals

- Other pairs (one per round); a shared "network" module.

### Preserved Behavior Boundary

- Commit 1 (moves and paths): both moved files' emitted JavaScript byte-identical; each importer's identical apart from the import specifier(s) (E8). Commit 2: identical to commit 1's output apart from exactly the changes E16 lists.

### Prerequisites

- None.

### Review Authority

- Standing user rule: architecture review, then an independent code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | server-addressing imports nothing from remote-access. Both helpers move with `git mv`, content unchanged, to `server-addressing/`; every importer imports them from there; no file remains at, or re-exports from, the old paths. Their unit tests move to `tests/unit/server-addressing/`. | E1–E5 · DEC-002, DEC-003 |
| REQ-002 | UC-002, UC-003 | No behaviour change: emitted JavaScript as in the Preserved Behavior Boundary; the tests of E9 pass. | E8, E9, E16 |
| REQ-003 | All | Commit 2, after the move, in its own commit: the 16 unused `export` modifiers of E14 and `RemoteAccessUrlError`'s are removed, each declaration stays and is used in its file; `resetClientFacingUrlResolverForTests` is deleted; `pairing-url-policy.ts:93` reads `if (error instanceof Error) {` and no longer imports `RemoteAccessUrlError`. Declaration emit stays clean. | E14–E16 · DEC-005 |
| REQ-004 | All | The pair is gone at d1/d2/d3 (totals 79/221/255) with 0 new pairs; the 3 review entries are dispositioned as replaced edges (E5, E6). Typecheck at its baseline after each commit; the docs line names the new path. | E6, E7, E11 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-004 · UC-001 | `grep -rnE "from ['\"](\.\./)+remote-access/" S/src/server-addressing` is empty; the two old source paths and the two old test paths do not exist; `git log --follow` shows the four renames. `check.mjs --ticket`: `remote-access <-> server-addressing` gone at d1 and `remote-access/services <-> server-addressing` at d2/d3, totals 79/221/255, 0 new pairs; the review block lists exactly the 3 "new edge inside the group" entries of E6 (memory-sync, memory-sync/hub, remote-collaboration/pairing, remote-collaboration/settings → server-addressing) and no other entry. | Grep, git, cycle check |
| AC-002 | REQ-002, REQ-003 · UC-002, UC-003 | Emitted JavaScript (`ts.transpileModule`, `module: ESNext`, comments removed). **Commit 1:** each moved file equals the base byte for byte; each of the 10 importers equals the base with only the import specifier(s) replaced. **Commit 2:** vs commit 1, `network-interface-classifier.ts`, `node-network-service.ts`, `peer-directory.ts` identical; the other six differ only by E16's items. Declaration emit with no error after each commit. | Emitted-JS comparison per commit, diff |
| AC-003 | REQ-002, REQ-004 · UC-002, UC-003 | Typecheck at its baseline (production 0; tests 848 in 275) after each commit. The 17 test files listed in E9 pass (none is gated). | Typecheck, suites |

## UI, Interaction, And Experience Requirements

- None.

## Quality And Non-Functional Requirements

- The moved files keep their doc comments.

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
| DEC-002 | Owner `server-addressing` (E4): it lists the node's own reachable URLs and classifies them with exactly these ranges; `normalizeNodeBaseUrl` is the canonical form of a node base URL, cutting the node's own surface paths (E2). Considered: `utils/` (E13; measured clean, but these are the node's address vocabulary, not generic helpers); `node-access/domain` beside `ip-network.ts` for the ranges (E17; that module holds admission's CIDR sets, while these classify the node's own addresses and URL hosts, and url-normalization has no admission meaning, so the pair would be split across two owners); moving `runs-in-container.ts` instead (E12; it edits `docker/**` and the WSL layer). The files keep their names. | Solution Designer · Decided |
| DEC-003 | The two unit tests move with their code (`tests/unit/server-addressing/` already holds that module's tests); each tests only its helper (E9). | Solution Designer · Decided |
| DEC-004 | No fresh-start proof: no workspace-package import, script, config, `docker/**` or other build input changes (E10). | Solution Designer · Decided |
| DEC-005 | Design principle 17 and DESIGN.md rule 11 over every touched file (Round 27 DI-001 lesson): the 16 exports nothing imports and `RemoteAccessUrlError` become module-private; `resetClientFacingUrlResolverForTests`, called by nothing, is deleted; the redundant `RemoteAccessUrlError \|\| TypeError \|\|` operands go because they equal `instanceof Error` for every value (E15). In a separate commit, so commit 1 keeps its exact proofs and commit 2's emit change is exactly E16. | Solution Designer · Decided |
| DEC-006 | `resetRemoteAccessPairingServiceForTests` and `resetServerAddressCandidateServiceForTests` are production code only tests call (DESIGN.md rule 11). They stay in this ticket for the reason of Round 27 DEC-007: they are instances of one repository-wide test-isolation pattern (37 exported `…ForTests` functions at Round 27's count; this round deletes one that nothing calls, which is dead code, not part of the pattern), to be replaced as a whole under Round 27's FU-002 (sent to the Project Task Manager 2026-12-20); removing two here would mix two isolation styles in the same suites. | Solution Designer · Decided |
| DEC-007 | Standing user rules: architecture review, code review, finalization without asking, no release (the #882 release hold also stands). Tell the Project Task Manager the merge commit. The NAS-80 architecture test (`S/tests/architecture/others/node-access-boundaries.test.ts:90`) fails on the base and is owned elsewhere (Round 27 FU-001); record it as predating if seen. | User · Applies |

## Traceability

- UC-001 → REQ-001, REQ-004 → AC-001, AC-003
- UC-002, UC-003 → REQ-002, REQ-003, REQ-004 → AC-002, AC-003

## Architecture Phase Input

- DEC-002–006, E1–E17.

## Readiness Check

### Content Ready For Approval

- Yes.

### Approved Basis Ready For Design

- Yes. SR-001.
