# Design Review Report — codex-client-cleanup-lock (autobyteus-43)

## Review Round Meta

- Upstream Requirements Doc: `/home/autobyteus/workspace/.codex/worktrees/codex-client-cleanup-lock/tickets/in-progress/codex-client-cleanup-lock/requirements-doc.md` (Approved at SR-001; SR-002 changed the Codex CLI contract row and AC-006; unchanged in SR-003)
- Upstream Investigation Notes: `/home/autobyteus/workspace/.codex/worktrees/codex-client-cleanup-lock/tickets/in-progress/codex-client-cleanup-lock/investigation-notes.md` (OBS-010..OBS-013 added)
- Upstream Solution Revision Record: `/home/autobyteus/workspace/.codex/worktrees/codex-client-cleanup-lock/tickets/in-progress/codex-client-cleanup-lock/solution-revision-record.md` (SR-003)
- Reviewed Design Spec: `/home/autobyteus/workspace/.codex/worktrees/codex-client-cleanup-lock/tickets/in-progress/codex-client-cleanup-lock/design-spec.md` (SR-003, Ready)
- Supplemental Task Artifacts Reviewed:
  - SR-001 set: `evidence/incident-timeline.md`, `evidence/manager-lock-probe.log` + probe, real-Codex close logs + probe;
  - added for SR-002: `evidence/codex-stop-forms.log`, `probes/stdin-eof-probe.mjs`, `probes/fake-codex-wrapper.mjs`, `probes/wrapper-form-probe.mjs`;
  - `follow-ups.md`, `handoff-sr002.md`, `handoff-sr003.md`.
- Relevant Solution Revision IDs: `SR-001`, `SR-002`, `SR-003`
- Architecture Review Revision Record: `/home/autobyteus/workspace/.codex/worktrees/codex-client-cleanup-lock/tickets/in-progress/codex-client-cleanup-lock/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-003`
- Current Review Round: `3`
- Trigger: Architecture Design Complete SR-003 (after the ARCH-REV-002 Fail) from `/solution_designer`, 2026-12-01
- Prior Review Round Reviewed: `2` (ARCH-REV-002, Fail: AR-005)
- Latest Authoritative Round: `3`
- Current-State Evidence Basis: branch `codex/codex-client-cleanup-lock` at `7ae8284270`. SR-003 changes only the design spec: DS-003, Ownership Map, Terminology, Bounded Local spine, File Mapping and Risks. Requirements and investigation are unchanged since SR-002. Rounds 1–2 opened:
  - from round 1: the manager, client, thread manager and release scope (unchanged since round 1);
  - `src/utils/process-tree.ts:80-99` (`signalProcessGroups`, `processGroupsInactive`: `kill(-pgid, 0)`, where ESRCH means absent and anything else throws);
  - the new probes and their log;
  - host facts: `/proc/sys/kernel/pid_max` = `99999`; last allocated pid ≈ 22 620 (`/proc/loadavg`); PID 1 = `supervisord`.

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Classification rationale reviewed: unchanged in kind. SR-002 adds a change to how Codex is launched (own process group, new session on POSIX) and stopped (stdin EOF, group/tree kill). That strengthens `High`. `Medium` still holds: the work stays in the same owners, plus a small removal in runtime availability.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: None.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: unchanged from round 1. The SR-002 requirement edits keep the intent:
  - the External Contracts row now names both launch forms, and says the stop and the proof must reach the native app-server;
  - AC-006 adds the forwarding-parent case.
  
  These edits make REQ-003/REQ-004 more precise without new behavior, so the SR-001 approval applies.
- Relevant existing behavior and evidence confirmed:
  - OBS-010/011 (`codex-stop-forms.log`): stdin EOF stops both forms (36 ms / 23 ms); SIGKILL to the wrapper pid leaves the native child alive at the wrapper's `exit`; SIGKILL to the group ends both.
  - The `kill-group` log line shows the native process still alive in the same tick as the wrapper's `exit`. So group-empty has to be polled after `exit`, and the design does poll it every 50 ms.
  - OBS-013's line references for `holdClient` check out against the code read in round 1.
- Scope guardrail confirmed: unchanged.
- Every prospective blocking `Design Impact` finding is traceable: `Yes` (none remain).
- Remaining material ambiguity: None.
- Statements about existing code the design relies on: the `process-tree.ts` semantics match the design's use. SR-003 now names the two client guards and removes them: `closeProcess` returning when `this.process` is null (`codex-app-server-client.ts:98-99`), and the forced SIGKILL skipped when `this.process !== proc` (`:110`).

| Behavior ID | Kind | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Target Outcome / Path / Spine Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | System | Pass | Pass | Pass | Confirmed | — |
| BEH-002 | System | Pass | Pass | Pass (the stop acts on the remembered group whether or not the leader runs; the guards at `:98-99`/`:110` go; client case (d) and manager case (i)) | Confirmed | — |
| BEH-003 | System | Pass | Pass (OBS-010/011) | Pass (`isGone` latches; no signal after; `retiring` pruned at four named points; Windows `taskkill` only while the leader has not exited) | Confirmed | — |
| BEH-004 | User | Pass | Pass | Pass (release scope reads `isGone`; also helped by the AR-005 latch) | Confirmed | — |
| BEH-005 | Operational | Pass | Pass | Pass | Confirmed | — |
| BEH-006 | Contract | Pass | Pass | Pass | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/codex-stop-forms.log` + the three new probes | Pass | Pass (OBS-010/011, design evidence table) | Pass (eof, kill-pid and kill-group for the wrapper; eof for execve) | Pass. The stand-in matches `codex.js:246-272`: inherited stdio, forwards SIGINT/SIGTERM/SIGHUP | Pass | — |
| Round-1 artifacts | Pass | Pass | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | Bug Fix | — |
| Root-cause classification is explicit and evidence-backed | Pass | `Missing Invariant` | — |
| Refactor decision is explicit | Pass | Slot/retiring split | — |
| Refactor decision is supported by the concrete design sections | Pass | — | — |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked Through It, With An Example Per Case? | Checked Against Existing Data And Real Dependencies? | Layers Above Follow It Without Mappings, Recomputed Facts Or Second Copies? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Lifecycle log line | Pass | Pass (lifecycle now ends in `gone` = `client.isGone`, or retired before spawn) | Pass | Pass | Pass | Pass |
| Manager refusal error | Pass | Pass (always names a spawned predecessor's pid now) | Pass | N/A | Pass | Pass |
| Run cleanup refusal | Pass | Pass | Pass | N/A | Pass | Pass |

## Spine Inventory Verdict

| Spine ID | Scope | Spine Is Readable? | Narrative Is Clear? | Facade Vs Governing Owner Is Clear? | Main Domain Subject Naming Is Clear? | One Owner Per Node, In Call Order? | Off-Spine Concerns Stay Off Main Line? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 lease → start | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-001 local: predecessor wait | Bounded local | Pass | Pass (all not-gone retiring generations of the key, oldest first; a never-spawned generation is gone at retirement; re-check before spawn) | N/A | Pass | Pass | Pass | Pass |
| DS-002 unexpected exit | Return/Event | Pass | Pass (the successor's wait stops a not-gone predecessor through its remembered group) | N/A | Pass | Pass | Pass | Pass (N-1 recommended) |
| DS-003 client close | Bounded local | Pass | Pass (latched short-circuit; remembered-group signals; 50 ms group poll after `exit`, latching on the first empty result) | N/A | Pass | Pass | Pass | Pass |
| DS-004 run resume | Primary | Pass | Pass | N/A | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Authoritative Public Entry Point Is Clear? | Internal Owned Mechanisms Stay Internal? | Caller Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Lease | Pass | Pass | Pass | Pass | — |
| `CodexAppServerClient` (`processId`, `isGone`, `close`) | Pass | Pass (process group, stop sequence, `taskkill`) | Pass | Pass | — |

## Dependency Direction / Forbidden Shortcut Verdict

| Owner / Boundary | Allowed Dependencies Are Clear? | Forbidden Shortcuts Are Explicit? | Direction Is Coherent With Ownership? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| callers → manager → client → `utils/process-tree` | Pass | Pass | Pass | Pass | Reuse of the existing POSIX primitives (OBS-012) |
| release scope → thread → client (`isGone`) | Pass | Pass | Pass | Pass | — |

Principle 16: `Pass`.

## Interface Boundary Verdict

| Interface | Subject Is Clear? | Responsibility Is Singular? | Identity Shape Is Explicit? | Generic Boundary Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| Lease | Pass | Pass | Pass | Low | Pass |
| `CodexAppServerClient.isGone` | Pass | Pass | Pass | Low | Pass (latched, monotonic) |
| `AgentRuntimeStrategy.holdClient?(cwd): RuntimeClientHold` | Pass | Pass | Pass | Low | Pass (AR-003 resolved) |

Empty indirection check: `N/A`. The design names an optional `codex-app-server-process-stop.ts` only if the client would exceed 500 lines. It would own the stop sequence, which is a real concern, so it is not empty.

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Capability Area Was Checked? | Reuse / Extension Decision Is Sound? | New Support Piece Is Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Group signal / absence check | Pass (`process-tree.ts`, used by Antigravity) | Pass | N/A | Pass | — |
| Retry failed run cleanup | Pass | Pass | N/A | Pass | — |
| Logging | Pass | Pass | N/A | Pass | — |

## Subsystem / Capability-Area Allocation Verdict

| Subsystem / Capability Area | Ownership Allocation Is Clear? | Reuse / Extend / Create-New Decision Is Sound? | Supports The Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `runtime-management/codex/client` | Pass | Pass | Pass | Pass | — |
| `agent-execution/backends/codex/thread` | Pass | Pass | Pass | Pass | — |
| Runtime availability (`holdClient` removal) | Pass | Pass | Pass | Pass | — |

Kinds and forms: both launch forms (execve and wrapper) on POSIX and Windows are now traced (OBS-010/011; RSK-002 for Windows). The slot-exit forms and lease forms are as in round 1.

## Reusable Owned Structures Verdict

N/A.

## Shared Structure Tightness Verdict

N/A — the generation record is private. `gone` is derived instead of stored, which removes drift between the record and the client. The client's `isGone` now latches (SR-003), so the derived value stays sound.

Derived consumers: `N/A`. Vocabulary (Principle 15): `Pass`. `gone`/`isGone` have one meaning, defined in Terminology. "Predecessors" is now plural and defined.

## File Responsibility Mapping Verdict

| File | Responsibility Is Singular And Clear? | Matches Intended Owner? | Re-Tightened After Extraction? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Manager | Pass | Pass | N/A | Pass | — |
| Client (≤ 470 lines, or the stop sequence split to `codex-app-server-process-stop.ts`) | Pass | Pass | N/A | Pass | — |
| Release scope, thread manager | Pass | Pass | N/A | Pass | — |
| `holdClient` files and test | Pass | Pass | N/A | Pass | AR-003 |
| Tests (manager AR-001 sequence; AC-006 a–c; lost-process file) | Pass | Pass | N/A | Pass | — |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Target Placement Is Clear? | Folder Matches Owning Boundary? | Mixed-Layer Or Over-Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Existing files; one new test file; optional stop file in the client folder | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item / Area | Redundant / Obsolete Piece To Remove Is Named? | Replacement Owner / Structure Is Clear? | Removal / Decommission Scope Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Manager refusal, `closing`, startup race, `close`-only proof, single-pid SIGKILL | Pass | Pass | Pass | Pass | — |
| `holdClient` null path (strategy, interface, service) and the test | Pass | Pass | Pass | Pass | AR-003 resolved |
| Manager unit test asserting the refusal | Pass | Pass | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Wrapper / Dual-Path / Legacy Retention Exists? | Clean-Cut Removal Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| `close` event as the POSIX proof | No (rejected; remains part of the Windows proof only) | Pass | Pass | — |
| Background retry timer | No | Pass | Pass | — |

## Persisted-Data Transition Verdict (When Applicable)

| Area / Stored Subject | Approved Decision | Evidence Sufficient? | Choice Proportionate? | Migration Safety Complete If Required? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| In-memory process state | `Not Affected` | Pass | Pass | N/A | Pass | — |

## Change / Refactor Safety Verdict

| Area | Sequence Is Realistic? | Temporary Seams Are Explicit? | Cleanup / Removal Is Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Client → manager → release scope / `startThread` → `holdClient` removal → probe against the new build | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic / Area | Example Was Needed? | Example Is Present And Clear? | Bad / Avoided Shape Is Explained When Helpful? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Slot vs retiring; predecessors | Yes | Pass | Pass | Pass | — |
| Predecessor wait | Yes | Pass | Pass | Pass | — |
| Gone proof (POSIX) | Yes | Pass (`exited && processGroupsInactive([pgid])`, latched; Terminology states why) | Pass | Pass | AR-005 resolved |
| Run retry | Yes | Pass | Pass | Pass | — |

## Material Premise Validation (Only When Needed)

P-001 (round 1, AR-001): resolved by the predecessor rule. P-002 (AR-004): resolved by the process-group stop and proof. P-003 (AR-002): resolved by the single rule.

### `P-004` — A gone generation's process-group id is reused, and the derived `isGone` turns false again

- Related approved requirement: Preserved Behavior Boundary item 1 (each folder's generation is shared by its runs while alive); REQ-002, REQ-004.
- Relevant behavior ID(s): BEH-002, BEH-003
- Initiating basis kind: `System`
- Trigger and evidence:
  - `isGone` (POSIX) is `exit seen && processGroupsInactive([pid])`. The generation record does not store it; it is derived on every read (design-spec Ownership Map, Terminology, Concrete Examples).
  - The predecessor scan reads `isGone` for every retiring generation of the key at each start: `[...retiring].filter(g => g.key === key && !isGone(g))`.
  - The design does not say when a gone generation leaves `retiring`.
  - Linux will not hand out a pid while it is in use as a pgid, but it will once the group has emptied. On this host `pid_max` is `99999` and pids are at ~22 600. The server spawns constantly: every `ps` call of `readProcessTable`, every command and Codex/Antigravity group. So a pid wraps around in days.
  - Every new Codex app-server is itself a detached group leader. A reused pgid can therefore be another folder's live Codex app-server group.
- Forward path:
  1. G1 (folder A) ends and is gone.
  2. It remains in `retiring` and is never pruned. Or `close()` is called again, and `close()` re-checks `isGone` instead of a latched fact.
  3. Its pid is reused as the pgid of a new group, for example folder B's app-server.
  4. On the next start in folder A, the scan sees G1 as not gone and runs `closeEntry(G1)`. `client.close()` then sends SIGTERM (and after 2 s SIGKILL) to `-pgid`: folder B's app-server and its running commands.
  5. Each later start in A sees G1 as not gone again: it waits, and refuses if the reused group outlives the bound.
- Consequence: another folder's live Codex runs are killed mid-turn, or folder A's starts are refused while it waits on an unrelated group.
- Reachability: `Reachable` (pid wraparound on this host's `pid_max`; long-lived node).
- Review consequence: AR-005 b — resolved in SR-003. Once the group is observed empty, the latch stops any later read or signal. Remaining window: between the group emptying and the first observation of it. N-1 below shortens it.

### `P-005` — An unexpected app-server exit leaves members in its group, and the successor's wait cannot stop them

- Related approved requirement: REQ-002 ("Once the generation's process has exited, new runs in the folder start a new generation"), REQ-004.
- Relevant behavior ID(s): BEH-002
- Initiating basis kind: `System` (SCN-002, the supported edge: Codex app-server crash, kill or OOM).
- Path:
  1. The leader exits on its own. On `close`, the client sets `this.process = null` (`:79-86`) and the manager retires the generation.
  2. Members of its group may outlive it: the native child in the wrapper form, or command processes Codex started in its own group. With a detached group, those processes belong to the app-server group unless they set up their own. OBS-005 shows Codex ends its command children on SIGTERM; it does not show they are ended when the app-server itself is killed.
  3. `isGone` is false, so the successor's wait calls `closeEntry` → `client.close()`.
  4. With the current guards (`closeProcess`: `if (!proc) return`, `:98-99`; the forced SIGKILL skipped when `this.process !== proc`, `:110`), nothing signals the group. The close resolves, `isGone` stays false, the retry does the same, and the start is refused.
  5. This repeats on every attempt until those processes end on their own. That brings back the M2 "folder blocked" symptom.
- Reachability: `Unclear` whether Codex command children stay in the app-server's group after an app-server crash. The design itself names the wrapper-died-native-alive state (DS-002, Guidance) as one the wait must close, which hits this path. Treated as reachable through the design's own stated case.
- Review consequence: AR-005 a — resolved in SR-003 (remembered-group stop; guards removed; client test (d)).

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

- `Pass`

## Findings

No blocking findings. AR-001..AR-005 are resolved (see `architecture-review-revision-record.md` ARCH-REV-002 and ARCH-REV-003).

Recommendation for implementation (no design revision required):

- **N-1 — Start the close of an unexpectedly exited, not-gone generation in `onClose`.**
  - RSK-004 says pgid reuse is ruled out because the client signals only "while the group is proven non-empty or not yet checked after spawn". There is one window the design leaves open:
    1. A generation retires on an unexpected exit while members of its group remain.
    2. If no start happens in that folder and its holders do not release, nobody reads `isGone` until the next start there, possibly days later.
    3. If those members end on their own during that time, the group empties without being observed.
    4. If the pgid is then reused by a new group leader, the next scan's close would signal that group.
  - This needs several unlikely conditions together, so it is not blocking. The fix is small and inside the manager, which drives the sequence:
    - when `onClose` retires a generation whose client is not gone, call `closeEntry` for it right away. Its holders were already told it closed, so nothing depends on it;
    - this latches `isGone` within the client's 5 s bound and ends leftover command processes of a crashed app-server promptly;
    - the later holder releases and the successor's wait then find it gone and pruned.
  - Add it to manager case (i).

## Classification

N/A (Pass).

## Recommended Recipient

Implementation engineer (per handoff rules).

## Residual Risks

- RSK-002: the Windows forced stop (`taskkill /T /F`, only while the leader has not exited) and its proof are unit-tested for their logic only. Accepted. After the leader exits, Windows relies on stdin EOF. An orphan that ignores it gets a refusal that every attempt re-evaluates. Windows always uses the wrapper form, and stdin EOF reaches the native process there too.
- RSK-004: pgid reuse is ruled out after the first observation of an empty group (latch). See N-1 for the window before that observation.
- RSK-003: `detached: true` gives Codex its own session, so terminal signals on a dev server do not reach it. Shutdown closes every generation, and the shutdown sweep covers groups led by descendants.
- The graceful stop now sends SIGTERM to the whole group, so Codex's command children in that group get it directly, as well as through Codex. This is consistent with OBS-005 (Codex ends them anyway).
- `processGroupsInactive` throws on EPERM. Inside the client's `isGone`, keep that a loud failure of the close or start, not a crash of the scan.
- UNK-001, RSK-001 as before.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass` (P-004 and P-005 resolved by SR-003; the narrow remaining window is N-1)
- Notes:
  - SR-003 resolves AR-005 as required: remembered pid/pgid, latched `isGone`, `retiring` pruned at four points, guards removed, tests (i)–(iii) and (d).
  - The Windows-only rule (`taskkill` only while the leader has not exited; afterwards stdin EOF) is sound and recorded under RSK-002.
  - task_size `Medium`, architectural_risk `High` confirmed.
