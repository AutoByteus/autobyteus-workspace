# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/web-generated-graphql-offline/requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `tickets/in-progress/web-generated-graphql-offline/investigation-notes.md` (E1–E5)
- Upstream Solution Revision Record: `tickets/in-progress/web-generated-graphql-offline/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/web-generated-graphql-offline/design-spec.md` (SR-002, commit `894617ab3f`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`, `follow-ups.md`, `evidence/SD-01-cause-and-feasibility.log`
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `tickets/in-progress/web-generated-graphql-offline/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Architecture Design Complete. Task autobyteus-112 (Task 98 Round 17, urgent), Small/Low, reviewed under the standing user rule DEC-004.
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis:
  - base `origin/personal` `a4048795bb`;
  - worktree `/home/autobyteus/workspace/.codex/worktrees/web-generated-graphql-offline`, HEAD `894617ab3f` (ticket documents only);
  - S = `autobyteus-server-ts`; corepack 0.36.0.

## Routing Classification Review

- Task size: `Small`
- Architectural risk: `Low`
- Classification rationale reviewed: one test file and the child process's environment only, with no src, script, pin or lock change.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by DEC-004. This is not a routing inconsistency.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood:
  - REQ-001: pass the caller's corepack cache folder, computed by corepack's own rule, and its network switch to the child, keeping `HOME` and `TMPDIR` scratch.
  - REQ-002: no skip; a missing pnpm fails with the cause named.
  - REQ-003: no src, script, pin or lock change, and no changed assertion.

### The test and corepack's lookup

- `web-generated-graphql-current.test.ts:30–34` spawns `codegen-local.mjs --check` with an env of `{ PATH, HOME: scratch, TMPDIR: scratch }` only. Both halves of the case (`:41–48`) assert the generated file matches and that a changed schema fails "out of date".
- I read the installed corepack (0.36.0, `corepack.cjs:13017–13022`): `getCorepackHomeFolder()` is `COREPACK_HOME ?? join(XDG_CACHE_HOME ?? LOCALAPPDATA ?? join(homedir(), win32 ? "AppData/Local" : ".cache"), "node/corepack")`.
- With `HOME` set to scratch and the other variables dropped, that resolves to an empty scratch cache, so corepack downloads the pinned pnpm 10.28.1 even where the machine has it (E2). The test is a defect, not an environment limit, and the classification is correct.
- The trial's `corepackEnv()` (SD-01) reproduces that rule exactly. It computes it in the test process, whose `homedir()` is the caller's real home, not the scratch one, and passes the result as `COREPACK_HOME`. It forwards `COREPACK_ENABLE_NETWORK` only when the caller set it.

### The cause reaches beyond root and the container

- E3: as uid 65534 with its own cache, the base also fails offline.
- Round 13's API-13e showed that a standalone pnpm passes with the same scratch `HOME`, so corepack's lookup is the only thing lost.

### Scope

- In scope: the one test file.
- Out of scope: `codegen-local.mjs`, src, pins (FU-001), lock files, workflows and rule files.
- Every prospective blocking `Design Impact` finding is traceable: `Yes` (none raised).
- Remaining material ambiguity: none.

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 (offline, pnpm cached) | Changed | Pass | Pass (E2, E3; SD-01 offline as root 3/3 and as 65534 with `HOME` and `XDG_CACHE_HOME`) | Pass | Confirmed | None |
| UC-002 (online) | Preserved | Pass | Pass | Pass | Confirmed | None |
| UC-003 (stale file / changed schema) | Preserved | Pass. The guard now also holds offline. | Pass (SD-01 stale-file mutation fails "out of date"; the changed half runs in every pass) | Pass | Confirmed | None |
| UC-004 (offline, pnpm missing) | Preserved (fails loudly) | Pass | Pass (SD-01: corepack's download error, or "Network access disabled by the environment", in the assertion output) | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-01-cause-and-feasibility.log` | Pass | Pass (E2–E4) | Pass. It covers the base offline failure, the trial diff, online and offline runs, the empty cache, network off and the stale mutation. | Pass | Pass | None |
| `follow-ups.md` | Pass | Pass (E1) | Pass. FU-001 (the 10.28.1 vs 10.28.2 pin) is recorded, not urgent; the Solution Designer sends it when the ticket leaves the team. | Pass | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec | None |
| Root cause explicit | Pass | The test's isolation (a scratch `HOME`) also hid corepack's cache. That is a test defect, as the Task asked to decide. | None |
| Decision explicit | Pass | DEC-002, DEC-003 | None |
| Decision supported | Pass | E2–E4; I verified corepack's rule in its source | None |

## Data Contract Verdict

`N/A`. The change is test-only.

## Persisted-Data Transition Verdict

`N/A`.

## Spine Inventory Verdict

| Spine ID | Readable | Narrative | Facade vs Owner | Naming | One Owner Per Node | Off-Spine Off Main | Secondary Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Test → schema SDL → child `codegen-local.mjs --check` (`HOME`/`TMPDIR` scratch, plus the caller's corepack cache and network switch) → `pnpm exec graphql-codegen` → byte compare | Pass | Pass | N/A | Pass (`corepackEnv`) | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The child process environment, which the test owns | Pass | Pass | Pass | Pass | The test passes exactly the two settings corepack needs to find what the machine has. It does not pass the whole environment or the real `HOME`, so the isolation from user config chosen by autobyteus-345 stays. |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Find the caller's corepack cache | Pass. Corepack does not export the rule, and forwarding only `XDG_CACHE_HOME`/`LOCALAPPDATA` would miss the default `~/.cache` case, so it must be computed. | Pass | Pass (three lines) | Pass | |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| Corepack's cache-folder rule | corepack (`corepack.cjs:13017–13022`), with a copy in the test | Accepted duplication of the documented rule (Key Tradeoffs) | Pass. If corepack's rule drifts, the child looks elsewhere and downloads, so offline it goes red and never gives a false pass. | None |

**DEC-002 holds.** Passing only `COREPACK_HOME` and the caller's `COREPACK_ENABLE_NETWORK` is the smallest change that restores the one lookup the isolation broke:
- passing the whole environment or the real `HOME` would undo autobyteus-345's isolation;
- priming a cache inside the test would need the network or a copy of the caller's cache;
- the script, the pin and the lock are out of scope.

**DEC-003 holds.**
- A skip would weaken the stale-file guard in exactly the places it now can run, and no CI runs this test (E5), so the suite is the guard.
- Where pnpm is truly missing offline, the failure names the cause in the assertion message (`:42` prints stdout and stderr).
- The `COREPACK_ENABLE_NETWORK` pass-through also lets a caller make "no network" explicit.

## Dependency Graph Verdict

`N/A`. The change is test-only, and the test adds no src import. AC-004's 0 new pairs follows.

Rule 12 is not triggered: no script, tsconfig, gate or build path changes, and the test's own spawn is not a release path. `Pass`.

## Interface Boundary Verdict

`N/A`.

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation | Reuse/Create | Supports Spines | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `S/tests/architecture/others` | Pass | Pass | Pass | Pass | |

## Reusable Owned Structures Verdict

`N/A`.

## Shared Structure Tightness Verdict

`N/A`.

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `web-generated-graphql-current.test.ts` | Pass | Pass | N/A | Pass | |

## Subsystem / Folder / File Placement Verdict

`N/A`.

## Removal / Decommission Completeness Verdict

`N/A`.

## Legacy / Backward-Compatibility Verdict

`N/A`.

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Test change → offline runs (`unshare --net`) as root ×3 and as 65534 (cache under `HOME` and under `XDG_CACHE_HOME`), the validation runner and online → stale and empty-cache mutations → diff, typecheck, suite and cycle check | Pass | Pass (none) | Pass (scratch removed in `afterAll`) | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `corepackEnv()` (the SD-01 trial diff) | Yes | Pass | Pass (whole environment, real `HOME`, skip, priming) | Pass | |

## Design Walk Verdict

`Pass`. My walk:
- **Offline, cached (container, or a laptop offline):** the child's corepack finds `<caller cache>/node/corepack/v1/pnpm/10.28.1` and does not download. `codegen:check` compares bytes, the current schema passes and the changed one fails "out of date".
- **Online, cached:** the same, with no download (before, it downloaded into scratch every run).
- **Online, not cached:** corepack downloads into the caller's cache, as any corepack `pnpm` use there would.
- **Offline, not cached:** corepack's download error appears in the assertion message. With `COREPACK_ENABLE_NETWORK=0` it says "Network access disabled by the environment".
- **Stale generated file:** it fails "out of date", now also offline.
- **A standalone pnpm first on `PATH`:** the corepack variables are inert, and the case passes as before.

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
| 2 | Data Contract And Persisted Data | N/A (test-only) | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 (no graph effect) | — |
| 7 | Interface Boundaries | N/A | — |
| 8 | Shared Structures | N/A | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | N/A | — |
| 11 | Design Walk | 10 | — |

Overall: **10.0 / 10** (7 applicable categories).

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer`, then an independent code review before merge (DEC-004). An informational note goes to `/solution_designer`.

## Residual Risks

- **The test can now write to the caller's real corepack cache.** Online, where the pinned pnpm is missing, the child downloads it there and no longer into scratch. That is the same effect as a developer running `pnpm -C autobyteus-web codegen:check`, and it is not user data. Worth one clause in the comment.
- **Other corepack and network settings are still not forwarded.** `COREPACK_NPM_REGISTRY`, `COREPACK_INTEGRITY_KEYS` and proxy variables were dropped at the base too. A caller who relies on a registry mirror online would still download from the default registry. This is not a regression, and it is out of scope.
- **FU-001.** The web's pnpm pin (10.28.1) differs from the root's (10.28.2), so offline machines need both cached.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10.0/10; no category below 10
- Notes:
  - It is a test defect, not an environment limit.
  - DEC-002 (pass only corepack's cache folder, computed by its own rule, and its network switch) and DEC-003 (no skip; fail with the cause named) are sound.
