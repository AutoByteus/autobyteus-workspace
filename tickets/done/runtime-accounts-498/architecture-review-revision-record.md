# Architecture Review Revision Record — runtime-accounts-498

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1: Architecture Design Complete (SR-003) | SR-003 | N/A | Fail (Design Impact) | 8.9; 8 (categories 2, 3, 5, 6, 7, 11) | AR-001 to AR-010 |
| ARCH-REV-002 | Round 2: Architecture Design Complete, revised (SR-004) | SR-004 | Fail | Fail (Design Impact) | 9.3; 8 (categories 3, 4, 5, 6) | AR-003, AR-010 (open, changed); AR-011, AR-012 (new); AR-001, 002, 004 to 009 resolved |
| ARCH-REV-003 | Round 3: SR-005 answers ARCH-REV-002 | SR-005 | Fail | Pass | 9.95; 9.5 (category 3) | AR-003, AR-010, AR-011, AR-012 resolved; AR-013 (new, Low) |
| ARCH-REV-004 | Round 4: SR-006 after implementation finding DI-001 | SR-006 | Pass | Pass | 10; 10 | AR-013 resolved; no new findings |
| ARCH-REV-005 | Round 5: SR-007 after implementation findings DI-002, DI-003 | SR-007 | Pass | Pass | 10; 10 | No findings |
| ARCH-REV-006 | Round 6: SR-008 after source review CRR-001 (CR-003, CR-004) | SR-008 | Pass | Pass | 10; 10 | No findings; one non-blocking question (Model Routing) |
| ARCH-REV-007 | Round 7: SR-009 and SR-010 together (base update; accounts by email, sign-in inside the app) | SR-009, SR-010 | Pass | Fail (Design Impact) | 9.2; 8 (categories 2, 3, 7, 11) | AR-014 to AR-017 (new, Medium); AR-018 (new, Low) |
| ARCH-REV-008 | Round 8: SR-011 answers ARCH-REV-007 | SR-011 | Fail | Pass | 9.9; 9.5 (categories 2, 7) | AR-014 to AR-018 resolved; AR-019, AR-020 (new, Low) |
| ARCH-REV-009 | Round 9: SR-012, a small correction (Windows is Linux; the terminal on Linux; AR-019, AR-020) | SR-012 | Pass | Pass | 9.95; 9.5 (category 9) | AR-019, AR-020 resolved; AR-021 (new, Low) |
| ARCH-REV-010 | Round 10: SR-013, one correction (Grok 1.x has no `whoami`) | SR-013 | Pass | Pass | 9.95; 9.5 (category 3) | AR-021 resolved; AR-022 (new, Low) |
| ARCH-REV-011 | Round 11: SR-014 answers CR-016 (an application keeps its agent across an account move) | SR-014 | Pass | Pass | 9.9; 9.5 (categories 3, 6) | AR-022 resolved; AR-023 (new, Low) |
| ARCH-REV-012 | Round 12: SR-015 (Switch stops every agent; each continues on the new account from its work journal) | SR-015 | Pass | Fail (Design Impact) | 9.45; 8 (categories 2, 3, 11) | AR-023 resolved; AR-024, AR-025 (new, Medium) |
| ARCH-REV-013 | Round 13: SR-016 answers ARCH-REV-012 | SR-016 | Fail | Pass | 9.9; 9.5 (categories 3, 9) | AR-024, AR-025 resolved; AR-026, AR-027 (new, Low) |

## Revision Entries

### ARCH-REV-001 — First review of the runtime-accounts design

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/runtime-accounts-498/tickets/in-progress/runtime-accounts-498/design-review-report.md`
- Review round and trigger: round 1, the Solution Designer's "Architecture Design Complete" message of 2026-12-21.
- Triggering role, report path, and finding IDs: Solution Designer, `design-spec.md` (Ready); no prior findings.
- Relevant solution revision IDs: SR-003
- Prior authoritative decision: N/A
- Current authoritative decision: Fail, Design Impact.
- Baseline established:
  - Code @ `37759a4616`; target drift: 25 commits, none in the area.
  - Module graph: repository `scripts/module-cycles/check.mjs` with the planned imports simulated. One new pair (AR-010); no other new pair.
  - Accepted shapes, to keep in later rounds unless new evidence shows a problem:
    - one `RuntimeAccounts` owner with four folder strategies;
    - a move per backend at the next new turn, not a run-level stop;
    - Codex slots keyed by (account, folder), with the autobyteus-43 rule per key;
    - `getRuntimeAccounts()` as a process accessor (precedent `provider-relay-process-access.ts`);
    - the status service as the driver of vendor checks before Use and Remove.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001 to AR-010 (all Medium).
- Material classification changes: none; Large / High confirmed.
- Score change: baseline 8.9.
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty: MP-001 (idle processes of a removed account), ASM-001 to ASM-003 (the founder's real-account checks, Antigravity on Linux).

### ARCH-REV-002 — Second review (SR-004)

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/runtime-accounts-498/tickets/in-progress/runtime-accounts-498/design-review-report.md`
- Review round and trigger: round 2. The Solution Designer's "Architecture Design Complete (revised)" message of 2026-12-21.
- Triggering role, report path, and finding IDs: Solution Designer, `design-spec.md` (SR-004), answering AR-001 to AR-010.
- Relevant solution revision IDs: SR-004.
- Prior authoritative decision: Fail (ARCH-REV-001, 8.9).
- Current authoritative decision: Fail, Design Impact, 9.3.
- Baseline: the code is unchanged (`37759a4616`). The simulation was re-run with the revised imports, 40 edges: four new pairs (AR-010). With the mover's imports type-only, no file-level group is added.
- Accepted shape change: the move is a quiet end followed by a restore by the run's input owner. This replaces the round-1 move per backend, which needed in-backend process code. It is accepted because every run kind already ends a quiet run and restores it this way.

#### Prior Finding Resolution

| Finding | Status | Note |
| --- | --- | --- |
| AR-001 | Resolved | Restore and renewal carry the message for all four runtimes |
| AR-002 | Resolved | There is no in-backend move |
| AR-003 | Open, changed | The new rule treats "unknown" as working for every runtime, and `inspectBackgroundWork` answers only for snapshot runs. My round-1 wording contributed |
| AR-004 | Resolved | `processAccountId()` |
| AR-005 | Resolved | Variables removed per runtime |
| AR-006 | Resolved | `operation.accountId` |
| AR-007 | Resolved | The full path is listed |
| AR-008 | Resolved | One owner of the text; AC-010 reworded |
| AR-009 | Resolved | One account input |
| AR-010 | Open, changed | The `account-folders` pair is gone. The placement of the credential leaf and `antigravity-cli-capability.ts` close two new pairs |

- New finding IDs:
  - AR-011: missed entry points. The application input goes through `AgentRunService.resolveAgentRun`, and the Model Router's live shortcut bypasses the mover.
  - AR-012: Remove ends member runs through the manager instead of their handle.
- Material classification changes: none; Large / High.
- Score change: 8.9 → 9.3.
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty:
  - Concurrent member inputs during a move.
  - The standalone move must run inside the root's gate.
  - ASM-001 to ASM-003.

### ARCH-REV-003 — Third review (SR-005): Pass

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/runtime-accounts-498/tickets/in-progress/runtime-accounts-498/design-review-report.md`
- Review round and trigger: round 3, the Solution Designer's SR-005 message of 2026-12-21.
- Relevant solution revision IDs: SR-005, with SR-003 and SR-004 as the cumulative basis.
- Prior authoritative decision: Fail (ARCH-REV-002, 9.3).
- Current authoritative decision: **Pass**, 9.95.
- Evidence:
  - The code is unchanged (`37759a4616`).
  - The SD's `planned-imports.py` re-run on a fresh clone: 0 new pairs and no review finding.
  - `placeOf` returns null for application- and system-owned runs (`active-collaboration-root-directory.ts:154-159`).
  - The team root's `memberControl` and `materializationGate` (`root-team-run.ts:197, 386-387`).
  - The background view's kinds (`agent-background-task-view.ts:26-30`).

#### Prior Finding Resolution

| Finding | Status | Note |
| --- | --- | --- |
| AR-003 | Resolved | `backgroundWorkOf` decides by kind: `streamed` for event-stream and unsupported runs |
| AR-010 | Resolved | Leaf in its own folder that imports nothing; no imports from the root folder; reproduced 0 pairs |
| AR-011 | Resolved | `resolveInputReadyAgentRun` for runs no root holds; the live-only posts are stated |
| AR-012 | Resolved | Runs end through their owners: `endAgentIfQuiet` in the root's gate, or `endIfQuiet` |

- New finding: AR-013 (Low): DS-005 names `run.backgroundTaskInspectionKind`, which `AgentRun` does not have. Implementation uses the injected `backgroundWorkOf`.
- Material classification changes: none; Large / High.
- Score change: 9.3 → 9.95.
- Recommended recipient: Implementation Engineer, with an informational notification to the Solution Designer.
- Remaining risks:
  - the move in `resolveInputReadyAgentRun` must happen inside the transition lane;
  - concurrent member inputs during a move;
  - `setRuntimeAccounts` before any vendor process, including in tests;
  - ASM-001 to ASM-003.

### ARCH-REV-004 — Fourth review (SR-006, after DI-001): Pass

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/runtime-accounts-498/tickets/in-progress/runtime-accounts-498/design-review-report.md`
- Review round and trigger: round 4. Implementation finding DI-001 (`implementation-handoff.md` IR-001) led to SR-006, re-sent by the Solution Designer on 2026-12-21.
- Relevant solution revision IDs: SR-006, with SR-003 to SR-005 as the cumulative basis.
- Prior authoritative decision: Pass (ARCH-REV-003, 9.95).
- Current authoritative decision: **Pass**, 10.
- Evidence:
  - The branch is at `fd3d09f28c`; its two new commits change only ticket files.
  - IMP-01 output with real codex 0.179.0: it fails without a Default `sessions/` and passes when one exists.
  - `walk.mjs:13` links only a source that exists, which is the cause.
  - E-24c covers SQLite creating a missing database through a link.
- What the earlier rounds missed: I accepted "links, not copies" from the prototype without walking the case where the default store has no conversation store yet. Lesson recorded in my memory.

#### Prior Finding Resolution

| Finding | Status | Note |
| --- | --- | --- |
| AR-001 to AR-012 | Resolved (unchanged) | SR-006 only adds preparation and the Remove check |
| AR-013 | Resolved | The stray sentence is removed |

- New finding IDs: none.
- Material premise: MP-004 (SQLite through the link for `agy`) is gated in implementation and returns to the Solution Designer if it fails.
- Material classification changes: none; Large / High.
- Score change: 9.95 → 10.
- Recommended recipient: Implementation Engineer, with an informational notification to the Solution Designer.
- Remaining risks:
  - Handle `EEXIST` during parallel preparation.
  - Optionally check the stores before ending idle runs at Remove.
  - A vendor-replaced store leaves the account stuck, by approved refusal.
  - The notes carried from round 3.

### ARCH-REV-005 — Fifth review (SR-007, after DI-002 and DI-003): Pass

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/runtime-accounts-498/tickets/in-progress/runtime-accounts-498/design-review-report.md`
- Review round and trigger: round 5. Implementation findings DI-002 and DI-003 (`implementation-handoff.md` IR-002) led to SR-007, which the Solution Designer sent on 2026-12-21.
- Relevant solution revision IDs: SR-007, with SR-003 to SR-006 as the cumulative basis.
- Prior authoritative decision: Pass (ARCH-REV-004, 10).
- Current authoritative decision: **Pass**, 10.
- Evidence:
  - IMP-03 (both wrong resets reproduced);
  - `nodeRuntimeReading.ts:11-61` (matched by runtime and model; 30 s cache);
  - `TurnFailureSegment.vue:118-126`;
  - `available-agent-runtimes-service.ts:151` (one read shared by all callers, no time-based cache);
  - `turn-failure-trace.ts:4-5` (failure records never reach a prompt).
- What earlier rounds missed: I checked that the card names the account but not where its reset comes from. Lesson recorded.

#### Prior Finding Resolution

AR-001 to AR-013 stay resolved; SR-007 changes none of them.

- New finding IDs: none.
- Material classification changes: none; Large / High.
- Score change: 10 → 10.
- Recommended recipient: Implementation Engineer, with an informational notification to the Solution Designer.
- Remaining risks:
  - forced reads cost vendor commands (bounded);
  - one `resetOf` matcher;
  - `account_id` kept out of agent-visible text;
  - the notes carried from earlier rounds.

### ARCH-REV-006 — Sixth review (SR-008, after CRR-001): Pass

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/runtime-accounts-498/tickets/in-progress/runtime-accounts-498/design-review-report.md`
- Review round and trigger: round 6. Source review CRR-001 found CR-003 and CR-004; SR-008 answers them, and the Solution Designer sent it on 2026-12-21.
- Relevant solution revision IDs: SR-008, with SR-003 to SR-007 as the cumulative basis.
- Prior authoritative decision: Pass (ARCH-REV-005, 10).
- Current authoritative decision: **Pass**, 10.
- Code read:
  - `late-usage-limit-classification.ts`;
  - `run-events-composition.ts:50-66`;
  - `usage-limit-detector.ts:22-102`;
  - `switch-proposals.ts:127-129`;
  - `available-agent-runtimes-service.ts:151`.

#### Prior Finding Resolution

AR-001 to AR-013 stay resolved.

- New finding IDs: none.
- Non-blocking question to the Solution Designer: Model Routing reacts to a correctly classified usage limit on an account that is no longer active. The chooser always treats the failed model as blocked. Codex has done this since SR-003; CR-003 extends it to Claude, Grok and Antigravity. A fix would be a Model Routing policy, which the requirements put out of scope, so it goes to a follow-up or an accepted interaction.
- Material classification changes: none; Large / High.
- Score change: 10 → 10.
- Recommended recipient: Implementation Engineer, with an informational notification to the Solution Designer that carries the question.
- Remaining risks:
  - key the shared read in progress by account;
  - stamp the account when the error is created;
  - keep one working rule;
  - the notes carried from earlier rounds.

### ARCH-REV-007 — Seventh review (SR-009 and SR-010): Fail

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/runtime-accounts-498/tickets/in-progress/runtime-accounts-498/design-review-report.md`
- Review round and trigger: round 7. The Solution Designer sent SR-009 and SR-010 together on 2026-12-21, after the user approved SR-010. The earlier SR-009 review was paused without a result.
- Relevant solution revision IDs: SR-009, SR-010, with SR-003 to SR-008 as the cumulative basis.
- Prior authoritative decision: Pass (ARCH-REV-006, 10).
- Current authoritative decision: **Fail**, Design Impact, 9.2.
- Baseline: `origin/personal` @ `4f85e08da4`; branch @ `7c0fa0c126`.
- Evidence: `evidence/architecture-review-007/` (Codex keeps its sign-in while running; the first-identity case; the terminal sessions with one command; the import check on the new base: no new pair).

#### Prior Finding Resolution

AR-001 to AR-013 stay resolved. The round-6 question is recorded as FU-004.

- New finding IDs:
  - AR-014 (Medium): a sign-in with another account does not reach the processes already running on that line.
  - AR-015 (Medium): an identity id made before any identity is known can name a wrong account.
  - AR-016 (Medium): the page's API cannot express a relayed node, a platform without added accounts, or an unreadable accounts file.
  - AR-017 (Medium): the reused terminal sessions neither end the program with its children nor keep its last lines.
  - AR-018 (Low): the import check in the design predates SR-010.
- Material classification changes: none; Large / High.
- Score change: 10 → 9.2, from new content; no earlier part was scored down.
- Recommended recipient: Solution Designer.
- Accepted shapes, to keep: one `accounts.json` with each provider's own identity; Add as a sign-in into an unlisted folder; the terminal owned by the row's operation; the result read from the status command; the unannounced quiet end for a Team member's move.
- Remaining risks: ASM-001 to ASM-003; Windows; the suggestions in the report.

### ARCH-REV-008 — Eighth review (SR-011): Pass

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/runtime-accounts-498/tickets/in-progress/runtime-accounts-498/design-review-report.md`
- Review round and trigger: round 8. The Solution Designer sent SR-011 on 2026-12-21, answering ARCH-REV-007.
- Relevant solution revision IDs: SR-011, with SR-003 to SR-010 as the cumulative basis.
- Prior authoritative decision: Fail (ARCH-REV-007, 9.2).
- Current authoritative decision: **Pass**, 9.9.
- Baseline: unchanged (`4f85e08da4`; branch @ `7c0fa0c126`).
- Evidence: `evidence/architecture-review-008/`. I reran both prototypes and added two cases: a child left behind when the program exits by itself (holds), and an identity that can't be saved (AR-019).

#### Prior Finding Resolution

| Finding | Status | Note |
| --- | --- | --- |
| AR-014 | Resolved | Sign-in revision, `isCurrent`, the Codex slot key |
| AR-015 | Resolved | No id without an identity |
| AR-016 | Resolved | `accountsMode` with four values |
| AR-017 | Resolved | One owner of the program's end; all output delivered |
| AR-018 | Resolved | Disposition recorded |

- New finding IDs: AR-019 (Low): the revision when an identity can't be saved, and a live run whose runtime becomes unreadable. AR-020 (Low): four places with replaced text.
- Material classification changes: none; Large / High.
- Score change: 9.2 → 9.9, from the five resolved findings.
- Recommended recipient: Implementation Engineer, with an informational notification to the Solution Designer.
- Remaining risks: the login programs, Linux and Windows against the new terminal end; ASM-001 to ASM-003.

### ARCH-REV-009 — SR-012: Windows is Linux, and the terminal on Linux

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/runtime-accounts-498/tickets/in-progress/runtime-accounts-498/design-review-report.md`
- Review round and trigger: round 9, the Solution Designer's message on SR-012. Only the difference to SR-011 was reviewed.
- Triggering role, report path, and finding IDs: Solution Designer, `design-spec.md`; AR-019, AR-020.
- Relevant solution revision IDs: SR-012
- Prior authoritative decision: Pass (9.9)
- Current authoritative decision: Pass (9.95)
- Prior finding resolution: AR-019 (revision only after the save, reproduced; the next message to an unreadable runtime is refused) and AR-020 (four places corrected) resolved.
- New: AR-021 (Low): `utils/process-tree.ts` needs one added question about the process state and has no row in the file list.
- Checks: the Windows claim read on the base; the held terminal against node-pty's exit path; the browser through the image's own opener, with the server's `HOME` and an account's; 15 prototype cases. `evidence/architecture-review-009/`.
- Score changes: categories 2 and 7 from 9.5 to 10 (AR-019, AR-020); category 9 from 10 to 9.5 (AR-021).
- Residual: a failed opening of the held side must end the started program; vendors' login programs and a finished sign-in not run.

### ARCH-REV-010 — SR-013: how Grok 1.x says who is signed in

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/runtime-accounts-498/tickets/in-progress/runtime-accounts-498/design-review-report.md`
- Review round and trigger: round 10, the Solution Designer's message on SR-013. Only the difference to SR-012 was reviewed.
- Triggering role, report path, and finding IDs: Solution Designer, `design-spec.md`; AR-021.
- Relevant solution revision IDs: SR-013
- Prior authoritative decision: Pass (9.95)
- Current authoritative decision: Pass (9.95)
- Prior finding resolution: AR-021 resolved in the design's file list and in the branch.
- New: AR-022 (Low): the 1.x email request needs the 15 s limit of the commands beside it when there is no deadline, and the strategy has to read the version text itself.
- Checks: the product's `runAcpExtensionRequest` against the real Grok 1.0.116 with an invented account, with answering, unreachable and hanging servers. `evidence/architecture-review-010/`.
- Missed earlier: ARCH-REV-007 to 009 passed `grok whoami` for every Grok although its evidence named only 2.0.25.
- Score changes: category 9 from 9.5 to 10 (AR-021); category 3 from 10 to 9.5 (AR-022).

### ARCH-REV-011 — SR-014: an application keeps its agent across an account move

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/runtime-accounts-498/tickets/in-progress/runtime-accounts-498/design-review-report.md`
- Review round and trigger: round 11, the Solution Designer's message on SR-014, after the code reviewer's CR-016 (High). Only the difference to SR-013 was reviewed.
- Triggering role, report path, and finding IDs: Solution Designer, `design-spec.md`; Code Reviewer, `code-review-report.md`, CR-016; AR-022.
- Relevant solution revision IDs: SR-014
- Prior authoritative decision: Pass (9.95)
- Current authoritative decision: Pass (9.9)
- Prior finding resolution: AR-022 resolved in DS-001 and in the branch.
- New: AR-023 (Low): one older sentence on Remove, and the import disposition missing from Dependency Rules.
- Checks: four of the designer's twelve cases repeated; two added cases (Stop and Remove at the same moment, seven timings; a message during Remove's restore); every subscriber to an `AgentRun` listed; the import check on the trial change. `evidence/architecture-review-011/`.
- Missed earlier: my walks since ARCH-REV-002 did not ask who still held the replaced `AgentRun`.
- Score changes: category 3 stays 9.5 (AR-022 resolved, AR-023 new); category 6 from 10 to 9.5 (AR-023).

### ARCH-REV-012 — SR-015: Switch stops every running agent, and each continues from its work journal

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/runtime-accounts-498/tickets/in-progress/runtime-accounts-498/design-review-report.md`
- Review round and trigger: round 12, the Solution Designer's message on SR-015, after the user's decision D-8. The whole changed area was reviewed, with the trial change.
- Triggering role, report path, and finding IDs: Solution Designer, `design-spec.md`, `solution-handoff.md`; AR-023.
- Relevant solution revision IDs: SR-015
- Prior authoritative decision: Pass (9.9)
- Current authoritative decision: Fail, Design Impact (9.45)
- Prior finding resolution: AR-023 resolved in both places.
- New:
  - AR-024 (Medium): a message that starts an agent during Switch is lost: refused for a single agent, silently gone for a Team member. An application's agent keeps it.
  - AR-025 (Medium): an input between the end of a sign-in as another person and its reading reopens the first person's conversation, and `isOutdated` leaves that run live.
- Accepted shapes, to keep unless new evidence shows a problem: `conversation_account.json` beside the run, keyed by the conversation's id; "no file means his own sign-in"; a live run's own reopen without the question; the choice written before the stops; stops through each run's owner; an Application's run restored at Switch.
- Checks: the designer's 13 cases repeated, all pass; five added cases; a search for other readers of vendor files (none); the import check on the trial change (0 new pairs, no finding). `evidence/architecture-review-012/`.
- Score changes: category 6 from 9.5 to 10 (AR-023); category 3 from 9.5 to 8 (AR-023 resolved, AR-024 new); category 2 from 10 to 8 (AR-025); category 11 from 10 to 8 (both).

### ARCH-REV-013 — SR-016: the owner of a start repeats it; the first reading after a sign-in counts

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/runtime-accounts-498/tickets/in-progress/runtime-accounts-498/design-review-report.md`
- Review round and trigger: round 13, the Solution Designer's message on SR-016. The difference to SR-015 and what it touches was reviewed.
- Triggering role, report path, and finding IDs: Solution Designer, `design-spec.md`, `solution-handoff.md`; AR-024, AR-025.
- Relevant solution revision IDs: SR-016 (implemented together with SR-015)
- Prior authoritative decision: Fail, Design Impact (9.45)
- Current authoritative decision: Pass (9.9)
- Prior finding resolution: AR-024 and AR-025 resolved, both verified by running the trial change.
- New:
  - AR-026 (Low): a run that couldn't be stopped does not "go on using the old account": it refuses messages, and its output is cut off.
  - AR-027 (Low): the file row of `build-studio-server.ts` still gives the stopper to the run-lifecycle observers.
- Accepted shapes, to keep unless new evidence shows a problem: the start's owner repeats the start before posting; a run that was already live is not asked; one `onOutdated` listener on `RuntimeAccounts`; the 10-second limit, with Codex counted as not stopped.
- Checks: the designer's 26 cases repeated, all pass; added cases for what is left after a failed stop, compared with today's Stop; a search for every place that starts a run; the import check on the trial change (0 new pairs, no finding). `evidence/architecture-review-013/`.
- Score changes: category 2 from 8 to 10 (AR-025); category 11 from 8 to 10 (both); category 3 from 8 to 9.5 (AR-024 resolved, AR-026 new); category 9 from 10 to 9.5 (AR-027).
