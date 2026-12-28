# Handoff: autobyteus-959, after an account switch working agents continue by themselves

- Classification: `Architecture Design Complete`; size `Medium`, architectural risk `High` (it starts agents by itself while others stop, moves the wake used after updates, removes one GraphQL field). Revision **SR-006**, which answers ARCH-REV-003 (AR-005, AR-006); SR-005 answered CRR-002 (CR-002)
- Route: independent architecture review (rule: `architectural_risk=High`), `/architecture_reviewer`
- Task: `autobyteus-959`, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`; asked by `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`)
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/switch-continues-agents-959`, branch `codex/switch-continues-agents-959`, based on `origin/personal` @ `e1f0d68ee4`. SR-003 is implemented and tested there; nothing pushed
- Finalization target: `personal` on `origin`; no release without the user's word
- Ticket folder: `tickets/in-progress/switch-continues-agents-959/`

## What changed in SR-006 (review this)

A person's Stop inside a Team or Org was not respected: the switch started the stopped agent. This held for one stopped member (AR-005) and, found while checking it, also for a whole Team or Org that is stopped and later used again, because the next message clears the row's `terminatedAt`.

- New owner `TurnFailureStops` (`agent-execution/turn-failures/`): at an accepted Stop it writes `stopped_turn_failure.json` `{turnId}` into the folder of each stopped agent that has an open failure. The finder leaves out a failure whose turn is named there. A new turn makes it meaningless, so nothing clears it.
- Callers: `stopTeamRunMember`, `terminateTeamRunAsOwner`, the Org's `terminate`. The stop for an account change does not pass there. Continue and messages do not ask it.
- Proven with a prototype, removed again: E-29, E-30. Not run: Continue on a stopped member, a restart in between (in the test list).
- AR-006: both wording points corrected.
- In the design: Data Contract, DS-003, Ownership Map, Overlap Check, Dependency Rules, Target Mapping, Tests, steps 6 and 7, Key Tradeoffs, Design Walk.

## What changed in SR-005 (found right by ARCH-REV-003)

The case: agents stop at the usage limit, AutoByteus is restarted or updated, then the user switches. An Org's agents did not continue (E2E-02), nor would a member of a Team whose coordinator was idle. The finder looked only into loaded and delegated runs.

1. **Where the finder looks:** in every run the history still has as present, by the same rule that lets a run be started: new `RootHistory` (`stateOf`, `present`). `DelegationIndex.openLocalRuns()` goes again.
2. **An Org is opened before its agent is started** (`RunWaker`; `WakeTarget.org` replaces the implementation's `historyRoot`). Found while proving 1: without it the agents work while their Org's page says "stopped".
3. REQ-005 and AC-006 name the restart now. Approved behavior unchanged.

Proven with a prototype on the built server, removed again: E-25 to E-28. In the design: DS-002, DS-003, Ownership Map, Dependency Rules, Target Mapping, Tests, sequence step 6, Design Walk. New: `docs/design-cases.md` Case 80.

For the same implementation round: CR-001, one sentence in `autobyteus-server-ts/docs/modules/agent_runtimes.md:258`.

After an update, an Org's working agents still do not continue: FU-003, outside this ticket (AC-009).

## Request

The user, 2026-12-26: after an account switch he had to message each stopped agent; they should continue by themselves "in the same way" as after an update, told by a message that names the account change. A comparison with 498: this replaces its "a stopped agent is not continued by itself". The switch still stops at once and hands over from the work journal.

## Approval

Requirements approved by the user (SR-001), including DEC-001: agents that had stopped at the old account's usage limit continue too. SR-002, SR-003, SR-005 and SR-006 changed wording and evidence, and decided one edge case (DEC-005, told to the user). The design needs no approval of its own; the review's Pass counts as it.

## Read

1. `requirements-doc.md`, 2. `design-spec.md`, 3. `investigation-notes.md` (E-10 to E-30), `solution-revision-record.md` as needed.

## The design in short

- One owner, `RuntimeAccountRestart`, stops the runs on another account, answers, then continues those that were working or had stopped at the limit. It replaces `RuntimeAccountRunStopper`.
- The wake after an update becomes its own class, `RunWaker`, used by both.
- One small new file (SR-006). If another message reaches an agent first, the hand-over in it tells the facts (one exception, DEC-005).
- A hand-over carried by a notice now counts as delivered (AR-002).
- Proven with a throwaway prototype on the built server and the stand-in Codex program (E-14).

## Open risks and evidence

- Not verified: a real Codex ends its background terminals at the switch (AC-002). The design does not depend on it.
- Real programs without anybody's accounts: 498's fenced way (`tickets/done/runtime-accounts-498/api-e2e-execution-coverage-report.md`, API-10*).
- DEC-005: after a new sign-in by the same person, a message that comes before the automatic one does not say that background tasks were stopped.
- Follow-ups are in `follow-ups.md`; no prerequisites.

## Standing constraints

- The user's own accounts are not signed in, out or switched without him; his running app, data and keys are not touched. Never read keys from `.env` files or the environment (`TESTING.md`, test vault).
- No email address, screenshot or key in the public repository. No email, organization or account folder in the notice, traces or log (QR-002).
- Rare timing cases are judged by the reality check. One heavy test run at a time, with capped workers.
- Nothing committed names another product as a source.

## Next action

Architecture review of SR-006, round 4; on Pass, implementation as the reviewer's rules say.

## Evidence decision, SR-004 (to API/E2E, 2026-12-26)

- `Evidence Decision`, DEC-006, criteria AC-001 and AC-002 on Antigravity. Decided by the Solution Designer; the user was told.
- Arrange a safe environment: the real `agy` on a local model with a fake key, through a wrapper, behind the fence (E-24 in `investigation-notes.md`).
- If the account launch cannot be tested that way in a reasonable effort: the stand-in proof is accepted; the report names it as the untested scope.
- Requirements and design unchanged; the ticket goes on where it is.
