# Design Review Report: autobyteus-853 (Voice Input on every node, with a transcription provider the owner chooses)

The latest canonical report is authoritative; `architecture-review-revision-record.md` holds the round history.

## Review Round Meta

- Upstream Requirements Doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/voice-input-transcription-853/tickets/in-progress/voice-input-transcription-853/requirements-doc.md` (SR-006; UC-001 to UC-015, REQ-001 to REQ-020, AC-001 to AC-019)
- Upstream Investigation Notes: `…/voice-input-transcription-853/investigation-notes.md`
- Upstream Solution Revision Record: `…/voice-input-transcription-853/solution-revision-record.md` (SR-001 to SR-006)
- Reviewed Design Spec: `…/voice-input-transcription-853/design-spec.md` at head `2c4fbd6f4b`. Since ARCH-REV-003:
  - `98cdac2cca`: AR-004's fix;
  - `181f3e1c17`: SR-006, the founder's direction, with the rename `this-computer` → `built-in` and `thisComputer` → `builtIn`;
  - `4da751be02`: UI revision 3 integrated;
  - `2c4fbd6f4b`: links.
- Supplemental Task Artifacts Reviewed:
  - `data-contract.md`: C-1 to C-7; C-2b is new; the SR-005 and SR-006 changes;
  - `follow-ups.md`: FU-001 to FU-003;
  - the final UI, revision 3, Approved: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/voice-input-providers-853/ui-ux-spec.md` (399 lines), with 43 images in `…/visual-references/`. Design commit `e5445b76`; `personal` head `e96a787f`.
- Relevant Solution Revision IDs: SR-005, SR-006
- Architecture Review Revision Record: `…/voice-input-transcription-853/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-004`
- Current Review Round: 4
- Trigger: the Solution Designer's single complete request after the UI was finalized, as the founder asked. An earlier partial request at `181f3e1c17` was paused on the founder's instruction and got no verdict.
- Prior Review Round Reviewed: 3 (ARCH-REV-003, Fail on AR-004)
- Latest Authoritative Round: 4
- Current-State Evidence Basis:
  - carried from earlier rounds, because the code base is unchanged: Voice Input 1.0.0 `index.mjs`; the node's `extension-manager.ts` and `server-part-host.ts`; the runtime `v0.3.2` (`voice_input_worker.py`, `voice-input-worker.sh`); the web stores and components named in ARCH-REV-001;
  - checked again this round: every line the design cites at `2c4fbd6f4b`.

## Routing Classification Review

- Large / High. The rationale holds (carried).
- The user's approval of the design is Pending (design-spec.md:10). That is the intended order: the founder reviews the reviewed design before implementation, and the Solution Designer asked for the result. Not a routing inconsistency.

## Use Cases And Behavior Basis

- Overall Basis Status: Confirmed.
  - SR-006 is the founder's own direction (requirements-doc.md, "Structure"): one setting, "Transcription provider", with the options Built-in and Other server. Choosing an option shows only its settings.
  - The contract renames the kind and the View field. No behavior, owner or token rule changes.
  - No `this-computer` or `thisComputer` is left in `design-spec.md` or `data-contract.md`. `endpoint` is unchanged.
  - Google (FU-003) will be a later provider kind, which C-1's `kind` union already allows.
- Every prospective blocking finding traces to an approved ID: Yes. None are open.

| UC ID | Design Alignment | Evidence | Spines Coherent | Review Status |
| --- | --- | --- | --- | --- |
| UC-001 Other server | Pass | Pass | Pass. A second save voids the earlier check (MP-003). | Confirmed |
| UC-003 Built-in | Pass | Pass | Pass. Two tokens (AR-003). `prepare` runs under the guard's OS lock and stdin lifeline, and nothing is killed by a recorded id (AR-004). | Confirmed |
| UC-004 sharing | Pass | Pass | Pass. UXJ-005: choosing Other server while Built-in is shared drops `sharing`, as C-1 shapes it (sharing lives inside the `built-in` record). | Confirmed |
| UC-005 status | Pass | Pass | Pass (`none-chosen` reworded; `enter-server`, `server-stopped`) | Confirmed |
| UC-006 Update | Pass | Pass | Pass. Stop settles every child before the new install (MP-004). | Confirmed |
| others | Pass | Pass | Pass | Confirmed (carried) |

## Supplemental Artifact Coherence Verdict

| Artifact | Clear | Linked | Complete | Consistent | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| data-contract.md | Pass | Pass | Pass (C-2b added) | Pass. C-5's same-choice step (:257) matches the in-flight rule (design-spec.md:400-417). The C-4 messages match UI revision 3's table (ui-ux-spec.md:198-210). | Pass | none |
| ui-ux-spec.md revision 3 | Pass | Pass | Pass | Pass, details below | Pass (Approved, `e96a787f`) | none |
| follow-ups.md | Pass | Pass | Pass (FU-003) | Pass | Pass | none |

UI revision 3 against the contract:
- **"Choosing saves nothing"** (:31): `setProvider` is sent only by the provider's button (TR-002, TR-008), so REQ-018 holds.
- **"Downloaded: … {version}, {model} model"** (UIS-002) reads `View.builtIn.prepared {runtimeVersion, modelId}`.
- **"Built-in (not available)"** (UIS-009) reads `builtIn.available`. The reason it gives ("macOS, Linux x86-64 or Windows x64") matches C-1's build list (data-contract.md:61: darwin-arm64, darwin-x64, linux-x64, win32-x64).
- **`none-chosen`, `enter-server`, `ready-here` and `server-stopped`** are worded the same as C-4.
- **`ready-here` is shown as sent.** The load message stays `{ locale }`, so SR-005's `nodeName` is dropped: no trace is left in the design's Change Scope or file mapping, or in the contract beyond the SR-006 note.

## Task Design Health Assessment Verdict

Pass (carried).

## Data Contract Verdict

| Record / Message | Field Meaning | Lifecycle | Flows Walked | Real Data | Layers Follow | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| C-1 (`kind: built-in \| endpoint`), C-1b, C-2, C-3 | Pass | Pass | Pass | Pass | Pass | Pass |
| C-2b `prepare --lock-file` (data-contract.md:139-144) | Pass | Pass. A guard that finds the lock held writes `waiting-for-lock` and waits. Exit 0 means prepared; any other exit leaves the reason as the last stderr line. 0.3.2's `prepare` stays unchanged for an un-updated 1.0.0. | Pass | Pass (an add-only argument) | Pass | Pass |
| C-4 / C-5 `status`, View `builtIn` | Pass | Pass | Pass | Pass | Pass | Pass |
| C-5 `setProvider` steps | Pass | Pass (:257) | Pass | Pass | Pass | Pass |
| C-6 catalog entry | Pass (the description names both providers) | Pass | Pass | Pass | Pass | Pass |

## Persisted-Data Transition Verdict

Pass. C-7 step 4 writes `{kind:"built-in", sharing:null}`, which is the rename only. An interrupted preparation is safe to repeat (DS-010), and the guard's lock makes two `prepare` runs take turns. Consistent with round 1's check of `readInstallation` (index.mjs:51-58).

## Spine Inventory Verdict

Pass (DS-001 to DS-010; DS-008 and DS-010 as of SR-005).

## Boundary Encapsulation Verdict

Pass.
- Server files and Server process each take an `AbortSignal` and report only through return values (design-spec.md:426).
- The runtime's guard is reached only through the launcher's `prepare` command (C-2b).

## Existing Capability / Subsystem Reuse Verdict

Pass. The guard reuses the system Python that the launcher already finds and the lifeline pattern of `serve-http` (F-6). The page bridge is unchanged.

## Ownership Overlap Verdict

| Item | Owners | Holds Against Code | Problem |
| --- | --- | --- | --- |
| in-flight work and its cancel | Provider (the work token and the controller); Server files and Server process cancel only what they started | Pass | |
| a listening server's life | Provider, through the server handle `{port, ended}` (design-spec.md:410-417; DS-008 :317-319) | Pass | |
| whether an earlier `prepare` still runs | the runtime's `prepare_guard.py`, through an OS file lock the OS releases when the process ends (design-spec.md:427-441; C-2b) | Pass. Voice Input's cancel ends only the guard child it spawned and still holds. | |

## Dependency Graph Verdict

Pass.
- The runtime import graph is unchanged and acyclic (carried). `prepare_guard.py` uses only the standard library and is reached by a process launch, not an import. The launchers start it, and it starts the bootstrap step and the model step as processes.
- No web edge is added: SR-006 removed `extensionPageBridge.ts` and `ExtensionPageFrame.vue` from the scope.

## Interface Boundary Verdict

Pass. Each of these has one subject and an explicit identity:
- `prepare(ctx, {signal})`;
- `start(installation, sharing, {signal})`, which returns the handle `{port, ended}`;
- `stop(handle)`;
- `setProvider({kind:"built-in"} | {kind:"endpoint", …})`;
- the runtime's `prepare … --lock-file`.

## Subsystem Allocation, Reusable Structures, Shared Structure Tightness, File Responsibility, Placement

Pass.
- `prepare_guard.py` is one file with one job: the lock, the children and the lifeline (design-spec.md:805). Its test is `test_prepare_guard.py` (:811).
- The launchers are modified so that `prepare` runs under the guard (:804).
- L-001's range stays correct (:542, :800).

## Removal / Decommission and Legacy Verdicts

Pass. SR-005's `nodeName` addition is fully withdrawn. 0.3.2's `prepare` and `serve` are kept unchanged for an un-updated 1.0.0 (add-only).

## Change / Refactor Safety, Example Adequacy

Pass. The release order is unchanged. The test rows (:811, :816) name the guard cases and the in-flight cases.

## Design Walk Verdict

Pass. My walks, with the code and the cited lines:

| Case | Walk | Result |
| --- | --- | --- |
| Off or Remove while preparing (MP-001) | `part.stop()` → the work token advances → the controller aborts the fetch → Voice Input ends its own guard tree → stop settles ≤ 4.5 s → the node's `fs.rm` (extension-manager.ts:153-160) | Pass |
| Switch to Other server while downloading (MP-002) | the same cancel → the check starts after it settles | Pass |
| A second save while checking (MP-003) | the token advances, the earlier check is aborted, and its result is dropped | Pass |
| Update while preparing (MP-004) | `unload` → stop settles → the new instance installs | Pass |
| The server ends after `listening` (MP-005) | its handle is current → one automatic restart → if it ends again within 10 minutes, `server-stopped` → Try again | Pass |
| Choosing Built-in again while it is starting or listening (MP-006) | no work-token advance → returns the View (C-5 :257) | Pass |
| A node killed while preparing, then started again (MP-007) | the guard's stdin reaches its end → the guard ends its children and exits → the OS releases the lock → the next guard takes the lock, or waits with status `preparing`, then repeats each step. Nothing is killed by a recorded id. (design-spec.md:427-441, :973) | Pass |
| A node with no Built-in build (UXJ-003) | `builtIn.available:false` → the dropdown shows Other server and the reason → `enter-server` → `setProvider(endpoint)` | Pass |

## Material Premise Validation

MP-001 to MP-007: Reachable. The full records are in ARCH-REV-001 to ARCH-REV-003, and the design now walks each one. No new premise.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`.

## Findings

None open. Resolved across the rounds (see the revision record):
- AR-001: the end and staleness rule for in-flight work;
- AR-002: `server-stopped`;
- L-001: the moved line range;
- AR-003: separate tokens for work in flight and for a running server;
- AR-004: the OS lock and lifeline for `prepare`, verified this round at design-spec.md:427-441, data-contract.md:139-144, the file mapping (:804-811) and the walk row (:973).

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | |
| 2 | Data Contract And Persisted Data | 10 | |
| 3 | Data-Flow Spines | 10 | |
| 4 | Boundary Encapsulation | 10 | |
| 5 | Ownership Overlap And Reuse | 10 | |
| 6 | Dependency Graph | 10 | |
| 7 | Interface Boundaries | 10 | |
| 8 | Shared Structures | 10 | |
| 9 | Owner-To-File Mapping | 10 | |
| 10 | Removal And Legacy | 10 | |
| 11 | Design Walk | 10 | (AR-004 resolved) |

Overall: 10/10. Every category is at least 9.5, and there are no Low findings.

## Classification

N/A (Pass).

## Recommended Recipient

Solution Designer (`/solution_designer`).
- The design's user approval is Pending (design-spec.md:10). The founder reviews the reviewed design before any implementation, and the Solution Designer asked for the result.
- So this pass goes to the Solution Designer, not to implementation. The Solution Designer hands the package to `/implementation_engineer` once the founder approves.

## Residual Risks

- Carried:
  - the URL rule resolves names only at save time;
  - mode 0600 has no effect on win32;
  - the 4 s poll's cost;
  - old nodes show old texts.
- **The guard runs on the system Python the launcher already uses to build the environment,** so it adds no new dependency. Two notes for implementation:
  - `msvcrt.locking` gives up after about 10 s even in its waiting mode, so the guard needs its own waiting loop;
  - the launcher must run the environment bootstrap only inside the guard, never before it, or `pip` would run outside the lock.
- **The requirements doc still names the option in prose** ("AutoByteus Transcription Server on this computer", REQ-002, UC-003). SR-006's "Structure" line sets the page's words. That prose is the Solution Designer's to align, and it changes no design.

## Latest Authoritative Result

- Review Decision: Pass.
- Material-Premise Gate: Pass (MP-001 to MP-007 Reachable, each walked by the design).
- Score: overall 10/10. No category is below 10, and there are no Low findings.
- Notes:
  - AR-001 to AR-004 and L-001 are resolved and verified.
  - SR-006's rename is mechanical, and UI revision 3 matches the contract.
  - Implementation waits for the founder's approval of the design.
