# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/host-name-rule-owner/requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `tickets/in-progress/host-name-rule-owner/investigation-notes.md` (E1–E13)
- Upstream Solution Revision Record: `tickets/in-progress/host-name-rule-owner/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/host-name-rule-owner/design-spec.md` (SR-002, commit `4725cffcb0`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`, `follow-ups.md` (none), `evidence/SD-01-measure.log`
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `tickets/in-progress/host-name-rule-owner/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Architecture Design Complete. Task autobyteus-133 (Task 98 Round 27), Small/Low, reviewed under the standing user rule.
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis:
  - base `origin/personal` `279813a777`, still the tip after a fetch on 2026-12-20;
  - worktree `/home/autobyteus/workspace/.codex/worktrees/host-name-rule-owner`, HEAD `4725cffcb0` (ticket documents only);
  - my own reproduction in a throwaway worktree (removed): SD-01's trial diff, committed. Git records the move as a 100% rename;
  - S = `autobyteus-server-ts`.

## Routing Classification Review

- Task size: `Small`
- Architectural risk: `Low`
- Classification rationale reviewed:
  - one file moves with its content unchanged;
  - six one-line import paths change, and one docs line;
  - nothing is stored, and no build input changes.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by the standing rule. This is not a routing inconsistency.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`

### Current code (verified)

**remote-access's only import of api:** `remote-access-pairing-service.ts:2`, which imports `hostNameOfUrl` from `api/security/request-host-name.ts`.

**The file:** `request-host-name.ts`, 50 lines.
- It imports only `node:net`.
- It exports `normalizeHostName`, `hostNameOfUrl` and `parseRequestHostName`.
- Two module-private helpers are used inside it.

**Its users:** every reference to the path, found by `git grep request-host-name` outside tickets:
- three files in `api/security`;
- `agent-tools-mcp-local-access.ts:8`;
- the pairing service;
- `tests/unit/remote-access/request-host.test.ts:3`;
- `docs/features/remote_access.md:14`.

Nothing else refers to it: no tsconfig, script, workflow, Docker file or web config.

**The owner's folder:** `node-access/domain` holds the node's admission rules, including `client-address.ts` and `ip-network.ts`.
- remote-access (5 files), agent-tools (1) and api (9) already import node-access.
- node-access imports none of them, so every new file edge follows an existing direction.

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 (structure) | Changed | Pass | Pass (E1, E5, E6; reproduced) | Pass | Confirmed | None |
| UC-002 (Host gate, browser access, MCP local access) | Passing through | Pass | Pass (E3, E8; reproduced) | Pass | Confirmed | None |
| UC-003 (pairing host match) | Passing through | Pass | Pass (E1, E8; reproduced) | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-01-measure.log` | Pass | Pass (E6–E9) | Pass (the tests are listed by path) | Pass, reproduced | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec | None |
| Root cause explicit | Pass | A dependency-free node rule kept in the HTTP layer (Principle 11, misplaced piece) | None |
| Decision explicit | Pass | DEC-002 to DEC-004 | None |
| Decision supported | Pass | E1–E13, reproduced | None |

## Data Contract Verdict

`N/A`.

## Persisted-Data Transition Verdict

`N/A`.

## Spine Inventory Verdict

| Spine ID | Readable | Narrative | Facade vs Owner | Naming | One Owner Per Node | Off-Spine Off Main | Secondary Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A request → the Host gate → `parseRequestHostName` → allowed-host policy; browser access → `hostNameOfUrl` / `normalizeHostName`; MCP local access → `parseRequestHostName` | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| Pairing → `RemoteAccessPairingService` (`:180`, `:185`) → `hostNameOfUrl` | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

`Pass`. The rule has no knowledge of HTTP or remote access, and its three exports are unchanged.

## Existing Capability / Subsystem Reuse Verdict

`Pass`. Neither node-access nor server-addressing has a host-name normalization. The rule moves as it is, without a copy.

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| How the node compares host names | node-access/domain (`request-host-name.ts`) | One owner | Pass | None |
| Which hosts are allowed | api/security (`remote-access-request-host.ts`, the gate) | Separate | Pass | None |
| Which pairing hosts count | remote-access (the pairing service) | Separate | Pass | None |
| How a client's socket address is normalized | node-access/domain (`client-address.ts`) | Different input, no overlap | Pass (see the note below) | None |

### The two points to weigh

**DEC-002, the owner: node-access/domain holds.**
- The rule decides whether two host names are the same host for admission: the Host gate's DNS-rebinding defence, browser access and MCP local access. Pairing reuses the same comparison.
- Every user already imports node-access, and node-access imports none of them, so the move adds no new module direction.
- server-addressing is rightly rejected:
  - it holds the node's own addresses, not the comparison of a request's host;
  - it already forms a pair with remote-access.

**The overlap check: holds.**
- `client-address.ts` normalizes a socket's IP address into `{ raw, normalized, family }`, with IPv4-mapped and zone handling.
- `request-host-name.ts` normalizes a host name taken from a header or a URL.
- They are different inputs with different results. A change to one of them, for example the families admission accepts or how names compare, does not touch the other.
- **A note, not a finding.** Both strip IPv6 brackets, and `client-address.ts` also strips a zone ID, which is E13's own example of a possible change to the host-name rule. With both now in one folder, a later change of that kind should look at the sibling first. This is co-location, not a second owner of one fact.

## Dependency Graph Verdict

**Reproduced** with the project checker, on the trial commit:
- `check.mjs --ticket`: server d1 83/668/67 → 83/667/66, d2 111 → 110, d3 131 → 130.
- Totals 81/223/257 → 80/222/256. 0 new pairs.
- Gone: `api <-> remote-access` at d1, and `api/security <-> remote-access/services` at d2 and d3. The review reports "no finding".

**Import claims checked:**
- No `from` line in `src/remote-access` refers to `api/`.
- No emitted `.d.ts` under `remote-access` imports from `api/`.

**Kept:** `agent-tools <-> api`. agent-tools still imports api in 2 files. The design says so and leaves it for a later round.

**DESIGN.md Rule 12 — not triggered, confirmed.**
- I checked the changed paths against TESTING.md's "When" list: none of them matches.
- No workspace-package import is added. The moved file imports only `node:net`, and the importers change only a relative path.
- No tsconfig, script, workflow, web config or Docker file names the old path.

## Interface Boundary Verdict

`Pass`. The three exports are unchanged.

## Subsystem / Capability-Area Allocation Verdict

`Pass`.

## Reusable Owned Structures Verdict

`N/A`.

## Shared Structure Tightness Verdict

`N/A`.

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `S/src/node-access/domain/request-host-name.ts` (moved, 100% rename) | Pass | Pass | N/A | Pass | |
| The 5 importers and 1 test (path only) | Pass | Pass | N/A | Pass | |
| `S/docs/features/remote_access.md:14` | Pass | Pass | N/A | Pass | |

## Subsystem / Folder / File Placement Verdict

`Pass`. The test stays at `tests/unit/remote-access/request-host.test.ts` because it also tests `remote-access-request-host.ts` (DEC-003).

## Removal / Decommission Completeness Verdict

`Pass`.
- The old path is gone, with no re-export.
- In the moved file, all 3 exports have users and both private helpers are used.

## Legacy / Backward-Compatibility Verdict

`Pass`.

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| `git mv`, the 6 paths and the docs line → commit → cycle check → grep → typecheck → declarations → ES-module emit → the 13 tests | Pass | Pass (none) | Pass | Pass |

## Example Adequacy Verdict

`Pass`. The exact diff is in SD-01, and each path is listed in the design.

## Design Walk Verdict

`Pass`. My walk, with my own runs:

**Typecheck:**
- Production has 0 errors.
- The test-file error set is identical to the base: 848 errors in 275 files, same messages, compared with positions stripped.
- Declaration emit has 0 errors.

**Emitted JavaScript:** `ts.transpileModule`, `module: ESNext`, comments removed.
- The moved file is byte-identical to the base.
- Each of the 5 importers equals the base with its one import specifier replaced, and nothing else changes.

**E9's 13 test files** (run with the Brief Studio bundle and the server's `dist/` built):
- 13 files passed and 1 was skipped. The skipped file is `codex-agent-tools-empty-list.e2e.test.ts`, gated by `RUN_CODEX_E2E`.
- `brief-studio-agent-tool-mcp.integration.test.ts` passes once built.
- I also ran `tests/architecture/others/tracked-imports.test.ts`, which passes.

**A failure that predates this change (outside the ticket):** `tests/architecture/others/node-access-boundaries.test.ts`, case "names every scenario of the contract's table (NAS-01…) in at least one test".
- It fails because no test names `NAS-80`, the `node_access_model.md:217` row added by autobyteus-848 (`261f365aeb`).
- It fails the same way on the base `279813a777`, which is the current `origin/personal`. This change touches neither the contract nor any test name.
- It is a follow-up for the Solution Designer to record and send, not part of this round. I would treat it as urgent, because it fails on the target branch.

## Material Premise Validation

None.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`.

## Findings

None.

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
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: **10 / 10** (10 applicable categories).

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer`, then an independent code review before merge. An informational note goes to `/solution_designer`.

## Residual Risks

- **The `NAS-80` architecture-test failure** on `origin/personal` predates this change. It is a follow-up, as described in the Design Walk.
- **The IPv6 bracket and zone handling** in `client-address.ts` and `request-host-name.ts` now sit side by side. This is a note, not a finding.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: 10/10
- Notes:
  - DEC-002 and the overlap check hold.
  - Rule 12 is not triggered, which I confirmed against TESTING.md.
  - All measurements are reproduced, and the test set is reproducible from the list.
