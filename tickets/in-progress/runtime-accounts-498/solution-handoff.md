# Solution Handoff: runtime-accounts-498, release decision (2026-12-22)

To: Delivery Engineer. The user decided: **this ticket is released as a beta**, with the merge into `personal` it needs. No stable release. See DEC-011 and QR-003 in `requirements-doc.md`.
- It answers point 2 of "Open before finalization" in `handoff-summary.md`. Point 1: steps 1 to 6 passed on real accounts for all four runtimes (API-REV-005). Steps 7 and 8 are Not Tested; the user is told and may still ask for them.
- Point 3 stays: re-read the providers' terms first (QR-002). If anything now forbids several accounts or the switch, stop and come back to the Solution Designer: the user's condition is that nothing forbidden is shipped.
- All checks of `RELEASE.md` apply. The last state is source review CRR-014 and test-code review CRR-015, both Pass.
- FU-013 and FU-014 are sent to `/project_task_manager` already. The Solution Designer sends the others after `Delivery Completed`.

# Solution Handoff: runtime-accounts-498, SR-018

**A simpler sentence, on the user's word of 2026-12-22. It replaces SR-017.** To: Implementation Engineer. Informed: Code Reviewer.
- Every hand-over message says, after "Long output is shortened.": "An interrupted step in the journal was cut off before it finished; the user did not refuse it."
- SR-017's flag goes (commit `ef1ae92db1`): `account_change:` key, `accountChanged` in the reader and the service, the conditional sentence and their tests.
- Exact rule: `design-spec.md`, DS-004, "The hand-over message explains an interrupted step (SR-018)"; AC-005; section SR-018 of `solution-revision-record.md`.
- CR-018's commit `36049fb2f2` stays. Hand both to source review together.

# Solution Handoff: runtime-accounts-498, SR-016

**What is new since ARCH-REV-012 (Fail, SR-015): SR-016, the answers to AR-024 and AR-025.** Read section SR-016 of `solution-revision-record.md` first, then E-45 in `investigation-notes.md`.
- From: Solution Designer. To: Architecture Reviewer. 2026-12-21. **Architecture Design Complete**, task_size **Large**, architectural_risk **High**. No change of approved behaviour; AC-006 has one sentence more. A pass counts as the user's approval. After a pass: implementation of SR-015 and SR-016 together.
- AR-024: the owner of a start repeats it on the account in use before it posts the waiting message. `runPublished` is gone.
- AR-025: the first reading after a sign-in that finds somebody else also stops the runs started since. `RuntimeAccounts` tells the stopper, whoever made the reading.
- Both suggestions are taken. New beside them: a time limit for the stop, which could hang for ever.
- Changed in `design-spec.md`: "How a sign-in ends", "In memory: the process account", DS-003 to DS-005, ownership, dependencies, interfaces, files, one example, sequence, tradeoffs, risks, three walk rows, tests.
- Tried in a throwaway copy (`evidence/start-during-switch/`): 26 cases pass, your R4 cases among them; the counter-check fails where it should. The patch is evidence, not the implementation.
- Please look hardest at:
  1. The repeated start in the two owners: is any start that carries a message not going through one of them?
  2. The table under "Which run is outdated".
  3. The stop inside the lane (single agent) and inside the activation fence (member): can either wait for something that waits for it?
  4. The time limit, and Codex counting as not stopped.
- Not tried: Grok and Antigravity on this path, an Org's units end to end, Linux, real accounts.
- API/E2E stays stopped until this has passed review, implementation and source review.

The next section is SR-015's, the main change. Where it says that a starting run is judged when it goes live, SR-016 replaces it.

# Solution Handoff: runtime-accounts-498, SR-015

**What is new since ARCH-REV-011 (Pass, SR-014): SR-015, the user's change of direction.** Read section SR-015 of `solution-revision-record.md` first, then E-43 and E-44 in `investigation-notes.md`.
- From: Solution Designer. To: Architecture Reviewer. 2026-12-21. **Architecture Design Complete**, task_size **Large**, architectural_risk **High**. Requirements SR-015: the behaviour is the user's own decision (D-8); a pass of this review counts as his approval of the technical part. After a pass: implementation.
- The change: a switch stops every running agent of that runtime at once. At its next message each continues on the new account in a fresh provider conversation, from its work journal. The same for all four runtimes. Provider conversations are no longer shared between accounts.
- Most of it takes code away. Start with "What SR-015 changes in the built code" in `design-spec.md`.
- Changed in `design-spec.md`: the data contract (settings links; `conversation_account.json`; the switch note), "In memory: the process account", DS-003 to DS-005, DS-007, ownership, dependencies, interfaces, files, removal, examples, sequence, tradeoffs, risks, walk and tests.
- Tried in a throwaway copy (`evidence/handover-at-switch/`): 13 cases pass for a single agent, a Team and applications; one counter-check fails without its rule. The patch is evidence, not the implementation.
- Please look hardest at:
  1. The rule for reopening a conversation, above all "no file means his own sign-in", and that a live run's own reopen doesn't ask.
  2. A run that is starting during Switch: judged when it goes live, instead of Switch waiting for it.
  3. `isOutdated`: only a Switch and an ended sign-in stop runs, not an identity that a reading finds changed.
  4. Whether any other reader of a vendor's own conversation files is missing, besides Antigravity's.
- Not tried: Grok and Antigravity on this path, an Org's units, Linux, real accounts, and the points listed first under "Guidance For Implementation" where the trial differs from the design.
- API/E2E is stopped until SR-015 has passed review, implementation and source review.

The rest of this handoff is that of SR-014. Where it speaks of a move at the next message or at Remove, SR-015 replaces it.

# Solution Handoff: runtime-accounts-498, SR-014

**What is new since ARCH-REV-010 (Pass, SR-013): SR-014, for CR-016 (High).** Section SR-014 of `solution-revision-record.md` and E-42.
- From: Solution Designer. To: Architecture Reviewer. 2026-12-21. **Architecture Design Complete**, task_size **Large**, architectural_risk **High**. Requirements unchanged; by the user's standing rule a pass counts as his approval. After a pass, implementation.
- The gap: a move gives a run id a new `AgentRun`. An Application's binding and its event stream kept the old one, so the binding ended.
- The answer: both follow the run id (`AgentRunManager.followRun`). An end is reported only when the run's transition lane is free and the run is still not live. Remove restores an Application's idle run at once. Stop, idle shutdown and a new subscription wait for a move under way.
- Changed in design-spec.md: DS-005, DS-007, four interface rows, five file rows, one tradeoff, one walk row, two test lines.
- Tried in a throwaway copy: 12 cases pass, 5 counter-checks fail without it (`evidence/application-move/results.txt`; patch, runner and cases beside it).
- Please look hardest at:
  1. Remove restoring the run at once, instead of leaving it ended until its next message.
  2. The end rule: inactive, and still so after one turn of the lane.
  3. Whether any other holder of an `AgentRun` is missing.
- Not tried: Applications' Teams, Claude, Grok and Antigravity here, Linux, real accounts.

The rest of this handoff is that of SR-013.

# Solution Handoff: runtime-accounts-498, SR-013

**What is new since ARCH-REV-009 (Pass, SR-012): SR-013, one correction.** Section SR-013 of `solution-revision-record.md` and E-41.
- Grok 1.x has no `whoami` command and takes the word as a prompt. The design prescribed it for every Grok, and the ticket branch does it.
- Now: `whoami` on 2.x only (`[unified]`); every other version over ACP, `_x.ai/auth/info`, with the existing `runAcpExtensionRequest`.
- Changed in design-spec.md: the pattern table, the identity table, DS-001, one test line, one risk line.
- API/E2E got evidence decision DEC-010 for its Grok checks.

The rest of this handoff is that of SR-012.

# Solution Handoff: runtime-accounts-498, SR-012

**What is new since ARCH-REV-008 (Pass, SR-011): SR-012, a small correction.** Section SR-012 of `solution-revision-record.md` and E-40 hold it all:
- There is no native Windows case: the Windows app runs its server in its own WSL Linux. The user pointed this out; it was checked.
- On Linux node-pty loses unread output when a program ends. The session holds the terminal open until the exit (DS-009; `evidence/terminal-prototype/one-command-session.patch`, `results-linux.txt`).
- Ended but uncollected processes count as gone.
- The browser on Linux is answered; one rare desktop case is accepted (Risks).
- AR-019 and AR-020 are written into the design; the prototype follows.

Implementation was resumed after ARCH-REV-008 and goes on. The rest of this handoff is that of SR-011.


- From: Solution Designer. To: Architecture Reviewer. Date: 2026-12-21.
- Outcome: **Architecture Design Complete**, revised after ARCH-REV-007. task_size **Large**, architectural_risk **High** (rationale: design-spec.md, "Task Size And Architectural Risk").
- Approval: the user approved SR-010 on 2026-12-21. SR-011 changes nothing he decided or sees on the approved page; by his standing rule a pass of this review counts as his approval. A pass is followed by implementation.

## Where

- Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/runtime-accounts-498/tickets/in-progress/runtime-accounts-498`
- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/runtime-accounts-498`, branch `codex/runtime-accounts-498` @ `7c0fa0c126` (the implementation of SR-008). `origin/personal` is not merged yet; the implementation merges it first. Design base: `4f85e08da4`.
- UI/UX specification, unchanged: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/runtime-accounts-redesign-498/ui-ux-spec.md` (`personal` @ `3c327d02`). Live: http://127.0.0.1:4598/settings?section=agent-runtimes

## Your findings

All five are accepted. The table with each resolution and its place is in `solution-revision-record.md`, SR-011. In short:

| Finding | Resolution |
| --- | --- |
| AR-014 | A sign-in revision per account in memory; `isCurrent` replaces `isActive`; the Codex slot key holds it; one rule for the four runtimes |
| AR-015 | No identity id without an identity |
| AR-016 | `accountsMode` with four values; actions and refusals per value |
| AR-017 | `whenEnded()` after all output; `RuntimeSignInTerminal` ends the program's process group; gone, then reading, then sign-out and deletion |
| AR-018 | Disposition recorded |

I went further than your AR-014 in one point: your proposal compares account id and identity id. I use a revision number instead, because it also covers the same account signing in again and an account whose email isn't reported. Rejected alternative: Key Tradeoffs.

## Evidence

- `evidence/terminal-prototype/` (E-37): patch, script, result. Your three cases, plus long output, a child left by an ended program, and a browser-like process that must stay.
- `evidence/data-contract-prototype/accounts-file-walk.mjs` and `.txt` (E-38): 15 cases. Your `first-identity.mjs` run on it names nobody.

## Please look hardest at

1. The sign-in revision: every place where it goes up, late readings, and a Codex lease or reading during a sign-in.
2. The end of the login program: the process group as the meaning of "gone", and the browser on Linux (Risks).
3. The four modes, and `OWN_ONLY` for a file that can't be read.

## Limits and open points

- No real second account was used. ASM-001 and ASM-002 are checked by the user together with the API/E2E engineer before release (DEC-009, steps in requirements-doc.md).
- Not tried: the vendors' login programs against the new end, a real Windows computer, Antigravity accounts on Linux (ASM-003).
- Founder's rules for everything committed: no other product is named; no credential is read, moved, shown or logged; no real email in tests, logs or evidence.
- FU-003 and FU-004 are in follow-ups.md and stay outside this ticket.
