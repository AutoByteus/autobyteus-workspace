# Architecture Review Revision Record — application-sdk-npm-publishing (autobyteus-45)

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / Architecture Design Complete (SR-003) | SR-001, SR-002, SR-003 | N/A | Fail | AR-001, AR-002, AR-003, AR-004, AR-005 |
| ARCH-REV-002 | Round 2 / revised design (SR-004) | SR-004 | Fail | Fail | AR-001..AR-005 resolved; AR-006 new |
| ARCH-REV-003 | Round 3 / revised design (SR-005) | SR-005 | Fail | Pass | AR-006 resolved |
| ARCH-REV-004 | Round 4 / SR-006 delta for code review CR-003 | SR-006 | Pass | Pass | none |

## Revision Entries

### ARCH-REV-001 — Baseline: engine-process devkit and npm publishing design

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing/tickets/in-progress/application-sdk-npm-publishing/design-review-report.md`
- Review round and trigger: round 1; Solution Designer handoff, 2026-12-02
- Triggering role, report path, and finding IDs: Solution Designer, `handoff.md`; N/A
- Relevant solution revision IDs: SR-001, SR-002, SR-003
- Prior authoritative decision: N/A
- Current authoritative decision: `Fail` (`Design Impact`)
- What changed in the review result or what baseline was established: the behavior basis was confirmed, and the structure passes (data contract first, one engine owner, clean dependency direction, publishing path). Targeted fixes are needed to the runner's stop contract (AR-001), the minimum-version rule vs DEC-008 (AR-002), the pre-merge dry run (AR-005), R1 tightness and stale DEC-005 text (AR-003), and "engine process" naming (AR-004).

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001 (High), AR-002 (Medium), AR-005 (Medium), AR-003 (Low), AR-004 (Low)
- Material classification changes: none; Large / High confirmed
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: DEC-006 (macOS/Windows verified by unit tests only); RSK-002; runner exit after `ready` not described

### ARCH-REV-002 — Round 2: stop contract and naming resolved; branch verify vs minimum

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing/tickets/in-progress/application-sdk-npm-publishing/design-review-report.md`
- Review round and trigger: round 2; Solution Designer revised design SR-004 (branch at `5f9e42e608`)
- Triggering role, report path, and finding IDs: Solution Designer, `solution-revision-record.md` SR-004; AR-001..AR-005
- Relevant solution revision IDs: SR-004
- Prior authoritative decision: `Fail` (ARCH-REV-001)
- Current authoritative decision: `Fail` (`Design Impact`, AR-006 only)
- What changed: all five round-1 findings verified as resolved in the canonical artifacts. One new finding comes from the branch-push dry run added for AR-005: the branch `verify` checks a minimum that cannot exist before a release carries the SDK `src` (MP-002, measured: no `v*` tag contains `8bc8a19c1f`).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (High) | Resolved | SR-004 | Design spec, Data Contract: IPC `stop` command, runner `closeOnce()` on stop/SIGINT/SIGTERM/disconnect (10 s), controller waits 15 s then force-kills and never stops gracefully by signal; `closed` event; Ctrl-C and Windows walks; unexpected-exit rule; DS-002/DS-003/DS-006 corrected; tests listed. Investigation notes: IPC stop and process-group SIGINT measured with the released v1.5.14 executable |
| AR-002 | Open (Medium) | Resolved | SR-004 | DEC-008, the release-script row and the RELEASE.md text all say three SDK packages' `src`, with the reason |
| AR-003 | Open (Low) | Resolved | SR-004 | R1 `{kind, location, executable, serverRoot}`; runner `--kind`; DEC-005 text fixed; SR index complete |
| AR-004 | Open (Low) | Resolved | SR-004 | "Engine process" = the child only; devkit owner `autobyteus-engine-controller.ts`; Terminology updated (parameter-name nit noted) |
| AR-005 | Open (Medium) | Resolved (its new path raised AR-006) | SR-004 | Path-filtered branch `push` runs `verify` only; dispatch after merge; AC-009 intent updated |

- New or remaining finding IDs: AR-006 (Medium, blocking)
- Material classification changes: none; Large / High
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: DEC-006; RSK-002; unenforced RELEASE.md devkit-output rule (accepted)

### ARCH-REV-003 — Round 3: minimum checked only when releasing; Pass

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing/tickets/in-progress/application-sdk-npm-publishing/design-review-report.md`
- Review round and trigger: round 3; Solution Designer revised design SR-005 (branch at `fc9bbd793f`)
- Triggering role, report path, and finding IDs: Solution Designer, `solution-revision-record.md` SR-005; AR-006
- Relevant solution revision IDs: SR-005
- Prior authoritative decision: `Fail` (ARCH-REV-002)
- Current authoritative decision: `Pass`
- What changed: AR-006 verified as resolved in the design spec (release-script row, workflow `verify` step, RELEASE.md content, Change Sequence step 1, Guidance) and in DEC-008. The round-2 nits are fixed. No new findings.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-006 | Open (Medium) | Resolved | SR-005 | `version` computes/writes the minimum and refuses without a carrying release; `verify` (every run) checks versions and ranges only; `verify --tag` (tag only) adds the tag version and the minimum; initial constant `1.5.15-beta.7`, replaced by the first release; tests pass their own minimum; DEC-008 aligned |

- New or remaining finding IDs: none
- Material classification changes: none; Large / High
- Recommended recipient: Implementation Engineer (primary); Solution Designer (informational)
- Remaining risks or uncertainty: DEC-006 (macOS/Windows verified by unit tests only); RSK-002 (autobyteus-39 `config`)

### ARCH-REV-004 — Round 4: terminal close added to the stop rule (SR-006); Pass

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing/tickets/in-progress/application-sdk-npm-publishing/design-review-report.md`
- Review round and trigger: round 4; Solution Designer SR-006 (commit `7464fe3e40`), triggered by code review CRR-001 CR-003
- Triggering role, report path, and finding IDs: code reviewer, `code-review-report.md`, CR-003; Solution Designer, `solution-revision-record.md` SR-006
- Relevant solution revision IDs: SR-006
- Prior authoritative decision: `Pass` (ARCH-REV-003)
- Current authoritative decision: `Pass`
- What changed: the stop rule gains SIGHUP. Both processes keep their SIGHUP listener until exit. The runner ignores stdout/stderr write errors from its start; the devkit ignores them once its stop starts. `development-process-lifetime.ts` is modified. The delta is verified against the code (`FanoutWritable` writes through `process.stdout`; the lifetime helper is shared by three callers) and against the pty probe. Review miss recorded: ARCH-REV-001 traced Ctrl-C and Windows but not terminal close, which REQ-006 names. That rule passed ARCH-REV-001..003 without it.

#### Prior Finding Resolution

None (no open findings at ARCH-REV-003).

- New or remaining finding IDs: none
- Material classification changes: none; Large / High
- Recommended recipient: Implementation Engineer (CR-003 code); Solution Designer (informational)
- Remaining risks or uncertainty: DEC-006 (Windows console close, unit tests only); a devkit write failure before SIGHUP ends the devkit early, while the runner still closes (accepted)
