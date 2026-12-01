# Solution Revision Record — codex-client-cleanup-lock (autobyteus-43)

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Mixed (Requirements + Design) | Initial baseline from Task autobyteus-43 | N/A | N/A | Requirements Approved; Design Ready | BEH-001..006, REQ-001..007, AC-001..009, DEC-001..005 | Architecture Design Complete; Medium / High |
| SR-002 | Design | ARCH-REV-001 Fail (Design Impact) | AR-001..AR-004 | Requirements Approved; Design Ready (SR-001) | Requirements Approved (intent unchanged); Design Ready (SR-002) | BEH-003 (stop/proof), REQ-004, AC-006 text, External Contracts row | Architecture Design Complete; Medium / High; re-review |
| SR-003 | Design | ARCH-REV-002 Fail (Design Impact) | AR-005 | Design Ready (SR-002) | Requirements Approved (intent unchanged); Design Ready (SR-003) | BEH-002, BEH-003 stop/proof mechanics | Architecture Design Complete; Medium / High; re-review |

## Revision Entries

### SR-001 — Codex generations never lock a folder; a run whose process died can be resumed

- Phase and classification: `Initial Baseline`
- Trigger: Task autobyteus-43 from `/project_task_manager`; the user, 2026-12-01 (Task description and comment).
- Triggering finding IDs: N/A.
- Prior status: N/A.
- Current status: `requirements-doc.md` Approved; `design-spec.md` Ready.
- Affected IDs: BEH-001..006, REQ-001..007, AC-001..009, SCN-001..005, DEC-001..005, QR-001..002.
- Why recorded: first coherent package.
- Sections changed: all (created).
- Supplements: `evidence/incident-timeline.md`, `probes/manager-lock-probe.mjs` + `evidence/manager-lock-probe.log`, `probes/close-probe.mjs` + `evidence/real-codex-close-*.log`.
- Product design evidence: N/A.
- Intended behavior changed: `Yes` (new baseline).
- Approval impact: approved by the Solution Designer within the Task's direction (no `Needs user` decision); the user was informed in the Solution Designer's conversation on 2026-12-01. The message covered: wait instead of refuse; retire a dead generation; exit proof with a forced kill; actionable, retried last-resort refusal; resume of a run whose process died; logging.
- Supplement approvals: None.
- Design/review basis invalidated: N/A.
- Classification: `Medium` / `High` (lifecycle ownership and concurrency of a shared per-folder process).
- Handoff: `handoff-sr001.md`.
- Downstream impact: first review basis.
- Remaining gaps: UNK-001 (the exact 2026-12-01 path is not determinable from logs), RSK-001; FU-001, FU-002.
- Next action: route per handoff rules.

### SR-002 — Predecessors = every not-gone retired generation; stop and prove gone in both Codex launch forms; dead holdClient null path removed

- Phase and classification: `Design Impact`
- Trigger: `design-review-report.md` ARCH-REV-001 (Fail), 2026-12-01.
- Finding IDs: AR-001 (predecessor could be a never-spawned generation), AR-002 (two rules for error-retired predecessors), AR-003 (dead `holdClient` null path), AR-004 (wrapper launch form: SIGKILL and exit proof miss the native app-server).
- Prior status: requirements Approved; design Ready (SR-001), reviewed Fail.
- Current status: requirements Approved (intent unchanged); design Ready (SR-002).
- Affected IDs: BEH-003 stop/proof mechanics; REQ-004; AC-006 (now covers the forwarding-parent form); External Contracts Codex CLI row. No REQ added or removed.
- Evidence added: OBS-010 (stdin EOF stops the app-server, 36 ms), OBS-011 (wrapper form: SIGKILL to the wrapper leaves the native child; group SIGKILL ends both; stdin EOF ends both), OBS-012 (reuse `src/utils/process-tree.ts`; the shutdown sweep covers descendant groups), OBS-013 (only Codex implements `holdClient`). Probes `stdin-eof-probe.mjs`, `fake-codex-wrapper.mjs`, `wrapper-form-probe.mjs`; `evidence/codex-stop-forms.log`.
- Design changes:
  - predecessors = all not-gone retiring generations of the key, and a never-spawned generation is gone at retirement (AR-001), with a test for the reviewer's sequence;
  - one rule: the wait closes any not-gone retired predecessor (AR-002);
  - client spawns in its own process group on POSIX; stop = stdin EOF + SIGTERM, force = SIGKILL to the group (POSIX) or `taskkill /T /F` (Windows); `isGone` = exit seen and the group empty (POSIX) or exit plus stdio close (Windows), also used by the release scope (AR-004);
  - removal of the `holdClient` null path and its test rewrite (AR-003).
- Intended behavior changed: `No`.
- Approval impact: none; SR-001 approval (Solution Designer within the direction, user informed) applies. The user is informed of the revision in the Solution Designer's conversation.
- Design/review basis invalidated: SR-001 design for the stop/predecessor mechanics; re-review required.
- Classification: `Medium` / `High` (unchanged).
- Handoff: `handoff-sr002.md`.
- Remaining gaps: UNK-001, RSK-001, RSK-002 (Windows forced stop not runnable here), RSK-003; FU-001, FU-002.
- Next action: route per handoff rules.

### SR-003 — Stop and gone proof keyed on the remembered group, latched; gone generations pruned

- Phase and classification: `Design Impact`
- Trigger: `design-review-report.md` ARCH-REV-002 (Fail), finding AR-005. AR-001..AR-004 resolved per the reviewer.
- Design changes:
  - the client records pid/pgid at spawn; `close()` and the forced step act on the remembered group whether or not the leader still runs (guards `codex-app-server-client.ts:98-99, :110` removed);
  - `isGone` latches: after it is proven, the client never checks or signals that pgid/pid again (pgid reuse, RSK-004);
  - Windows: `taskkill` only while the leader has not exited, since an exited pid may be reused; afterwards it relies on stdin EOF (OBS-011);
  - the manager prunes gone generations from `retiring` at four named points;
  - tests: AR-005 (i)–(iii) and client case (d).
- Intended behavior changed: `No`. Approval impact: none (SR-001 approval applies; user informed in the Solution Designer's conversation).
- Classification: `Medium` / `High` (unchanged). Handoff: `handoff-sr003.md`.
- Remaining gaps: UNK-001, RSK-001..RSK-004; FU-001, FU-002.
