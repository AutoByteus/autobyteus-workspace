# Design Review Report: autobyteus-853 (Voice Input on every node, with a transcription provider the owner chooses)

The latest canonical report is authoritative; `architecture-review-revision-record.md` holds the round history.

## Review Round Meta

- Upstream Requirements Doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/voice-input-transcription-853/tickets/in-progress/voice-input-transcription-853/requirements-doc.md` (UC-001 to UC-015, REQ-001 to REQ-020, AC-001 to AC-019)
- Upstream Investigation Notes: `…/voice-input-transcription-853/investigation-notes.md`
- Upstream Solution Revision Record: `…/voice-input-transcription-853/solution-revision-record.md` (SR-001 to SR-004)
- Reviewed Design Spec: `…/voice-input-transcription-853/design-spec.md` (SR-004, commit `857d755d81`)
- Supplemental Task Artifacts Reviewed: `data-contract.md` (C-1 to C-7, F-1 to F-6), `follow-ups.md` (FU-001, FU-002), the Product Team's `ui-ux-spec.md` (`/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/voice-input-providers-853/ui-ux-spec.md`)
- Relevant Solution Revision IDs: SR-004 (SR-005, a small UI revision, was announced during this round; not yet reviewed)
- Architecture Review Revision Record: `…/voice-input-transcription-853/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: the Solution Designer's review request for SR-004
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis:
  - Voice Input 1.0.0 `voice-input/server/index.mjs` (extensions worktree, read fully);
  - the node's `autobyteus-server-ts/src/extensions/services/extension-manager.ts` (Off, Remove, Update, unload, status) and `server-part-host.ts` (5 s bounds);
  - the voice runtime at tag `v0.3.2` (`runtime/voice_input_worker.py`, `voice-input-worker.sh`);
  - the web's `ExtensionsManager.vue`, `extensionsStore.ts`, `voiceInputStore.ts`, `voiceInput/computerDictationHome.ts`, `windowNodeContextStore.ts`, `ExtensionCard.vue`.

## Routing Classification Review

- Task size: Large. Architectural risk: High (design-spec.md:44-52).
- Classification rationale reviewed: three repositories, a new server process with a network surface and a key, a persisted-data carry-over over a live install, the release order. It holds.
- Independent Architecture Review required by the classification: Yes.
- The design spec shows the user's approval of the design as Pending (design-spec.md:10). This is the intended order, not a routing inconsistency: the Task says the reviewed design goes to the founder before implementation, and no implementation is authorized.

## Use Cases And Behavior Basis

- Overall Basis Status: Confirmed.
- Approved requirements / intended behavior understood: Voice Input 2.0.0 is offered on every node and transcribes through the provider the owner saves, either this computer's AutoByteus Transcription Server (`serve-http`, prepared once) or an OpenAI-compatible endpoint. The provider is never switched for the owner (REQ-018). Sharing this computer's server is off by default and needs a key (REQ-011, REQ-012). Status has a reason (REQ-005). 1.0.0 installs carry over at Update (C-7).
- Relevant existing behavior and evidence confirmed:
  - 1.0.0 downloads inside `install` (index.mjs:198-234), so the node awaits it;
  - its worker restarts on the next transcription (`ensureWorker`) and stops after 30 idle minutes;
  - `readInstallation` checks only the entrypoint and model id (index.mjs:51-58), so C-7's "1.0.0 still dictates after step 1 or 2" holds;
  - the node: Off → `part.stop()` (extension-manager.ts:176-195); Remove → `unload` (stop, 5 s) then `fs.rm` of the folder (144-160); Update → `unload`, then stage, install and swap with a separately loaded instance.
- Scope guardrail confirmed: in scope are the extension, the runtime split and `serve-http`, the web page owners, the catalog. Out of scope are a node contract change and the launcher stamp (FU-002).
- Every prospective blocking `Design Impact` finding is traceable to an approved ID: Yes.
- Remaining material ambiguity: none. SR-005 (announced) changes only UI words and an optional locale field.
- Use cases missing from the design: none missing as use cases. Two lifecycle rules inside UC-003/UC-001/UC-005 are missing (AR-001, AR-002).

| UC ID | UC Status | Design Alignment | Trigger / Current-State Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 endpoint | New | Pass | Pass | Fail (a check result from an earlier save can land after a later one; AR-001) | Needs Correction | AR-001 |
| UC-002 dictation | Changed | Pass | Pass | Pass | Confirmed | |
| UC-003 this computer | Changed | Pass | Pass | Fail (the bring-up has no end on Off, Remove, Update or a switch; AR-001; the server's unexpected end has no status row; AR-002) | Needs Correction | AR-001, AR-002 |
| UC-004 sharing | New | Pass | Pass | Pass | Confirmed | |
| UC-005 status | Changed | Pass | Pass | Fail (AR-002) | Needs Correction | AR-002 |
| UC-006 Update carry-over | Changed | Pass | Pass (C-7 verified against index.mjs:51-58, 198-234 and runUpdate) | Fail (the old instance's bring-up continues after Update; AR-001) | Needs Correction | AR-001 |
| UC-007 to UC-015 | per requirements | Pass | Pass | Pass | Confirmed | |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Clear | Linked | Internally Complete | Consistent | Status Clear | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| data-contract.md | Pass | Pass | Fail (C-4 has no row for the server ending after `listening`; AR-002) | Fail (design-spec.md:319 has a message C-4 does not) | Pass | AR-002 |
| ui-ux-spec.md | Pass | Pass | Pass | Pass (it allows "switch choice" while downloading and "edit" while checking, which AR-001 relies on as triggers) | Pass (SR-005 pending) | none |
| investigation-notes.md, follow-ups.md | Pass | Pass | Pass | Pass | Pass | none |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec.md "Current design issue found" (:183) | |
| Root cause explicit | Pass | desktop-only panel rule; file-path-only backends | |
| Refactor decision explicit | Pass | the runtime's backends move to `speech_backends.py` now; FU-002 deferred | |
| Supported by sections | Pass | Dependency Rules, file mapping | |

## Data Contract Verdict

| Record / Message | Field Meaning, Writer, Reader | Identities, Lifecycle | Flows Walked With Examples | Checked Against Real Data | Layers Follow Without Mappings | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| C-1 settings.json, C-1b installation.json | Pass | Pass | Pass | Pass (1.0.0 layout) | Pass | Pass |
| C-2 start contract, C-3 HTTP | Pass | Pass | Pass | Pass (runtime 0.3.2) | Pass | Pass |
| C-4 status table / C-5 View `status.reason` | Fail: the server ending after `listening` has no row, `reason.code` or translated text (AR-002) | Pass | Fail (that case) | Pass | Pass | Fail |
| C-5 actions, `setProvider` steps | Pass | Pass | Pass | Pass | Pass | Pass |
| C-6 catalog entry | Pass | Pass | Pass | Pass | Pass | Pass |

## Persisted-Data Transition Verdict

| Area | Approved Decision | Evidence Sufficient | Choice Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| 1.0.0 → 2.0.0 (C-7) | carry over at Update, reuse `.venv` | Pass | Pass | Pass: each step leaves a dictating 1.0.0 or a complete 2.0.0. The node keeps 1.0.0 when `install` throws. `settings.json` is written last. The requirements files stay equal to 0.3.2's because the stamp is not version-aware (FU-002). | Pass | the old instance's in-flight work during Update is AR-001, not a C-7 defect |

## Spine Inventory Verdict

| Spine | Readable | Narrative | Facade vs Owner | Naming | One Owner Per Node | Off-Spine Kept Off | Secondary Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 to DS-010 | Pass | Pass | Pass (contract object → Provider) | Pass | Pass | Pass | Pass (DS-007 at "endpoint answers"; DS-010 at bring-up) | Pass |

The spines are sound. The gap is what Provider decides about its in-flight work when the choice or the part's life changes. That is a missing rule, scored under Design Walk (AR-001).

## Boundary Encapsulation Verdict

| Boundary | Entry Clear | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Voice Input contract object → sections | Pass | Pass | Pass | Pass | each node call maps to one section function |
| Runtime `TranscriptionService` | Pass | Pass | Pass (the server calling a backend directly is forbidden, :646) | Pass | |
| Web voice store `dictatesOn` | Pass | Pass | Pass | Pass | |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| backends, language, no-speech | Pass | Pass (moved, not copied) | N/A | Pass | |
| which node this computer dictates on | Pass | Pass (computer home's `EMBEDDED_ENTRY_ID`, :83) | Pass (one getter) | Pass | |
| node status/availability | Pass | Pass (`isVoiceInputAvailable` unchanged) | N/A | Pass | |
| list re-read | Pass | Pass (`extensionsStore.schedulePoll`, :143-148) | N/A | Pass | the refresh already re-reads voice availability on change (:125-128) |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds Against Code | Problem |
| --- | --- | --- | --- | --- |
| model memory (idle) | 1.0.0 `index.mjs:124-131` → `TranscriptionService` | one owner, removed from Voice Input | Pass | |
| this computer's dictation node | `computerDictationHome.ts:83`; `windowNodeContextStore.ts:55` `isEmbeddedWindow` | computer home; the page asks the store | Pass. `isEmbeddedWindow` answers which node the window shows, a different question. They agree on the desktop, and `dictatesOn` is false on the phone. | none |
| when to start or restart the server | Provider | one owner; Server process only executes | Pass | |
| in-flight bring-up and readiness check | Provider (:392-393) | one owner | Pass as ownership; its end and its staleness rule are missing (AR-001) | see AR-001 |

## Dependency Graph Verdict

Module graph of the current code:
- Runtime (v0.3.2): one module, `voice_input_worker.py`, so there are no mutual imports.
- Planned runtime edges: worker → backends; worker → server; server → service; server → backends; service → backends. The back edges are listed as forbidden (:660). The graph is acyclic.
- Web, at `857d755d81`:
  - the only importer of `ExtensionsManager.vue` is `pages/settings.vue`;
  - `voiceInputStore.ts` and `computerDictationHome.ts` import neither `ExtensionsManager` nor `extensionsStore`;
  - the existing `extensionsStore → voiceInputStore` edge stays one-way;
  - the planned `ExtensionsManager → voiceInputStore` edge closes no cycle, and exposing `entryId` adds no edge.
- Extension: sections inside one module, as the package format requires (Server part contract). The section order is given in the design.

The planned graph is explicit: Pass.

| Common Dependency Break | Added Or Extended | Evidence | Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| Cycle | No | as above | | Pass |
| Back edge | No | the backends move out of the worker (:193) | | Pass |
| Lower depending on higher | No | `speech_backends` imports nothing of ours | | Pass |
| Boundary bypass | No | server → backend direct is forbidden (:646) | | Pass |
| Hidden dependency | No | | | Pass |
| Unused / missing edge | No | | | Pass |

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity Explicit | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `setProvider` | the node's provider | Pass | Pass (`kind`) | Low | Pass |
| `setSharing`, `newApiKey`, `revealApiKey` | sharing / the key in use | Pass | Pass | Low | Pass |
| `serve-http` C-2/C-3 | the server | Pass | Pass | Low | Pass |
| `dictatesOn(entryId)` | this computer's dictation node | Pass | Pass | Low | Pass |

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation Clear | Decision Sound | Supports Spine Owners | Verdict |
| --- | --- | --- | --- | --- |
| voice runtime (server, service, backends) | Pass | Pass | Pass | Pass |
| Voice Input sections | Pass | Pass | Pass | Pass |
| web stores/components | Pass | Pass | Pass | Pass |

## Reusable Owned Structures Verdict

| Structure | Evaluated | File Choice | Ownership | Verdict |
| --- | --- | --- | --- | --- |
| C-4 status table (one table for the node and the page) | Pass | Pass (Provider) | Pass | Pass |

## Shared Structure Tightness Verdict

| Structure | One Meaning | No Redundancy | Overlap Controlled | Composition | Verdict |
| --- | --- | --- | --- | --- | --- |
| `View` | Pass | Pass (`ready` and `state` both stated: `ready` is the node's fact, `state` the page's word) | Pass | N/A | Pass |
| `ProviderView` | Pass | Pass | Pass | Pass (`kind` union) | Pass |

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-Tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `runtime/speech_backends.py` | Pass | Pass | N/A | Pass | the source range is stated two ways (L-001) |
| `transcription_service.py`, `transcription_server.py`, `voice_input_worker.py` | Pass | Pass | N/A | Pass | |
| `voice-input/server/index.mjs` (sections) | Pass, deviation recorded: one module forced by the package format | Pass | N/A | Pass | |
| web files | Pass | Pass | N/A | Pass | |

## Subsystem / Folder / File Placement Verdict

| Path | Clear | Folder Matches | Risk | Verdict |
| --- | --- | --- | --- | --- |
| runtime/, voice-input/server/, autobyteus-web stores/components | Pass | Pass | Low | Pass |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope | Verdict |
| --- | --- | --- | --- | --- |
| 1.0.0 worker section, `IDLE_STOP_MS`, `readLanguage`/`setLanguage`, the unconditional panel, the "about 2 GB" text | Pass | Pass | Pass | Pass |

## Legacy / Backward-Compatibility Verdict

| Area | Legacy Retention | Clean Cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| runtime `serve` (0.3) | Yes (kept unchanged, add-only protocol) | Pass | Pass | 1.0.0 installs that are not updated still run it |
| C-7 carry-over | Yes (migration-owned section) | Pass | Pass | |

## Change / Refactor Safety Verdict

| Area | Sequence Realistic | Seams Explicit | Cleanup Explicit | Verdict |
| --- | --- | --- | --- | --- |
| runtime 0.4.0 → package → AutoByteus release → catalog | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad Shape Explained | Verdict |
| --- | --- | --- | --- | --- |
| C-4 rows, `setProvider` steps, C-7 steps | Yes | Pass | Pass | Pass |

## Design Walk Verdict

Fail. My walks:
- **UC-002:** carried. Dictation goes to the provider's target. Client errors map to causes, and a successful transcription counts as a passed check.
- **UC-004, UC-006 (the files), UC-007 to UC-015:** carried.
- **UC-003, UC-001 and UC-006 break in two places:**
  - when the owner turns Voice Input Off, removes it, updates it or switches the choice while a bring-up is in flight, and when the owner saves an endpoint again while a check is in flight (AR-001);
  - when this computer's server ends after `listening`, which DS-008 names (:319) but C-4 does not (AR-002).

## Material Premise Validation

### MP-001: the owner turns Voice Input Off, or removes it, while this computer is Getting ready
- Related requirement: REQ-018, UC-003, UC-005, REQ-011 (no server listening with the key while Voice Input is off).
- Initiating basis kind: User.
- Trigger: the card's switch, which is present in every state (ui-ux-spec.md:126, "Off … card switch"), and the card's Remove. The preparation takes "a few minutes" for about 1.8 GB (C-4 `preparing`).
- Forward path:
  - Off: `setEnabled(false)` → `part.stop()` (extension-manager.ts:176-195). C-2 stops only the process. Provider's bring-up continues and then starts `serve-http` after the stop returned.
  - Remove: `unload` → `stop` → `fs.rm(folder)` (extension-manager.ts:144-160) runs under a download and the `prepare` child that are still writing.
- Consequence:
  - a server process (with sharing, bound beyond loopback and holding the key) runs while Voice Input is Off. Stdin closing ends it only when the node ends;
  - after Remove, files can be recreated in the removed folder.
- Reachability: Reachable.

### MP-002: the owner switches the choice while this computer is downloading
- Related requirement: REQ-018, UC-001, UC-003.
- Initiating basis kind: User.
- Trigger: ui-ux-spec.md:128 lists "switch choice" as the action while Downloading.
- Forward path: `setProvider(endpoint)` saves and runs the readiness check (data-contract.md:239-245). The earlier `this-computer` bring-up continues, and Provider starts `serve-http` for a choice no longer saved.
- Consequence: an unneeded server and the model in memory, and a restart path that contradicts the saved provider.
- Reachability: Reachable.

### MP-003: the owner saves an endpoint again while its readiness check is in flight
- Related requirement: UC-001, REQ-005, REQ-018.
- Initiating basis kind: User.
- Trigger: ui-ux-spec.md:131 lists "edit" while Checking. TR-008 saves again. The check can take up to 3 s.
- Forward path: `setProvider` B → "forget the last check; run the readiness check" (:293). Check A, still in flight, resolves later. Provider keeps "the one check in flight" (:392), but no rule says that A's result is dropped, or that B does not join A's promise.
- Consequence: status shows A's result (for example "cannot be reached" for the wrong address) for B's address, until the next check 30 s later.
- Reachability: Reachable.

### MP-004: Update while this computer is Getting ready
- Related requirement: UC-006, C-7.
- Initiating basis kind: User (Update offered for an installed extension).
- Forward path: `runUpdate` → `unload` (stop) → a separately loaded instance runs `install`, swaps in and starts. The old instance's bring-up still writes `runtime/`, `models/` and `installation.json`, and can start its own server.
- Consequence: two instances write one folder, and there can be two servers.
- Reachability: Reachable.

### MP-005: this computer's server ends after `listening`
- Related contract: DS-008 (design-spec.md:319, "Unexpected end").
- Initiating basis kind: Contract (the design names it).
- Reachability: Reachable. AR-002 needs only the contract.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`. Design Impact.

## Findings

### AR-001: Provider's in-flight work has no end and no staleness rule
- Type: Design Impact.
- Severity: Medium. It lowers category 11 (Design Walk: a rule the use case needs is left for implementation).
- Protects: UC-003, UC-001, UC-006, REQ-018, REQ-011, AC-005.
- Scope status: Within Approved Scope. It changes no approved behavior: Off, Remove, Update and switching already mean "stopped" or "the new choice". This finding only makes the design keep that meaning.
- Problem: Provider holds the bring-up (a download of about 1.8 GB, the runtime's `prepare` child, then the server start) and the endpoint readiness check in flight (design-spec.md:388-398). `setProvider` returns before they finish (data-contract.md:242). The design gives neither of them:
  - an end when the part stops: C-2's stop sequence covers only the server process (design-spec.md:318, 436);
  - a rule that a result belongs to the choice that started it.

  Consequences (MP-001 to MP-004):
  - Off or Remove during Getting ready can leave a server listening (shared, with the key) after Voice Input stopped, or recreate files in a removed folder;
  - switching to an endpoint while downloading still starts this computer's server;
  - an earlier check's result can overwrite a later save's status;
  - after Update, the old instance keeps writing the folder the new instance uses.
- Evidence:
  - design-spec.md:297, 318, 388-398, 436;
  - data-contract.md:239-245;
  - extension-manager.ts:144-160, 176-195, 524-533;
  - ui-ux-spec.md:126, 128, 131.
- Required update: in Provider, which drives the sequence, name one rule for in-flight work and walk it:
  1. Each saved choice, and each part life (start → stop), gets a token. A bring-up step or a check result is applied only while its token is current. Provider starts the server only for the current token.
  2. `stop` invalidates the token, aborts the download (an `AbortSignal` passed to Server files' fetch), kills a running `prepare` child and stops a starting or listening server, within the node's 5 s stop bound (SERVER_PART_STOP_TIMEOUT_MS). Server files and Server process each expose the cancel for what they started. Provider calls them, so no callback reaches back into Provider.
  3. `setProvider` to another kind cancels the earlier bring-up in the same way. Saving an endpoint again starts a new check whose token makes the earlier result void.
  4. Walk Off, Remove, Update and a switch while preparing, and a second save while checking, in the design walk. State what a half-finished download leaves for the next Try again (Server files already decides resumption).
- Why proportionate: one rule with one owner, using the existing stop call. It adds no new state beyond a token and no node change.
- Recommended recipient: Solution Designer.

### AR-002: C-4 has no row for this computer's server ending after `listening`
- Type: Design Impact.
- Severity: Medium. It lowers category 2 (Data Contract: the status table is the one source for the node's and the page's status, and a case it needs has no code or text).
- Protects: UC-003, UC-005, REQ-005, AC-005.
- Problem: DS-008 says an exit while listening tells Provider "Not ready 'The transcription server stopped: <last line>'", and that the next `transcribe` or `start` starts it again (design-spec.md:319). C-4 (data-contract.md:199-212) and the UI spec's status table (ui-ux-spec.md:196-205) have no such row. So implementation must invent:
  - the `reason.code`;
  - its translated text, in both languages;
  - whether `state` is `notReady` and whether Try again is offered.

  Also, while `ready` is false the node's availability (`isVoiceInputAvailable`) hides the microphone buttons. So "the next `transcribe` starts it again" is reached only by a dictation already in progress. The real recovery path (Try again through `setProvider(this-computer)`, or Off/On) is not stated.
- Evidence: design-spec.md:319; data-contract.md:199-212; ui-ux-spec.md:196-205; data-contract.md:221 (availability follows `ready`).
- Required update:
  - add the row to C-4: provider, moment, `state`, `ready`, a `reason.code` (for example `server-stopped`), and the message;
  - add the text to the UI spec's table, through the Product Team, which can join the SR-005 revision;
  - state the recovery the page offers;
  - make DS-008 :319 agree with it.
- Why proportionate: one contract row and one sentence.
- Recommended recipient: Solution Designer.

### L-001 (Low): the moved range for `speech_backends.py` is stated two ways
- Severity: Low. It lowers category 9 (Owner-To-File Mapping).
- Protects: UC-002, UC-003.
- Problem: design-spec.md:495 says "moved from voice_input_worker.py:78-217", and :751 says "from `voice_input_worker.py:23-217`". At v0.3.2, lines 20-26 are the scoped IPv4 `getaddrinfo` helper and line 29 is `normalize_language_mode`, which the server imports from the backends (:658). So 23-217 is the intended range.
- Required update: make :495 say 23-217, and name where `_ORIGINAL_GETADDRINFO` (line 20) goes. It is set and restored around the download (lines 97 and 106), so it belongs with the backends' download code.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | |
| 2 | Data Contract And Persisted Data | 8 | AR-002 |
| 3 | Data-Flow Spines | 10 | |
| 4 | Boundary Encapsulation | 10 | |
| 5 | Ownership Overlap And Reuse | 10 | |
| 6 | Dependency Graph | 10 | |
| 7 | Interface Boundaries | 10 | |
| 8 | Shared Structures | 10 | |
| 9 | Owner-To-File Mapping | 9.5 | L-001 |
| 10 | Removal And Legacy | 10 | |
| 11 | Design Walk | 8 | AR-001 |

Overall: 9.6/10 (summary only). Two categories are below the 9.5 bar, so the review fails.

## Classification

`Design Impact`. Both Medium findings are design rules inside the approved behavior. Neither needs the founder's decision.

## Recommended Recipient

Solution Designer (`/solution_designer`).

## Residual Risks

- **The URL rule resolves names only at save time** (Settings, REQ-011). A name that later resolves to a public address would receive plain http with the key. Suggestion: resolve again at send time. This is not a finding, because the approved rule is a save-time check.
- **Mode 0600 has no effect on win32.** The file relies on the AppData folder's permissions there.
- **The poll's cost:** the Extensions page now polls every 4 s, and each read asks every extension's status. Each status answers from known state (C-4), which bounds the cost.
- **Old nodes (beta.3) are also offered 2.0.0.** Older AutoByteus versions show the old panel and the old Remove text. This is cosmetic, and REQ-016 accepts it.
- **SR-005 (announced):** words, the none-chosen message on a node with no build, and an optional node-name field in the host's existing locale message. I will check it when it arrives, together with the AR-001 and AR-002 revisions.

## Latest Authoritative Result

- Review Decision: Fail.
- Material-Premise Gate: Pass (MP-001 to MP-005 Reachable).
- Score: overall 9.6/10. Below 10:
  - Data Contract And Persisted Data: 8 (AR-002);
  - Owner-To-File Mapping: 9.5 (L-001);
  - Design Walk: 8 (AR-001).
- Notes: the structure (the runtime split, the dependency graph, ownership, the carry-over, the security posture) is clean. The two findings are lifecycle rules that the design must state before code is built on Provider.
