# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/address-helpers-owner/requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `tickets/in-progress/address-helpers-owner/investigation-notes.md` (E1–E17)
- Upstream Solution Revision Record: `tickets/in-progress/address-helpers-owner/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/address-helpers-owner/design-spec.md` (SR-002, commit `f0d4e89317`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`, `follow-ups.md` (FU-001), `evidence/SD-01-measure.log`
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `tickets/in-progress/address-helpers-owner/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Architecture Design Complete. Task autobyteus-136 (Task 98 Round 28), Small/Low, reviewed under the standing user rule.
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis:
  - base `origin/personal` `160544bea6`;
  - worktree `/home/autobyteus/workspace/.codex/worktrees/address-helpers-owner`, HEAD `f0d4e89317` (ticket documents only);
  - my own reproduction in a throwaway worktree (removed). I rebuilt both commits from the design's steps 1–7, because SD-01 holds stats and results but not the diff. Commit 1 matched SD-01's stat: 14 code files plus the docs line, with the two helpers as 100% renames. Commit 2 matched exactly: 9 files, +19/−23;
  - S = `autobyteus-server-ts`.

## Routing Classification Review

- Task size: `Small`
- Architectural risk: `Low`
- Classification rationale reviewed:
  - **commit 1:** two import-free files and their tests move, 10 importers take the new path, and one docs line changes;
  - **commit 2:** export keywords, one dead function and one equivalent condition.
  - Nothing is stored, and no build input changes.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by the standing rule. This is not a routing inconsistency.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`

### Current code (verified)

**The pair:**
- server-addressing's only import of remote-access is the candidate service (`:3–11`), which imports the two helpers.
- remote-access's only import of server-addressing is `runsInContainer` (`node-network-service.ts:9`).

**The helpers** import nothing.
- `url-normalization.ts` makes a node base URL canonical and cuts the node's own surface paths: `mobile`, `rest`, `graphql`, `ws`.
- `ip-address-ranges.ts` classifies IPv4 and IPv6 address ranges.

**Their users:** every path matches E3. The old paths survive only in historical packaging logs under `test-results/`. `docker/wsl/check-archive.sh:40` names `runs-in-container.js`, not these files (E12).

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 (structure) | Changed | Pass | Pass (E1, E5, E6; reproduced) | Pass | Confirmed | None |
| UC-002 (range checks: candidates, interface classifier, pairing URL policy) | Passing through | Pass | Pass (E3, E8; reproduced) | Pass | Confirmed | None |
| UC-003 (base-URL normalization in pairing, peers, memory-sync hub, resolver, network report) | Passing through | Pass | Pass (E3, E15, E16; reproduced) | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-01-measure.log` | Pass | Pass (E5–E9, E13, E16) | Holds stats and results; the exact diffs are given as steps in the design | Pass, reproduced | Pass | None |
| `follow-ups.md` | Pass | Pass (E17) | Module-level dead code is not recorded (AR-001) | Pass | Pass | AR-001 |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec | None |
| Root cause explicit | Pass | The node's address vocabulary was kept in a feature module (Principle 11, misplaced piece) | None |
| Decision explicit | Pass | DEC-002 to DEC-006 | None |
| Decision supported | Pass | E1–E17, reproduced | None |

## Data Contract Verdict

`N/A`.

## Persisted-Data Transition Verdict

`N/A`.

## Spine Inventory Verdict

| Spine ID | Readable | Narrative | Facade vs Owner | Naming | One Owner Per Node | Off-Spine Off Main | Secondary Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Candidate listing, interface classification and pairing URL policy → range checks (server-addressing) | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| Phone pairing, peer pairing and directory, memory-sync hub config, URL resolver and network report → `normalizeNodeBaseUrl` (server-addressing); `pairing-url-policy.ts:91–93` catches any `Error` | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

`Pass`.
- The helpers know nothing of pairing or remote-access state.
- `RemoteAccessUrlError` becomes module-private. Its only outside reader was the redundant `instanceof` operand.

## Existing Capability / Subsystem Reuse Verdict

`Pass`. No other `normalizeNodeBaseUrl` exists. The one neighbouring range encoding is recorded (FU-001).

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| A node base URL's canonical form | server-addressing (`url-normalization.ts`) | One owner | Pass | None |
| Private, link-local and Tailscale address ranges | server-addressing (`ip-address-ranges.ts`) | One owner, except the Tailscale IPv4 range, which `node-access/domain/ip-network.ts` also encodes | Pass: the overlap exists on the base, this change neither creates nor widens it, and it is recorded (FU-001) | None added |
| Admission's CIDR sets | node-access/domain | Separate | Pass | None |

### The points to weigh

**DEC-002, the owner: server-addressing holds.**
- server-addressing lists and classifies the node's reachable URLs with exactly these range checks, and `normalizeNodeBaseUrl` carries the node's own surface paths. Both helpers are the node's address vocabulary.
- The alternatives are rightly rejected:
  - `utils/` would lose that meaning;
  - `node-access/domain` would split the pair across two owners, and admission is a different concern;
  - moving `runs-in-container.ts` would edit `docker/**`, a release input (E12).

**The overlap check: holds, and FU-001 is the right record.** Unifying the Tailscale encodings changes code that admission and classification share, so it belongs in its own change.

**The class name, a note and not a finding:**
- `RemoteAccessUrlError` keeps its name inside server-addressing, where it is now module-private.
- The design says renaming "would change a runtime string". That is true only for its `name` property (`this.name = "RemoteAccessUrlError"`), which callers can see on caught errors. Renaming the class identifier alone would leave that string alone.
- Keeping both is the conservative choice, and it is acceptable.

## Dependency Graph Verdict

**Reproduced** with the project checker, on my rebuilt commits:
- Totals 80/222/256 → 79/221/255. 0 new pairs.
- Gone: `remote-access <-> server-addressing` at d1, and `remote-access/services <-> server-addressing` at d2 and d3.

**The review block's 3 entries are verified.** Each is a "new edge inside the group" (memory-sync at d1; memory-sync/hub and remote-collaboration/pairing and /settings at d2 and d3).
- At the base, `memory-sync`, `memory-sync/hub`, `remote-collaboration/pairing` and `remote-collaboration/settings` each had exactly 1 file importing remote-access, and 0 importing server-addressing.
- At commit 2 the counts are 0 and 1. Each new edge replaces the old one; the disposition (E5) holds.
- server-addressing now imports only `node:os`, `node:fs`, `config/app-config-provider`, `node-access/domain/client-address` and its own files.

**DESIGN.md Rule 12 — not triggered, confirmed.**
- The changed paths are under `src`, `tests` and `docs`, and none is on TESTING.md's list.
- No workspace-package import is added, and no build input names the moved files.

## Interface Boundary Verdict

`Pass`.
- The moved files' exports are unchanged in commit 1.
- Commit 2 makes 17 declarations module-private, and declaration emit stays clean.

## Subsystem / Capability-Area Allocation Verdict

`Pass`.

## Reusable Owned Structures Verdict

`N/A`.

## Shared Structure Tightness Verdict

`N/A`.

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `S/src/server-addressing/ip-address-ranges.ts`, `url-normalization.ts` (100% renames) | Pass | Pass | Commit 2 (`RemoteAccessUrlError` made private) | Pass | |
| The 10 importers | Pass | Pass | Commit 2 per E14 | Pass | |
| The 2 moved tests (`tests/unit/server-addressing/`) | Pass | Pass | N/A | Pass | |
| `S/docs/features/remote_access.md:24` | Pass | Pass | N/A | Pass | |

## Subsystem / Folder / File Placement Verdict

`Pass`.

## Removal / Decommission Completeness Verdict

`Pass`, with AR-001.

**My mechanical check, by script, after commit 2:**
- **Scope:** every file in `git diff --name-only` (`src`), plus every file of the modules they belong to or move into: `server-addressing`, `remote-access/services`, `memory-sync/hub`, `remote-collaboration/pairing` and `remote-collaboration/settings`. That is 37 files.
- **The touched files:** clean after commit 2.
  - The remaining exports with no `src` reader are read by tests and are live production code (for example `ServerAddressCandidateService`, `parseWslNetworking`, `PENDING_PAIR_REQUESTS_MAX`).
  - The rest are `…ForTests` hooks under Round 27's FU-002 pattern (DEC-006 holds).
  - No import or private name is unused.
- **`resetClientFacingUrlResolverForTests`:** no caller in `src` or tests, so deleting it is right.
- **The equivalent condition (E15):** `RemoteAccessUrlError` and `TypeError` both extend `Error`, and neither defines `Symbol.hasInstance`, so the condition equals `error instanceof Error`.
- **The touched modules:** not clean, and not recorded (AR-001).
  - `memory-sync/hub/imported-memory-explorer-adapter.ts` is a whole dead file. It is 9 lines with 2 exported functions, `createImportedAgentMemoryExplorerService` and `createImportedTeamMemoryExplorerService`. Nothing in the repository imports it (it appears only in historical packaging logs); it was added in `32fe02c025`.
  - `memory-sync/hub/memory-hub-connection-info-service.ts` exports `MemoryHubConnectionInfo` and `MemoryHubConnectionInfoService`, which are used only in their file. Readers go through `getMemoryHubConnectionInfoService`.

## Legacy / Backward-Compatibility Verdict

`Pass`. No re-export is left at the old paths.

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Commit 1 (moves and paths) → commit 2 (cleanup), with proofs after each | Pass | Pass (none) | Pass | Pass |

## Example Adequacy Verdict

`Pass`. Steps 1–7 were exact enough for me to rebuild both commits and match SD-01's stats.

## Design Walk Verdict

`Pass`. My walk, with my own runs:

**Typecheck and declarations:**
- Production has 0 errors at both commits.
- Declaration emit has 0 errors at both commits.
- The test-file error set is identical at the base, commit 1 and commit 2: 848 each, same messages, compared with positions stripped.

**Emitted JavaScript:** `ts.transpileModule`, `module: ESNext`, comments removed.
- **Commit 1, compared with the base:** both moved files are byte-identical, and every changed line in the 10 importers is an import specifier.
- **Commit 2, compared with commit 1:** exactly E16.
  - `export ` is removed from 3 memory-sync consts, `ipv4NetworkCovers`, `isTrustedPrivateHttpHost`, 2 peer-pairing consts and the `RemoteAccessUrlError` class.
  - The reset function is removed.
  - `pairing-url-policy.ts`'s import and condition change.
  - The other files are identical.

**Tests:** E9's 17 files plus `tests/unit/server-addressing/listen-address.test.ts`, which my folder run included: 18 files, 178 tests passed, none skipped.

## Material Premise Validation

None.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`.

## Findings

### AR-001 — Low (recording): dead code in the touched modules is neither removed nor recorded

- **Protects:** Principle 17 (Scope: dead code in touched modules is removed; dead code found elsewhere is recorded with evidence, never left unrecorded). This is the same point as Round 27's AR-002, which Round 27 recorded as FU-003.
- **The problem:** E14 checks every touched file, but not the modules they belong to. `memory-sync/hub`, the folder of the touched `memory-hub-config.ts`, holds:
  - `imported-memory-explorer-adapter.ts`, a whole file nothing imports;
  - two exports used only in their file, in `memory-hub-connection-info-service.ts`.
- The other touched modules (`server-addressing`, `remote-access/services`, `remote-collaboration/pairing` and `/settings`) have only test-read exports of live code and FU-002 hooks.
- **Proportionate response:** the Solution Designer chooses, with no re-review.
  - **Either delete the dead file and drop the two `export` keywords in commit 2.** No other file's emit changes, and the per-commit proofs stay as they are. This is the preferred choice, since the module is touched and the file is plainly dead.
  - **Or record them as a follow-up with this evidence.**

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | N/A | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 9.5 | AR-001 (Low) |
| 11 | Design Walk | 10 | — |

Overall: **9.95 / 10** (10 applicable categories). Every category is at least 9.5.

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer`, then an independent code review before merge. An informational note goes to `/solution_designer`.

## Residual Risks

- **FU-001:** the Tailscale IPv4 range is encoded twice. This predates the change and is recorded.
- **`RemoteAccessUrlError`** keeps a remote-access name inside server-addressing. This is a note, not a finding.
- **The NAS-80 architecture-test failure** predates this change (Round 27 FU-001).

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: 9.95/10; category 10 is at 9.5 (AR-001, Low)
- Notes:
  - DEC-002, the overlap check (FU-001), DEC-005 and DEC-006 hold.
  - Both commits are rebuilt from the steps and reproduced: cycle check, review disposition, typecheck, declaration emit, emit per commit and 178 tests.
  - The touched modules' dead code needs removal or recording (AR-001).
