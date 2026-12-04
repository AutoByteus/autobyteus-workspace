# Docs Sync Report — small-reds-725-c1 (autobyteus-725 C1, phase C-2: one idle policy for delegated runs and delegated Team runs)

## Scope

- Ticket: `small-reds-725-c1` (Project Task `autobyteus-725`, item C1 = 709; phase C-2 of Round C). Round C's test-only tree was delivered on 2026-12-03 (`tickets/done/small-reds-725-round-c/`, merge `3376bd2f8e`); this package is its product change and closes Round C.
- Classification: `Medium` / `High` (DEC-C4). Architecture review ARCH-REV-001 `Pass`; source review CRR-001 `Pass` (average 9.5); API/E2E `Pass` (API-REV-001, 94.2%); post-API/E2E test-code review CRR-002 `Not Applicable` (API/E2E changed no test code).
- Trigger: the code reviewer's hand-off (CRR-002) to delivery, 2026-12-04.
- Bootstrap base reference: `origin/personal` @ `cfd111ac9a` (beta.10's record).
- Integrated base reference used for docs sync: `origin/personal` @ `cfd111ac9a`: it had not moved since the build began, so the branch was already current and no merge was made.
- Post-integration verification reference: not needed (already current). Delivery's own checks on the committed tree are in `evidence/delivery/`.

## Why Docs Were Updated

- Summary: C1 changes when a delegated run or a delegated Team run is shut down, and two module documents stated the old rules. The old text said the timer arms on every quiet status and, for a Team, that "a later quiet signal re-arms" after a not-quiet fire. Both are now untrue: a second quiet status from the same agent changes nothing, and a not-quiet fire arms one more grace period. One more sentence named a "live-lease release" as an arming signal; delivery checked the base (`cfd111ac9a`): only the two owners ever armed the schedule, and neither read a lease, so that signal was already untrue before C1 and is removed from the rewritten passages.
- Why this should live in long-lived project docs: the policy decides when delegated work disappears from a user's view and when a quiet Team goes offline; the module document is where an engineer looks, and the class comment is where the code is read.

## Long-Lived Docs Reviewed

Include the project's `DESIGN.md`, testing guideline and release guide.

| Doc Path | Why It Was Reviewed | Result (`Updated`/`No change`/`Needs follow-up`) | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | Project document; C1 moves one policy into one owner (Principle 13) | No change | The design is the class's own comment and the module document; DEC-D5's design-case lesson (`docs/design-cases.md`, case 37) is the Solution Designer's, now with two instances from 688 Part B (D5, D6), and C1 itself is a worked example of "one owner of a policy written twice" |
| `TESTING.md` | Project document | Needs follow-up (FU-C1-003; proposals) | C1 itself found no new missing rule: its changed interface (`shutDownIfQuiet`'s answer) was searched by name before delivery (one fake, fixed). Five earlier proposals wait for the founder's one question; the list is consolidated in `follow-ups.md` |
| `RELEASE.md` | Project document | No change | Nothing released; the beta soak waits for the founder's word (DEC-C5) |
| `autobyteus-server-ts/docs/modules/agent_team_execution.md` | Describes `DelegatedTeamIdleShutdown`, `RootTeamRun.shutDownIfQuiet` and the delegated run lifecycle | **Updated** | The Team bullets (arming and the fire) now describe the policy; the lifecycle section's "Idle shutdown" bullet is shortened and a new bullet, "The idle policy of delegated runs", states the rules once |
| `autobyteus-server-ts/docs/modules/antigravity_cli_runtime.md` (line 383) | Said an AGY copy's terminal snapshot "re-arms" the grace period | **Updated** | The sentence now says the snapshot is a background task's end, which arms the grace period (the policy's own rule); AC-004's timing is unchanged (live 60.3 s) |
| `autobyteus-server-ts/docs/modules/standalone_agent_run_root.md` (79, 209), `remote_collaboration.md` (319-325, 445-459), `codex_integration.md` (740-744), `agent_tools.md` (469), `agent_orgs.md`, `agent_communication.md`, `agent_streaming.md`, `docs/design/collaboration_model.md` | Name the idle shutdown | No change | The first four (read in full) say only that a delegated run or Team shuts down one grace period after it is quiet, that a running background task or an approval wait keeps it up, and that the next message restores it; the others (grep lines read) mention the idle shutdown in passing. All stay true; the live evidence shows the grace period unchanged (60 s) |
| Documents searched with `git grep` for "quiet signal", "re-arm", "arms on", "every quiet", `TaskExecutionIdleShutdownSchedule`, `shutDownIfQuiet` outside `tickets/` | Any other statement of the old rule | No change | The only remaining hits are the new text and the AGY line above |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/agent_team_execution.md` | Rewrite of two passages; one new bullet | The Team idle-shutdown bullets map members' events to the one policy, list the fire's four outcomes and the re-arm on `not_quiet`; the lifecycle section gets "The idle policy of delegated runs" (the rules once); the live-lease arming signal is removed because the code never had it | The old statements ("arms on every quiet status", "a later quiet signal re-arms", the lease) no longer describe the code |
| `autobyteus-server-ts/docs/modules/antigravity_cli_runtime.md` | One sentence | The AGY copy's terminal snapshot is a background task's end, which arms the grace period | "Re-arms" described the old incidental mechanism |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| The idle policy of delegated runs and delegated Team runs | One class owns which signal arms, cancels or re-arms the grace timer; the owners map events and answer each fire with an outcome | `design-spec.md`, `implementation-handoff.md` | `agent_team_execution.md` ("The idle policy of delegated runs"); the class comment in `task-execution-idle-shutdown-schedule.ts` |
| Why the Team's old boolean answer was replaced | `false` meant both "not quiet" and "shutdown not accepted", which cannot drive a re-arm; four outcomes can | `design-spec.md`, `code-review-report.md` | The method's comment in `root-team-run.ts` and the module document |
| `root-team-run.ts` sits at exactly 500 effective lines (the size guard in `tests/architecture`) | The next change to it must split something first | `code-review-report.md`, handoff | Stays a note in `follow-ups.md`'s hand-off and the terminal message |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| The schedule's public `arm` and `cancel`, called by each owner on its own reading of a status | `start`, `observeStatus`, `observeTaskEnded` and `dispose`; `arm` and `cancel` are private | The class comment; `agent_team_execution.md` |
| `RootTeamRun.shutDownIfQuiet(): Promise<boolean>` | `Promise<IdleShutdownFireOutcome>` (`shut_down`, `not_quiet`, `not_applicable`, `failed`) | The method's comment; `agent_team_execution.md` |
| Round C's four `it.fails` rule cases | Plain `it` cases that pass | The two rule files |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: finalize on `origin/personal`, bring the user's checkout up to date, save the record copy, clean up. No release (DEC-C5; the founder's word).
- Notes: `release-notes.md` is written for the beta that will soak this change.
