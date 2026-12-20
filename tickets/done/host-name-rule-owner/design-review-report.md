# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/host-name-rule-owner/requirements-doc.md` (SR-001; revised SR-004, Approved)
- Upstream Investigation Notes: `tickets/in-progress/host-name-rule-owner/investigation-notes.md` (E1–E14)
- Upstream Solution Revision Record: `tickets/in-progress/host-name-rule-owner/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/host-name-rule-owner/design-spec.md` (SR-002, revised SR-004; package commit `9098d5a743`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`, `follow-ups.md` (FU-001, FU-002), `evidence/SD-01-measure.log`, `evidence/IMP-01-exports.log`, `implementation-handoff.md`
- Relevant Solution Revision IDs: SR-001 to SR-004
- Architecture Review Revision Record: `tickets/in-progress/host-name-rule-owner/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: design revision SR-004. It resolves the implementer's Design Impact DI-001: Principle 17 dead code in the five touched importers, which my Round 1 also missed.
- Prior Review Round Reviewed: 1 (ARCH-REV-001, Pass 10/10, now superseded)
- Latest Authoritative Round: 2

### Round 2 summary (latest)

**SR-004's commit 2 is reproduced** on a throwaway worktree (removed): SD-01's diff as commit 1, then the nine `export` drops as commit 2.
- **Declaration emit:** 0 errors. The 7 types stay as local `.d.ts` declarations, for example `type NodeBrowserAccess` beside `export declare const getNodeBrowserAccess: () => NodeBrowserAccess`.
- **Production typecheck:** 0 errors.
- **Test-file typecheck:** the error set is identical to the base (848).
- **Emitted JS, ESNext, compared with commit 1:**
  - `node-browser-access.ts` drops 7 bytes (3981 → 3974), and `remote-access-pairing-service.ts` drops 7 (6473 → 6466). In each, the only change is `export ` removed before the function.
  - The other two files are byte-identical.
- **Tests:** `tests/unit/remote-access`, `agent-tools-mcp-local-access.test.ts` and `agent-tools-mcp-routes.integration.test.ts`: 20 files, 231 tests passed.

**DEC-006 holds.** The nine exports are unused: I checked each one, and the repository has no exports map or barrel. Dropping them in a second commit keeps commit 1's exact proofs.

**DEC-007 (defer the two `…ForTests` reset functions to FU-002): the decision holds, but its recorded reason does not** (AR-001).
- DESIGN.md rule 11 says "'A test depends on it' is never a reason to keep code". Principle 17 counts "code that only its own tests call" as dead, and ticket-scope puts dead code in touched files in this ticket. So "they predate the round; removal needs a test-isolation redesign" is not a reason that holds by itself.
- The reason that does hold is the pattern: `src` has **37** `…ForTests` hooks in 37 files, used by 70 test files.
- Both e2e files reset four singletons together in one `resetRemoteAccessSingletons()` helper. Three of those hooks live in files this change does not touch: `resetRemoteAccessSettingsServiceForTests`, `resetNodeIdentityServiceForTests` and `resetPairedDeviceServiceForTests`.
- Removing two of the 37 here would leave mixed isolation styles inside one helper. The replacement is one test-isolation design, for example `vi.resetModules()` with a dynamic `import()`, as `remote-access-host-gate.test.ts` already does. That belongs in its own task.
- FU-002 should therefore cover the pattern, not only the two functions.

**Dead code in node-access, the module this change adds to, is not recorded** (AR-002). Every one of these is used in its own file and imported nowhere else; each was checked with `git grep -lw` over tracked, non-ticket, non-Markdown files.
- **In `node-access/domain`:** `AccessCodeFields` (`access-code.ts:12`), `NormalizedClientAddress` (`client-address.ts:3`), `NodeAccessRefusalCode` (`node-access-refusal.ts:5`) and `HeldBackRefusalCode` (`:26`). The web has its own `ACCESS_CODE_PREFIX` and `AccessCodeFields` in `autobyteus-web/utils/accessCode.ts` and does not import the server's.
- **Elsewhere in `node-access`:**
  - `LAUNCH_OWNER_CREDENTIAL_ENV_VAR` (`launch-credential-intake.ts`);
  - `NODE_ACCESS_CLI_USAGE` (`node-access-cli-command.ts`);
  - `CreatedAccessCode` (`services/access-code-service.ts`). The web's store names the same type, but does not import the server's.
  - `ACCESS_CODE_REQUEST`, `AccessCodeParts` and `LocalControlSocketPath` (`services/local-control-socket.ts`);
  - `OWNER_CREDENTIAL_PREFIX`, `OwnerCredentialSummary` and `OwnerControllerSummary` (`services/owner-credential-service.ts`).
- Principle 17 says dead code in a touched module is removed, and dead code found elsewhere is recorded as a follow-up with its evidence, never left unrecorded.
- Whether adding a dependency-free file "touches" node-access's sibling files is the Solution Designer's call. Either answer is fine: drop the export keywords in commit 2, as type or const exports only, or record them in `follow-ups.md`.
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

**Round 2:** `Pass`, with AR-001 and AR-002 (both Low).
- **SR-004's commit 2** removes the nine unused `export`s in the five touched importers (DEC-006, verified above). The old path is gone, with no re-export.
- **The kept exports** that tests import (`parseConfiguredOrigins`, `parseConfiguredHosts`, `isLoopbackHostHeader`, `RemoteAccessPairingService`) are exports of live production code. Keeping them is right.
- **The deferral of the two `…ForTests` hooks** holds, but only for the pattern reason (AR-001).
- **The rest of node-access's dead exports** need recording or removal (AR-002).

**Round 1 (superseded), my miss:** I passed this category at 10 after checking only the moved file ("all 3 exports have users"). The five importers the diff touches carried nine unused exports. The implementer found them (DI-001). This is the same miss as in autobyteus-118 and -119, and it is recorded in the revision record.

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

### AR-001 — Low (writing): DEC-007's recorded reason does not hold; FU-002's scope is too narrow

- **Protects:** Principle 17, DESIGN.md rule 11 and ticket-scope's "This ticket" row.
- **The problem:** DEC-007 keeps `resetNodeBrowserAccessForTests` and `resetRemoteAccessPairingServiceForTests` because they "predate this round" and need "a test-isolation redesign across 5 test files". Rule 11 rejects that reason outright, and dead code in touched files belongs to this ticket whatever its age.
- **The reason that does hold:**
  - the hooks are 2 of 37 `…ForTests` hooks in `src` (37 files, used by 70 test files);
  - both e2e files reset four singletons together in one helper, three of them in untouched files;
  - removing two here would split one helper across two isolation styles;
  - the fix is one isolation design, best done in one task.
- **Proportionate response:** the Solution Designer updates its records, with no re-review.
  - Restate DEC-007 with the pattern reason.
  - Widen FU-002 to the pattern: the 37 hooks and their 70 test files, with the e2e helper as the example, and isolation by module reset as a candidate.

### AR-002 — Low (recording): dead exports in node-access, the module receiving the file, are neither removed nor recorded

- **Protects:** Principle 17 (Scope: dead code in touched modules is removed; dead code found elsewhere is recorded with evidence).
- **The problem:** node-access has 13 exports that nothing outside their own file imports. They are listed in the Round 2 summary: 4 in `domain`, 9 in its other files. E14 and `follow-ups.md` do not mention them.
- **Proportionate response:** the Solution Designer chooses, with no re-review.
  - Either drop these `export` keywords in commit 2. Ten are types, so they are erased; the three consts each change the emit by 7 bytes. Then the implementer applies the same per-commit proofs.
  - Or record them as a follow-up with this evidence.

## Findings (Round 1, superseded)

None were raised. The Round 1 review missed the dead exports in the importers (DI-001).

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
| 10 | Removal And Legacy | 9.5 | AR-001, AR-002 (Low) |
| 11 | Design Walk | 10 | — |

Overall: **9.95 / 10** (Round 2; 10 applicable categories). Every category is at least 9.5.

Round 1's score of 10/10 is superseded. Its category 10 should not have been 10, because the importers' dead exports were left in.

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer`, then an independent code review before merge. An informational note goes to `/solution_designer`.

## Residual Risks

- **The `NAS-80` architecture-test failure** on `origin/personal` predates this change. It is a follow-up, as described in the Design Walk.
- **The IPv6 bracket and zone handling** in `client-address.ts` and `request-host-name.ts` now sit side by side. This is a note, not a finding.

## Latest Authoritative Result

- Review Decision: `Pass` (Round 2, ARCH-REV-002)
- Material-Premise Gate: `Pass`
- Score: 9.95/10; category 10 is at 9.5 (AR-001, AR-002, both Low)
- Notes:
  - Commit 2 is reproduced: declaration emit has 0 errors, the emit changes by exactly 7 bytes in each of two files, the test-error set is identical, and 231 tests pass.
  - DEC-006 holds. DEC-007's decision holds for the pattern reason only (AR-001).
  - node-access's dead exports need removal or recording (AR-002).
  - Round 1's results (the move, the owner, the cycle check, Rule 12) still stand.
