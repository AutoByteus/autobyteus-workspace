# Design Review Report: autobyteus-853 (Voice Input on every node, with a transcription provider the owner chooses)

The latest canonical report is authoritative; `architecture-review-revision-record.md` holds the round history.

## Review Round Meta

- Upstream Requirements Doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/voice-input-transcription-853/tickets/in-progress/voice-input-transcription-853/requirements-doc.md` (SR-004; UC-001 to UC-015, REQ-001 to REQ-020, AC-001 to AC-019)
- Upstream Investigation Notes: `…/voice-input-transcription-853/investigation-notes.md`
- Upstream Solution Revision Record: `…/voice-input-transcription-853/solution-revision-record.md` (SR-001 to SR-005)
- Reviewed Design Spec: `…/voice-input-transcription-853/design-spec.md` (SR-005: `9a7d48004d` for the findings, `83149eed88` for UI revision 2; head `754f07fc44` updates only the links)
- Supplemental Task Artifacts Reviewed:
  - `data-contract.md` (C-1 to C-7, SR-005 rows);
  - `follow-ups.md`;
  - UI spec revision 2, finalized: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/voice-input-providers-853/ui-ux-spec.md`, with images in `…/tickets/done/voice-input-providers-853/visual-references/`. Design commit `4a890602`; `personal` head `d4cbe723`. Reviewed at `32036928` in the Product worktree; `d4cbe723` only moves the file, with no content change (verified by `git diff --stat`).
- Relevant Solution Revision IDs: SR-005 (SR-004 basis unchanged)
- Architecture Review Revision Record: `…/voice-input-transcription-853/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: the Solution Designer's re-review request for SR-005 after ARCH-REV-001 (Fail)
- Prior Review Round Reviewed: 1 (ARCH-REV-001)
- Latest Authoritative Round: 2
- Current-State Evidence Basis:
  - round 1's evidence, carried (the base is unchanged): Voice Input 1.0.0 `index.mjs`, the node's `extension-manager.ts` and `server-part-host.ts`, and the runtime `v0.3.2`;
  - this round:
    - runtime `v0.3.2` `voice_input_worker.py:20-29, 88-106` (L-001);
    - `autobyteus-web/services/extensions/extensionPageBridge.ts:5, 27, 78`;
    - `components/settings/extensions/ExtensionPageFrame.vue:22-54`.

## Routing Classification Review

- Large / High. The rationale holds (carried from ARCH-REV-001).
- The user's approval of the design is Pending by intent: the founder reviews the reviewed design before implementation. Not a routing inconsistency.

## Use Cases And Behavior Basis

- Overall Basis Status: Confirmed. SR-005 changes no requirement. UI revision 2 changes words, adds C-4 rows (`enter-server`, `server-stopped`) and adds an optional `nodeName` to the page's load message.
- Every prospective blocking finding traces to an approved ID: Yes.

| UC ID | Design Alignment | Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- |
| UC-001 endpoint | Pass | Pass | Pass (a second save voids the earlier check; MP-003 walked) | Confirmed | |
| UC-003 this computer | Pass | Pass | Fail (choosing this computer while it is already in use: the token rule contradicts C-5's same-choice rule; AR-003) | Needs Correction | AR-003 |
| UC-005 status | Pass | Pass | Pass (`server-stopped`, TR-015) | Confirmed | |
| UC-006 Update | Pass | Pass | Pass (stop settles every child before the new install; MP-004 walked) | Confirmed | |
| others | Pass | Pass | Pass | Confirmed (carried) | |

## Supplemental Artifact Coherence Verdict

| Artifact | Clear | Linked | Complete | Consistent | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| data-contract.md | Pass | Pass | Pass (`server-stopped`, `enter-server`, the recovery and in-flight notes) | Fail: C-5's "changes nothing while the server is starting or listening" (data-contract.md, `setProvider` steps) against design-spec.md:400 "advances at every `setProvider`" (AR-003) | Pass | AR-003 |
| ui-ux-spec.md revision 2 (`autobyteus-web-design/tickets/done/voice-input-providers-853/`) | Pass | Pass | Pass | Pass. TR-015 matches DS-008 and C-4. The page's "Not ready yet" while `ready` is false maps C-4's `gettingReady` + `ready:false` without a contract change. `nodeName` matches C-5's bridge note. | Pass (approved; finalized on `personal` at `d4cbe723`) | none |

## Task Design Health Assessment Verdict

Pass (carried from ARCH-REV-001).

## Data Contract Verdict

| Record / Message | Field Meaning | Lifecycle | Flows Walked | Real Data | Layers Follow | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| C-1, C-1b, C-2, C-3, C-6 | Pass | Pass | Pass | Pass | Pass | Pass (C-6 rewording only) |
| C-4 / C-5 `status` | Pass | Pass | Pass (`server-stopped` after one automatic restart per 10 minutes; `enter-server` for a node with no build) | Pass | Pass | Pass. AR-002 resolved. |
| C-5 page load message `{locale, nodeName?}` | Pass (optional, present only in a window not showing the desktop's own node) | Pass | Pass | Pass (`extensionPageBridge.ts:78` sends `{ locale }` today; the frame already reads `windowNodeContextStore`, `ExtensionPageFrame.vue:26`) | Pass | Pass |
| C-5 `setProvider` steps | Pass | Fail on the same-choice step; see AR-003 (scored under Design Walk) | | | | see AR-003 |

## Persisted-Data Transition Verdict

Pass (carried). SR-005 adds the C-7 interruption case. `installation.json` is written last and every step is safe to repeat (DS-010, "What an interrupted preparation leaves"). Consistent with round 1's check of `readInstallation` (index.mjs:51-58).

## Spine Inventory Verdict

Pass. DS-008 gains the start's abort and the unexpected-end path. DS-010 gains Cancel. Each step is attached where its governing owner already stood.

## Boundary Encapsulation Verdict

Pass. Server files and Server process each take an `AbortSignal` and report only through return values. No callback reaches back into Provider (design-spec.md:414-415).

## Existing Capability / Subsystem Reuse Verdict

Pass. The page bridge gains one optional field in the existing load message (`extensionPageBridge.ts`), so no new channel is added.

## Ownership Overlap Verdict

| Item | Owners | Holds Against Code | Problem |
| --- | --- | --- | --- |
| in-flight work (bring-up, start, checks) and its cancel | Provider (the token and the controller); Server files and Server process cancel only what they started | Pass | |
| the server's life (started → ended), whose end report Provider judges | Provider, through "the work token" (:398) and "the life token" (:320) | Fail. One token serves two meanings (see AR-003). | AR-003 |
| the node name shown in a page | `ExtensionPageFrame.vue` sends it; the page words its sentences | Pass | |

## Dependency Graph Verdict

Carried from ARCH-REV-001; the base is unchanged.
- SR-005's new edges: `ExtensionPageFrame.vue → windowNodeContextStore` already exists (:26), and `→ extensionPageBridge` exists (:24). No new web edge.
- In the extension: Provider → Server files and Provider → Server process, each with a signal. Those edges already existed, and nothing points back.

Pass.

## Interface Boundary Verdict

Pass. `prepare(ctx, {signal})`, `start(installation, sharing, signal)` and `pageLoaded(locale, nodeName?)` each have one subject and an explicit identity.

## Subsystem Allocation, Reusable Structures, Shared Structure Tightness, File Responsibility, Placement

Pass. L-001 is resolved: the move is from `voice_input_worker.py:20-217` at v0.3.2, stated the same at :516 and :774. Lines 20-26 (`_ORIGINAL_GETADDRINFO`, `_ipv4_only_getaddrinfo`) go with `prepare_model_install` (:92-106), which sets and restores the patch; I verified this at the tag. `extensionPageBridge.ts` and `ExtensionPageFrame.vue` are in the file mapping.

## Removal / Decommission and Legacy Verdicts

Pass (carried).

## Change / Refactor Safety, Example Adequacy

Pass. The test row in the file mapping now names each in-flight case (design-spec.md:787).

## Design Walk Verdict

Fail. My walks of the SR-005 rows:

| Case | Walk | Result |
| --- | --- | --- |
| Off while preparing (MP-001) | `setEnabled(false)` → `part.stop()` → the token advances; the controller aborts the fetch; the `prepare` tree is killed (2 s, then a kill); there is no server; stop settles ≤ 4.5 s | Pass |
| Remove while preparing (MP-001) | `unload` → stop settles after every child exits → `fs.rm` (extension-manager.ts:153-160) | Pass |
| Switch to an endpoint while downloading (MP-002) | `setProvider(endpoint)` → token advance and cancel → the check starts after the cancel settles | Pass |
| Second save while checking (MP-003) | the token advances, check A aborts, A's late result is dropped, status joins only B's check | Pass |
| Update while preparing (MP-004) | `runUpdate` → `unload` → the old instance's stop settles → the new instance installs | Pass |
| The server ends after `listening` (MP-005) | not asked to stop → one automatic restart (`loading`) → a second end within 10 minutes → `server-stopped` → Try again | Pass |
| Choosing this computer again while it is starting or listening (MP-006) | `setProvider(this-computer)` → per :400 the token advances, and per :401-403 the controller aborts. The start in flight was given that signal, so it is killed (DS-008 :319). C-5 says this call "changes nothing while the server is starting or listening". Whether a listening server is ended by the abort is not stated. If it is not, its later end report carries an old token and is dropped (DS-008 :320, "only if the life token is current"): no restart and no `server-stopped`, so status keeps its last answer for a dead server. | Fail (AR-003) |

## Material Premise Validation

MP-001 to MP-005: Reachable (carried from ARCH-REV-001). Each is now walked by the design (design-spec.md, design walk table).

### MP-006: `setProvider(this-computer)` while this computer is already the provider and its server is starting or listening
- Related requirement or contract: C-5's `setProvider` step "Choosing `this-computer` while it is already the provider … changes nothing while the server is starting or listening"; UC-003, REQ-018, AC-005.
- Initiating basis kind: Contract. C-5 governs this exact call. The design wrote that step because the call can arrive in this state, for example from a second window on the same node whose page has not re-read yet (pages re-read every 1 s or 4 s, TR-013), or from a Try again sent just before the status changed.
- Forward path: the page → `/rest/extensions/voice-input/actions/setProvider` → Provider → the in-flight rule (design-spec.md:400-403).
- Consequence: the two rules prescribe different outcomes, and DS-008 leaves the listening case unstated. Depending on which rule the implementation follows:
  - the starting server is killed, against C-5; or
  - a later crash of the listening server is ignored, so no restart and no `server-stopped`.
- Reachability: Reachable (governing contract).

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`. Design Impact.

## Findings

### AR-001: Provider's in-flight work has no end and no staleness rule
Resolved. Verified at design-spec.md:316-327 and 396-415, and in the design walk rows for MP-001 to MP-004:
- one token, and one controller per token;
- `stop` runs concurrently and settles ≤ 4.5 s, after every child has exited;
- cancel through `AbortSignal`, with no callback into Provider.

### AR-002: C-4 has no row for this computer's server ending after `listening`
Resolved. Verified at:
- the data-contract.md C-4 `server-stopped` row and its recovery note;
- design-spec.md:320;
- ui-ux-spec.md revision 2: TR-015, the Server stopped state, and the `server-stopped` row in both languages.

### L-001: the moved range for `speech_backends.py`
Resolved (design-spec.md:516, :774; verified against `v0.3.2:runtime/voice_input_worker.py:20-29, 92-106`).

### AR-003: the work token advances on a `setProvider` that C-5 says changes nothing, and one token stands for both the work and the server's life
- Type: Design Impact.
- Severity: Medium. It lowers category 11 (Design Walk: a rule a use case needs is left for implementation, because two authoritative rules conflict).
- Protects: UC-003, UC-005, REQ-018, AC-005; C-5's `setProvider` steps.
- Scope status: Within Approved Scope; no approved behavior changes.
- Problem:
  - Provider's in-flight rule advances the token "at every `setProvider`", and advancing aborts the controller (design-spec.md:400-403). C-5 says choosing this computer while it is already the provider "changes nothing while the server is starting or listening" (data-contract.md, `setProvider` steps). Taken literally, the in-flight rule kills a starting server, because `start` took that signal (DS-008 :319).
  - For a listening server, DS-008 does not say whether the abort ends it. If it does not, the server's later end report is judged against a token that has moved on ("the life token", :320, a name used nowhere else; Provider holds "the work token", :398). The report is dropped, so a crashed server is neither restarted nor reported as `server-stopped`.
  - Either way, implementation must choose between two documents.
- Evidence:
  - design-spec.md:319-320, 398-415;
  - data-contract.md, C-5 `setProvider` steps, the "Choosing `this-computer` while it is already the provider" bullet;
  - ui-ux-spec.md revision 2, TR-012 and TR-015.
- Required update: Provider, which drives the sequence, states one rule. For example:
  - the server's life has its own token. It is set when Provider starts a server and is current until Provider stops that server (`stop`, a choice of another kind, `setSharing`, `newApiKey`). The end report is judged by that token, so a crash of the current server is always handled;
  - `setProvider(this-computer)` while it is in use advances the work token only when it starts new work (resuming a failed preparation, or restarting a server that failed or stopped). While the server is starting or listening it returns the View and changes nothing, as C-5 says;
  - name the token(s) the same way in DS-008 and in Provider, and add MP-006 to the design walk.
- Why proportionate: a clarification of one rule in one owner. It adds no new state beyond naming the second fact Provider already holds (the running server).
- Recommended recipient: Solution Designer.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | |
| 2 | Data Contract And Persisted Data | 10 | (AR-002 resolved) |
| 3 | Data-Flow Spines | 10 | |
| 4 | Boundary Encapsulation | 10 | |
| 5 | Ownership Overlap And Reuse | 10 | |
| 6 | Dependency Graph | 10 (carried from ARCH-REV-001) | |
| 7 | Interface Boundaries | 10 | |
| 8 | Shared Structures | 10 | |
| 9 | Owner-To-File Mapping | 10 | (L-001 resolved) |
| 10 | Removal And Legacy | 10 (carried from ARCH-REV-001) | |
| 11 | Design Walk | 8 | AR-003 |

Overall: 9.8/10 (summary only). One category is below the 9.5 bar, so the review fails.

## Classification

`Design Impact`.

## Recommended Recipient

Solution Designer (`/solution_designer`).

## Residual Risks

- Carried from ARCH-REV-001:
  - the URL rule resolves names only at save time;
  - mode 0600 has no effect on win32;
  - the 4 s poll's cost;
  - old nodes show old texts.
- **A `prepare` tree started `detached` outlives a node that is killed (not stopped).** The next bring-up could then run a second `prepare` beside it. A normal quit stops the part first, so this needs a force-kill or a crash. Suggestion: a lock file in `ctx.dir` for `prepare`. Not a finding, because no supported path reaches it.
- **`nodeName` goes to the extension page by `postMessage(…, '*')`,** as the locale does today. The name is not secret, and the frame is the node's own sandboxed page.
- **The Chinese `ready-here` sample in ui-ux-spec.md:221 reads "on this computer".** The page words it itself ("or on {node}"), so no message is affected.

## Latest Authoritative Result

- Review Decision: Fail.
- Material-Premise Gate: Pass (MP-001 to MP-006 Reachable).
- Score: overall 9.8/10. Below 10: Design Walk 8 (AR-003).
- Notes: AR-001, AR-002 and L-001 are resolved and verified. The one open item is a rule clarification inside Provider.
