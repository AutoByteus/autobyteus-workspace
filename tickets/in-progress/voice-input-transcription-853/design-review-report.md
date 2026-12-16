# Design Review Report: autobyteus-853 (Voice Input on every node, with a transcription provider the owner chooses)

The latest canonical report is authoritative; `architecture-review-revision-record.md` holds the round history.

## Review Round Meta

- Upstream Requirements Doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/voice-input-transcription-853/tickets/in-progress/voice-input-transcription-853/requirements-doc.md` (SR-004; UC-001 to UC-015, REQ-001 to REQ-020, AC-001 to AC-019)
- Upstream Investigation Notes: `…/voice-input-transcription-853/investigation-notes.md`
- Upstream Solution Revision Record: `…/voice-input-transcription-853/solution-revision-record.md` (SR-001 to SR-005)
- Reviewed Design Spec: `…/voice-input-transcription-853/design-spec.md` (SR-005, head `7df22694b2`, which fixes AR-003; earlier commits: `9a7d48004d` ARCH-REV-001 fixes, `83149eed88` UI revision 2, `754f07fc44` links)
- Supplemental Task Artifacts Reviewed:
  - `data-contract.md` (C-1 to C-7, SR-005 rows);
  - `follow-ups.md`;
  - UI spec revision 2, finalized: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/voice-input-providers-853/ui-ux-spec.md`, with images in `…/tickets/done/voice-input-providers-853/visual-references/`. Design commit `4a890602`; `personal` head `d4cbe723`. Reviewed at `32036928` in the Product worktree; `d4cbe723` only moves the file, with no content change (verified by `git diff --stat`).
- Relevant Solution Revision IDs: SR-005 (SR-004 basis unchanged)
- Architecture Review Revision Record: `…/voice-input-transcription-853/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-003`
- Current Review Round: 3
- Trigger: the Solution Designer's re-review request for SR-005 at `7df22694b2` after ARCH-REV-002 (Fail, AR-003)
- Prior Review Round Reviewed: 2 (ARCH-REV-002)
- Latest Authoritative Round: 3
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
| UC-003 this computer | Pass | Pass | Pass for AR-003: two tokens, and C-5 agrees. Fail on the new `prepare.lock` recovery: a stale lock's process id can name another program (AR-004). | Needs Correction | AR-004 |
| UC-005 status | Pass | Pass | Pass (`server-stopped`, TR-015) | Confirmed | |
| UC-006 Update | Pass | Pass | Pass (stop settles every child before the new install; MP-004 walked) | Confirmed | |
| others | Pass | Pass | Pass | Confirmed (carried) | |

## Supplemental Artifact Coherence Verdict

| Artifact | Clear | Linked | Complete | Consistent | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| data-contract.md | Pass | Pass | Pass (`server-stopped`, `enter-server`, the recovery and in-flight notes) | Pass. C-5 (data-contract.md:249) now matches Provider's in-flight rule (design-spec.md:401-408); AR-003 resolved. | Pass | none |
| ui-ux-spec.md revision 2 (`autobyteus-web-design/tickets/done/voice-input-providers-853/`) | Pass | Pass | Pass | Pass. TR-015 matches DS-008 and C-4. The page's "Not ready yet" while `ready` is false maps C-4's `gettingReady` + `ready:false` without a contract change. `nodeName` matches C-5's bridge note. | Pass (approved; finalized on `personal` at `d4cbe723`) | none |

## Task Design Health Assessment Verdict

Pass (carried from ARCH-REV-001).

## Data Contract Verdict

| Record / Message | Field Meaning | Lifecycle | Flows Walked | Real Data | Layers Follow | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| C-1, C-1b, C-2, C-3, C-6 | Pass | Pass | Pass | Pass | Pass | Pass (C-6 rewording only) |
| C-4 / C-5 `status` | Pass | Pass | Pass (`server-stopped` after one automatic restart per 10 minutes; `enter-server` for a node with no build) | Pass | Pass | Pass. AR-002 resolved. |
| C-5 page load message `{locale, nodeName?}` | Pass (optional, present only in a window not showing the desktop's own node) | Pass | Pass | Pass (`extensionPageBridge.ts:78` sends `{ locale }` today; the frame already reads `windowNodeContextStore`, `ExtensionPageFrame.vue:26`) | Pass | Pass |
| C-5 `setProvider` steps | Pass | Pass. Same choice while preparing, starting or listening: no change. Failed or stopped: new work (data-contract.md:249). | Pass | Pass | Pass | Pass. AR-003 resolved. |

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
| the server's life (started → ended), whose end report Provider judges | Provider, through the server handle `{port, ended}` as the current server life (design-spec.md:412-418; DS-008 :318-320) | Pass. It is separate from the work token, and the names agree in DS-008 and Provider. | |
| whether a `prepare` from an earlier node life is still running | Server files, through `prepare.lock` (:428-431) | Fail. A stored process id is not proof of identity once its process has exited (AR-004). | AR-004 |
| the node name shown in a page | `ExtensionPageFrame.vue` sends it; the page words its sentences | Pass | |

## Dependency Graph Verdict

Carried from ARCH-REV-001; the base is unchanged.
- SR-005's new edges: `ExtensionPageFrame.vue → windowNodeContextStore` already exists (:26), and `→ extensionPageBridge` exists (:24). No new web edge.
- In the extension: Provider → Server files and Provider → Server process, each with a signal. Those edges already existed, and nothing points back.

Pass.

## Interface Boundary Verdict

Pass. `prepare(ctx, {signal})`, `start(installation, sharing, {signal})` → handle `{port, ended}` (`ended` settles to `{lastLine, requested}`), `stop(handle)` and `pageLoaded(locale, nodeName?)` each have one subject and an explicit identity.

## Subsystem Allocation, Reusable Structures, Shared Structure Tightness, File Responsibility, Placement

Pass. L-001 is resolved: the move is from `voice_input_worker.py:20-217` at v0.3.2, stated the same at :516 and :774. Lines 20-26 (`_ORIGINAL_GETADDRINFO`, `_ipv4_only_getaddrinfo`) go with `prepare_model_install` (:92-106), which sets and restores the patch; I verified this at the tag. `extensionPageBridge.ts` and `ExtensionPageFrame.vue` are in the file mapping.

## Removal / Decommission and Legacy Verdicts

Pass (carried).

## Change / Refactor Safety, Example Adequacy

Pass. The test row in the file mapping names each in-flight case, now including MP-006 and a stale `prepare.lock` (design-spec.md:803).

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
| Choosing this computer again while it is starting or listening (MP-006) | `setProvider(this-computer)` while preparing, starting or listening → no work-token advance → returns the View (:405-407; C-5 :249). A later crash of the listening server → `ended` with `requested:false` → its handle is still current → one automatic restart, then `server-stopped`. | Pass (AR-003 resolved) |
| `setSharing` while listening | work token advances → Provider stops the handle (`requested:true`, ignored) → a new start with a new handle | Pass |
| A node killed while preparing, then started again (MP-007) | The killed node never deletes `prepare.lock`. Its `prepare` tree keeps running, finishes or dies. After the minutes of the download, or after a machine restart, the recorded id can belong to an unrelated process. On the next bring-up, Server files sees "a group still alive" and runs the tree kill on it: `kill(-pgid)`, or on win32 `taskkill /PID <pid> /T /F` (:428-431, :325). Win32 reuses process ids quickly. | Fail (AR-004) |

## Material Premise Validation

MP-001 to MP-005: Reachable (carried from ARCH-REV-001). Each is now walked by the design (design-spec.md, design walk table).

### MP-006: `setProvider(this-computer)` while this computer is already the provider and its server is starting or listening
- Related requirement or contract: C-5's `setProvider` step "Choosing `this-computer` while it is already the provider … changes nothing while the server is starting or listening"; UC-003, REQ-018, AC-005.
- Initiating basis kind: Contract. C-5 governs this exact call. The design wrote that step because the call can arrive in this state, for example from a second window on the same node whose page has not re-read yet (pages re-read every 1 s or 4 s, TR-013), or from a Try again sent just before the status changed.
- Forward path: the page → `/rest/extensions/voice-input/actions/setProvider` → Provider → the in-flight rule (design-spec.md:400-403).
- Consequence: the two rules prescribe different outcomes, and DS-008 leaves the listening case unstated. Depending on which rule the implementation follows:
  - the starting server is killed, against C-5; or
  - a later crash of the listening server is ignored, so no restart and no `server-stopped`.
- Reachability: Reachable (governing contract). Now walked and resolved (AR-003).

### MP-007: the node is killed (not stopped) while `prepare` runs, and Voice Input brings up again later
- Related requirement or contract: UC-003; the design's own "A killed node" row (design-spec.md, design walk, F-6/S15), which treats a killed node as supported; the new `prepare.lock` rule (:428-431).
- Initiating basis kind: System / Operational. AutoByteus crashes, is force-quit, or the computer shuts down or restarts during the first-run preparation. The preparation downloads about 1.8 GB and "takes a few minutes" (C-4 `preparing`), so this window is wide. The design handles the killed node for the server already.
- Forward path:
  1. Server files writes `prepare.lock` with the child's group id (:428).
  2. The node dies, so no one deletes the lock "when the child exits".
  3. The orphaned `prepare` ends on its own, or is ended by the machine restart.
  4. The OS reuses its id: quickly on win32, and after a reboot on any platform.
  5. The next start → Provider bring-up (`prepared` is still false, because `installation.json` is written by the node, last) → Server files reads the lock → finds the id alive → runs the tree kill.
- Consequence: Voice Input kills an unrelated program and its child processes on the owner's computer, without asking.
- Reachability: Reachable. A killed node during preparation is a supported event in the design. Process-id reuse is ordinary OS behavior, frequent on win32.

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
Resolved in ARCH-REV-003. Verified at:
- design-spec.md:398-418: two named tokens. The work token advances only for new work. The server handle is the current server life, ended only by Provider's `stop(handle)`.
- DS-008 :318-320: the signal applies only until `listening`; the end report is judged by the handle.
- data-contract.md:249: same choice while preparing, starting or listening changes nothing.
- The design walk's MP-006 row and the test row (:803).

The round-2 text is kept below for the record.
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

### AR-004: `prepare.lock` treats a recorded process id as proof that the process is ours, so it can kill an unrelated program
- Type: Design Impact.
- Severity: Medium. It lowers category 11 (Design Walk: the recovery's identity rule is missing, and the walk of MP-007 ends in a wrong kill).
- Protects:
  - UC-003 (prepare this computer's server once, safely);
  - the design's killed-node case (F-6/S15);
  - the scope guardrail: Voice Input controls only its own processes.
- Scope status: Within Approved Scope. The machinery is new in SR-005; I named it as a suggestion in ARCH-REV-002's residual risks, and this finding corrects that suggestion's missing identity rule.
- Problem:
  - Server files writes `ctx.dir/prepare.lock` with the child's process-group id. Before a new `prepare`, "a lock whose group is still alive is ended first (the same tree kill)" (design-spec.md:428-431).
  - The lock is stale exactly when the node was killed, because then no one deletes it. By the next bring-up, the recorded `prepare` may have ended and its id been reused: on win32 within minutes, and on any platform after a restart.
  - "Alive" then names another program. `kill(-pgid)` or `taskkill /PID <pid> /T /F` ends that program and its children.
- Evidence:
  - design-spec.md:428-431 (the lock rule);
  - :325 (the tree kill: POSIX `kill(-pid)`, win32 `taskkill /PID <pid> /T /F`);
  - :960 (the design walk row);
  - :953 (a killed node is a supported case).
- Required update: Server files must not kill by a recorded id alone. Either:
  - (a) **The OS holds the lock for the process's life.** The runtime's `prepare` takes an exclusive OS file lock on `ctx.dir/prepare.lock` while it runs (`fcntl.flock` on POSIX, `msvcrt.locking` on win32). The OS releases it when the process ends, however it ends. A second `prepare` that cannot take it waits, or fails with a "preparation already running" error that Provider shows as `preparing`. Nothing is killed. This is an add-only change to the runtime's `prepare` in 0.4.0, and the launcher needs no change; or
  - (b) **The lock proves identity before any kill.** It records the id with the process's start time. Server files kills only when the live process with that id has the same start time; otherwise the lock is stale and is deleted.

  State what a second bring-up does while an earlier `prepare` really is still running (wait, or report `preparing`), and walk MP-007 in the design walk.
- Why proportionate: one rule in the owner that already holds the lock. Option (a) removes the kill path entirely.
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
| 11 | Design Walk | 8 | AR-004 (AR-003 resolved) |

Overall: 9.8/10 (summary only). One category is below the 9.5 bar, so the review fails. Categories 1-10 are re-checked for the AR-003 changes; the rest are carried from ARCH-REV-002.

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
- **A `prepare` tree outlives a killed node.** ARCH-REV-002 listed this as a residual risk. SR-005 added `prepare.lock` for it, and that lock's identity rule is AR-004. I wrote at the time that no supported path reaches it. That was wrong: the design's own "A killed node" row makes the killed node a supported case (MP-007).
- **`nodeName` goes to the extension page by `postMessage(…, '*')`,** as the locale does today. The name is not secret, and the frame is the node's own sandboxed page.
- **The Chinese `ready-here` sample in ui-ux-spec.md:221 reads "on this computer".** The page words it itself ("or on {node}"), so no message is affected.

## Latest Authoritative Result

- Review Decision: Fail.
- Material-Premise Gate: Pass (MP-001 to MP-007 Reachable).
- Score: overall 9.8/10. Below 10: Design Walk 8 (AR-004).
- Notes:
  - AR-001, AR-002, L-001 and AR-003 are resolved and verified. The two-token rule is sound.
  - The one open item is the identity rule of the new `prepare.lock` (AR-004). It is new, so it is not recurring.
