# API/E2E revision record — runtime-accounts-498

## Revision index
| ID | Trigger | Upstream | Prior | Result |
|---|---|---|---|---|
| API-REV-001 | Code Reviewer, code-review-report.md CRR-006 round 6 | SR-009–012, ARCH-REV-007–009, IR-006–008 | N/A | Fail, 79.1% |
| API-REV-002 | Code Reviewer, code-review-report.md CRR-010 | SR-013–016, IR-009–011, CRR-007–010 | Fail, 79.1% | Pass, 96.4% |
| API-REV-003 | Code Reviewer, api-e2e-test-review-report.md CRR-011, CR-017 | unchanged | Pass, 96.4% | Pass, 96.4% |
| API-REV-004 | Delivery DR-001 and the user: the check on real accounts (DEC-009) | unchanged | Pass, 96.4% | Fail, 93.1% |
| API-REV-005 | Code Reviewer, code-review-report.md CRR-014 | SR-018, IR-012 | Fail, 93.1% | Pass, 96.7% |

### API-REV-001 — Switch ends the application's binding

- First completed validation. Earlier CRR-003 work paused for merge; redesign superseded that checkpoint. Large / High, reviewed. CR-012 led to independent API-05a beyond the service stub.
- Updated runtime-management GraphQL, harness, fake CLI, API-20 and Settings probe; added account-failure-cases. See api-e2e-execution-coverage-report.md, Durable coverage changed and Cases. Replaced label, hints and old auth assertions after base 4f85e08da4. Reused IMP-17–24 only in scope. API-01–12 include real node PTYs/WS, Linux, two-node Chrome, fenced Grok 2, local Codex/Claude responders and clean unsigned Electron build. Exact invocations in evidence.
- Prior failure resolution: None. See api-e2e-coverage-investigation.md for planned deltas and api-e2e-test-progress.md for execution.
- Current result Fail (79.1%, prior N/A). API-05a, UC-004, AC-005: BINDING_ENDED on accepted input; next command 500. Preliminary Design Impact, Solution Designer if confirmed by focused Code Review. First rerun: API-05a with 011, 010 and 000, checking subscription and status, not just thread ID.
- Remaining: pending reviewed Grok SR-013 / DEC-010, lifecycle rework, AC-014/015, production phone. DEC-004 agy tool/reply unverified. No live credentials. DEC-009 and ASM-001–003 still open. No release.

### API-REV-002 — Switch stops the agents, and each goes on from its work journal

- Trigger: CRR-010, source `e3f06aca87` (IR-011). API/E2E was on hold from CRR-009 (SR-015). IR-010's results from before the hold are kept only where that code did not change.
- Why: SR-015 and SR-016 replaced what API-REV-001 tested after a Switch: shared history, the same provider conversation and "finishes first".
- Durable tests (commits `0edbcd79ee`, `4e76a2be57`): four suites added (every runtime, an Org's agents, a restart, the first sign-in); the application suite covers four runtimes; the Settings probe switches while an agent works; the stand-in keeps Grok and Antigravity conversations by account. No removal.
- Cases: 05a and 05b run again with the new expectations; 05c, 05d, 05e, 03h, 09w, 12s new; 10c, 10k, 10g1, 10g2 rewritten as one journey with the real programs; 02r repeats 02, 03, 04 and 11; 06 and 07 again.
- New ways of testing: `API-10-run.sh` puts all real programs behind one fence. Linux is a clean install and build of the commit, then the suites without network.

#### Prior failure resolution

| Prior case | Classification then | Now | Proved by |
|---|---|---|---|
| API-05a: the application's binding ended at the first message after a Switch | Design Impact | Resolved by SR-014 and IR-010, kept by IR-011 | 05a (011, 010, 000), 05b (16 cases) |

- Updated: the investigation's resumed plan, the whole report, the progress log, `follow-ups.md` (FU-009).
- Result: **Pass, 96.4%** (before: Fail, 79.1%). No open failure.
- Remaining: the user's check on real accounts (DEC-009, ASM-001); the real Antigravity program (DEC-004, accepted risk); Windows, Intel and signing in the pipeline.

### API-REV-003 — The restart test keeps to this machine

- Trigger: CR-017, Local Fix. Confirmed with a recorder that refuses each outside connection: the built server asked Codex's, Claude's and Antigravity's update servers, and also the list of extensions on GitHub and, through Prisma, `checkpoint.prisma.io`. It did not ask x.ai.
- Change: `0127a5a8f2`, the restart test only. The Settings probe's stand-in answers inside the built server; Prisma's check is off; the list of extensions is at a closed local port; `recheck()` waits for the readings, and the newest versions are asserted.
- Proof: `evidence/API-05e-no-outside-call.txt`. No request leaves the built server or a program it starts. The other five switch suites were run with the recorder too: no vendor call.
- Corrected statements: the header of the test, E1 and 05e in the report, the headers of `API-05-switch-suites.txt` and `API-12s-linux.txt`.
- Not run again: Linux (API-12s ran the test before this change, without a network).
- New follow-up: FU-010, the same Prisma check in the shared test setup and at each server start.
- Result: **Pass, 96.4%**, unchanged. Remaining: as in API-REV-002.

### API-REV-004 — Real accounts: three runtimes pass, Claude's hand-over says something wrong

- Trigger: DR-001. The user asked for the test app, signed in a second account for all four runtimes, and asked the engineer to do the rest of the check, Switch and Remove included.
- Result: **Fail, 93.1%** (before: Pass, 96.4%). API-13k, AC-005 and AC-006: a Claude command stopped by a Switch is handed over as "rejected by the user" (6 of 6), and 4 of 6 agents then don't go on. Preliminary Local Fix, Implementation Engineer; to Code Review for the origin.
- Pass: Codex, Grok and Antigravity, steps 1 to 6. This settles ASM-001 for them and the risk of DEC-004 (real Antigravity).
- Corrected: FU-009, which I had rated as a display matter outside the ticket. Its journal part belongs to this ticket.
- FU-011 (a chat's model that the other account does not offer is named only at the next message) was withdrawn the same day: the user confirmed the error as the expected behavior.
- Durable tests: none changed. Next round first: the stand-in's answer to a stopped tool, the assertion in 05c, 13k and Claude's Remove on the real accounts.

### API-REV-005 — Real Claude goes on after a Switch

- Trigger: CRR-014, source `8ea9e3270e` (IR-012). A stopped Claude command reads `interrupted`, and every hand-over says that an interrupted step was not refused.
- Durable tests, commit `e6334366a8`, four files: the stand-in Claude answers a stopped tool in the real program's words; 05c reads the journal line; the sentence is asserted on every hand-over, also after a lost session and a changed runtime. No removal.
- Real accounts again, on a new packaged build. The computer had restarted and the first instance's temporary data was gone, so the user signed in all four second accounts once more. The new instance had a data folder outside the temporary folder.

#### Prior failure resolution

| Prior case | Classification then | Now | Proved by |
|---|---|---|---|
| API-13k: a Claude command stopped by a Switch was handed over as "rejected by the user" | Local Fix | Resolved by IR-012 | 13k on real accounts: 6 of 6 `interrupted`, 6 of 6 went on (before: 0 and 2); 05c, red without the fix |

- Also: Claude's Remove (13s6k), and steps 1 to 6 again for Codex, Grok and Antigravity.
- New follow-ups: FU-013 (two cases red on the base too), FU-014 (Antigravity 1.6.2 works in its own folder).
- Result: **Pass, 96.7%** (before: Fail, 93.1%). Remaining: steps 7 and 8 of DEC-009; Windows, Intel and signing in the pipeline.
