# Solution Revision Record — application-sdk-npm-publishing (autobyteus-45)

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline (Task autobyteus-45) | N/A | N/A | Approved (Solution Designer within the direction; Ryan informed) | BEH-001..BEH-011, REQ-001..REQ-012, AC-001..AC-011 | Requirements approved; architecture design next |
| SR-002 | Mixed | Design gate: DESIGN.md rule 9 | N/A | Approved | Ready for Approval (REQ-013) | REQ-013, DEC-007 | Asked Ryan |
| SR-003 | Mixed | Ryan's DEC-007 decision | N/A | Ready for Approval | Approved; design Ready | REQ-003, REQ-007, REQ-013, AC-007, DEC-007, DEC-008 | Architecture Design Complete, to architecture review |
| SR-004 | Design | ARCH-REV-001 (Fail, Design Impact) | AR-001..AR-005 | Design Ready (SR-003) | Design Ready (revised); requirements Approved (text corrections) | REQ-006, QR-003, AC-005, AC-009, DEC-005, DEC-008 | Revised design back to architecture review |
| SR-005 | Design | ARCH-REV-002 (Fail, Design Impact) | AR-006 | Design Ready (SR-004) | Design Ready (revised) | DEC-008, AC-009, REQ-009 | Back to architecture review |

## Revision Entries

### SR-001 — Outside-repository application authoring: published packages, engine from the AutoByteus installation

- Phase and classification: Requirements, `Initial Baseline`
- Triggering input: Project Task autobyteus-45 and its attached proposal (Task A); investigation 2026-12-02, including the v1.5.14 engine probe
- Triggering finding IDs: N/A
- Prior authoritative requirements/design status: N/A
- Current authoritative requirements/design status: requirements Approved; design not yet created
- IDs affected: all (baseline)
- Scenario-basis changes: SCN-001..SCN-007 established
- Why recorded: first coherent baseline, approved within the Task's direction
- Canonical sections changed: all of `requirements-doc.md`; `investigation-notes.md` created; `follow-ups.md` (FU-001)
- Supplemental artifacts: none
- Product design evidence: N/A
- Intended behavior changed: N/A (baseline). Refinements of the Task's proposal: the standalone host is obtained from the developer's AutoByteus installation (DEC-001); `pack` no longer needs the engine, its engine check stays in `validate` (DEC-002)
- Approval: Solution Designer within the direction (the Task leaves the host, versioning and publishing to the worker); Ryan informed in the Solution Designer's conversation, 2026-12-02
- Behavior-defining supplements: none
- Design/review basis: N/A
- Task-size/risk classification: N/A (before design)
- Handoff: none yet
- Downstream impact: none yet
- Remaining gaps: owner actions (npm org, credential) needed before publishing; RSK-002 (autobyteus-39 overlap)
- Next action: architecture design

### SR-002 — Cross-version engine contract needs a DESIGN.md rule 9 exception

- Phase and classification: Mixed (design investigation found a `Requirement Gap`)
- Triggering input: architecture reading gate, DESIGN.md rule 9; probes of the released v1.5.14 engine (version read, older-engine refusal)
- Triggering finding IDs: N/A (designer's own finding)
- Prior status: requirements Approved (SR-001); design not created
- Current status: requirements `Ready for Approval` for REQ-013 / DEC-007 (REQ-001..REQ-012 stay approved); design `Draft`, paused after the data contract
- IDs affected: REQ-013 (new), DEC-007 (new); REQ-007 depends on DEC-007
- Scenario-basis changes: none
- Why recorded: a published devkit calling the installed AutoByteus engine is a contract between separately released software; DESIGN.md rule 9 forbids that except for named exceptions set by the founder
- Canonical sections changed: requirements (REQ-013, DEC-007, readiness); design-spec created (approval basis, current state, evidence, data contract and validation); investigation notes (architecture findings)
- Supplemental artifacts: none
- Intended behavior changed: Yes (a new compatibility promise, REQ-013)
- Approval impact: REQ-013 needs Ryan; asked in the Solution Designer's conversation, 2026-12-02
- Design/review basis: data contract validated by probes; rest of the design waits
- Task-size/risk classification: N/A (design incomplete)
- Handoff: none
- Remaining gaps: DEC-007; owner actions before publishing
- Next action: wait for Ryan's answer on DEC-007, then complete the design

### SR-003 — Ryan decides DEC-007; requirements approved again; design completed

- Phase and classification: Mixed (`Refinement`)
- Triggering input: Ryan, 2026-12-02, asked for the designer's suggestion, then: "Yeah your suggestion should be reasonable because it's not like sometimes refactor is needed or yeah we want to achieve the best architecture"
- Prior status: requirements `Ready for Approval` (REQ-013); design `Draft` (paused)
- Current status: requirements `Approved`; design `Ready`
- IDs affected: REQ-013 (Ryan's condition added: a deliberate break through a new major devkit version and a raised minimum is allowed when a refactor needs it), DEC-007 (decided by Ryan), REQ-003 (in-repo apps name the repository server explicitly; no repository detection in the published devkit), REQ-007 / AC-007 (refuse below a recorded minimum), DEC-008 (new, minimum rule)
- Intended behavior changed: Yes. REQ-013 approved by Ryan; REQ-003 and REQ-007 refinements are solution details within the direction (Solution Designer; Ryan informed in the design-complete message)
- Canonical sections changed: requirements (status, REQ-003, REQ-007, REQ-013, AC-007, DEC-007, DEC-008, readiness); design-spec completed; DESIGN.md rule 9 third exception written; follow-ups FU-002
- Design/review basis: complete design at SR-003
- Task-size/risk classification: Large / High (see design spec)
- Next action: handoff per rules

### SR-004 — Design revised for ARCH-REV-001

- Phase and classification: Design, `Design Impact`
- Trigger: architecture review ARCH-REV-001 (`design-review-report.md`), findings AR-001 (High), AR-002, AR-005 (Medium), AR-003, AR-004 (Low); all accepted
- Prior status: design Ready (SR-003)
- Current status: design Ready (SR-004); requirements Approved (SR-004 text corrections)
- Changes:
  - AR-001: stop is an IPC `stop` command; the runner's one idempotent `closeOnce()` runs on IPC stop, SIGINT, SIGTERM or disconnect within 10 s; the controller waits 15 s, then force-kills; `closed` event; unexpected-exit rule (before `ready`: failure; after: `start` exits 1, `dev` keeps watching); Ctrl-C and Windows walks added. Measured with the released v1.5.14 executable: IPC stop and process-group SIGINT each ran close once and exited cleanly (investigation notes).
  - AR-002: DEC-008, the release script and RELEASE.md text all say three SDK packages' `src`, with the reason.
  - AR-005: the workflow also runs `verify` only on path-filtered branch pushes (the pre-merge dry run); `workflow_dispatch` dry run after merge; AC-009's verification intent updated.
  - AR-003: R1 is `{kind, location, executable, serverRoot}` (no `source`); DEC-005 text without repository detection; this index completed.
  - AR-004: "engine process" means only the child; the devkit owner is the engine controller (`autobyteus-engine-controller.ts`); terminology and GLOSSARY wording follow.
  - Adopted the reviewer's suggestion: the run request goes over IPC (`run` command, replaces `proceed`), not as argv JSON.
- Intended behavior changed: No (AR-001 restores REQ-006; the rest are text and design corrections). Requirements text corrections by the Solution Designer within the direction; Ryan informed.
- Task-size/risk: Large / High, unchanged
- Next action: back to architecture review

### SR-005 — Minimum check only when releasing (ARCH-REV-002 AR-006)

- Phase and classification: Design, `Design Impact`
- Trigger: ARCH-REV-002, AR-006 (Medium): the branch-push `verify` recomputed the minimum, which cannot exist before an AutoByteus release carries a branch's SDK `src` changes (MP-002: `git tag --contains 8bc8a19c1f -l 'v*'` is empty), so this ticket's own AC-009 run would fail
- Changes: `application-sdk:version` computes and writes the minimum and refuses when no release exists yet; `verify` (every run) checks versions and template ranges; `verify --tag` (tag push only) also checks the tag version and the minimum. Between releases the constant keeps the last written value; initial value `1.5.15-beta.7` (development value, replaced by the first release step). Tests pass their own minimum to the check. Workflow: one `push` key with tags, branches and paths (paths are ignored for tags). Non-blocking: interface parameter renamed `installation`. DEC-008 text aligned.
- Intended behavior changed: No (DEC-008 states when its rule is checked; Solution Designer within the direction; Ryan informed)
- Task-size/risk: Large / High, unchanged
- Next action: back to architecture review

### SR-006 — Terminal close added to the stop rule (code review CRR-001 CR-003)

- Phase and classification: Design, `Design Impact`
- Trigger: code review CRR-001 (`code-review-report.md`, commit feb098e3c2, reviewed code 70ff73b05e), finding CR-003: terminal close (SIGHUP) kills the runner by its default action, so the host's `close()` never runs and its detached Codex app-server survives. REQ-006 and QR-003 name terminal close; the design's stop rule (SR-004, AR-001) listed only IPC stop, SIGINT, SIGTERM and disconnect. Accepted.
- Prior status: design Ready (SR-005), architecture review ARCH-REV-003 Pass
- Current status: design Ready (SR-006); requirements Approved (AC-005 verification text aligned with REQ-006)
- Evidence: Terminal close probe (investigation notes, SR-006): in a real pseudo-terminal, a SIGHUP handler alone is not enough. After hang-up, the first write to the terminal fails with `EIO` and ends the process mid-close, and the host logs through `process.stdout`. SIGHUP can arrive twice.
- Changes (design-spec.md: stop rule, new "Output never ends a stop" and "Terminal close" rules, lifecycle, data-contract validation row, checks-run note, DS-002, DS-006, runner owner and runner spine, reuse table, file map, tests, risk note):
  - SIGHUP is a fifth `closeOnce()` trigger in the runner. The runner keeps the listener until exit and ignores write errors on its stdout/stderr from its start.
  - The devkit's `waitForDevelopmentShutdown` treats SIGHUP like SIGINT/SIGTERM and keeps the SIGHUP listener until exit. Once a shutdown starts, it ignores write errors on the devkit's stdout/stderr, so the wait and force-kill can finish. `development-process-lifetime.ts` moves from Reuse to Modify.
  - Windows: Node emits SIGHUP on console close and Windows ends the process about 10 s later; this fits the runner's 10 s budget (DEC-006: unit tests only).
  - New test: terminal close with the terminal gone. Close runs once and no process is left; a write error during close does not end the runner.
  - AC-005's verification intent adds terminal close.
  - DESIGN.md "Anti-patterns from this repository" gains the case "A stop rule built from the signals the code handles".
- Not changed: R1–R4 data contract; IPC `stop` stays the only graceful stop the controller sends; budgets (runner 10 s, controller 15 s). CR-001, CR-002 and CR-004 are the implementation engineer's Local Fixes.
- Intended behavior changed: No (REQ-006 and QR-003 already require terminal close; Solution Designer within the direction; Ryan informed)
- Task-size/risk: Large / High, unchanged (one more modified devkit file)
- Next action: architecture review of the SR-006 delta (handoff rule for Large/High); then the implementation engineer lands CR-001..CR-004 in one round

