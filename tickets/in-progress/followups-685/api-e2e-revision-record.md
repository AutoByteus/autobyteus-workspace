# API/E2E Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-A1 | Implementation Engineer, `implementation-handoff.md` IR-A1 (direct), Round A round 1 | SR-001, SR-002, IR-A1 | N/A | Pass / 95% |
| API-REV-B1 | Implementation Engineer, `implementation-handoff.md` IR-B1 (direct), Round B round 1 | SR-002, SR-005, IR-B1 | N/A (new round) | Pass / 95% |
| API-REV-C1 | Implementation Engineer, `implementation-handoff.md` IR-C1 (direct), Round C round 1 | SR-003, SR-006, SR-008, DEC-C2, IR-C1 | N/A (new round) | Pass / 95% |
| API-REV-D1 | Implementation Engineer, `implementation-handoff.md` IR-D1 (direct), Round D1 round 1 | SR-004, IR-D1 | N/A (new round) | Pass / 95% |
| API-REV-D2 | Implementation Engineer, `implementation-handoff.md` IR-D2 (direct), Round D2 round 1 | SR-010, IR-D2 | N/A (new round) | Pass / 95% |
| API-REV-E1 | Implementation Engineer, IR-E1 + E-7/E-8 + IR-E3 (E-9), Round E | SR-011, SR-012, SR-014, IR-E1, IR-E3 | N/A (new round) | Pass / 94% |
| API-REV-E2 | Implementation Engineer, IR-E2-1 and its additions (E2-5, E2-6), Round E2 | SR-013, SR-015, SR-016, SR-017 | N/A (new round) | Pass / 95% |
| API-REV-E3 | Implementation Engineer, IR-E3-1, Round E3 | SR-018 | N/A (new round) | Pass / 95% |
| API-REV-H | Implementation Engineer, IR-H1 (direct), Round H round 1 | SR-019, IR-H1 | N/A (new round) | **Fail** (AC-H1) |
| API-REV-H2 | Implementation Engineer, IR-H2 (CR-H-001 Local Fix), Round H round 2 | SR-019, CRR-001, IR-H2 | Fail (AC-H1) | **Fail** (AC-H1: D-17 regression, X4) |
| API-REV-H3 | Implementation Engineer, IR-H4 (SR-020), Round H round 3 | SR-020, CRR-002, IR-H4 | Fail (AC-H1) | Pass / 95% |
| API-REV-H3a | Code Reviewer, CRR-003 (test-code review): CR-T-001 on B-010 | CRR-003 | Pass / 95% | Pass / 95% (B-010 reworked) |

## Revision Entries

### API-REV-A1 — Round A: each item re-run independently

- Triggering role, report path and round: Implementation Engineer, `implementation-handoff.md` (IR-A1), Round A, head
  `5b0a723b0d`.
- Triggering finding or case IDs: none (baseline).
- Related revision IDs: SR-001, SR-002, IR-A1.
- Coverage decisions or durable test paths changed: none.
- Cases: API-001…004.
- Commands, environment, fixture or broader-validation delta:
  - 677's 600 ms CLI delay as a temporary untracked copy beside the fixture (removed after each run);
  - the base's PRS test file run in place as a temporary copy (removed).

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: execution report (with the Round A coverage investigation), progress log,
  `evidence/api-e2e/`.
- Prior result and confidence: N/A.
- Current result and confidence: `Pass`, 95%.
- New or remaining failure IDs: none; FU-A1…FU-A4 (the implementation's) unchanged.
- Recommended owner: `/delivery_engineer`.
- Remaining risks: heavy-load behavior rests on the implementation's runs.

### API-REV-B1 — Round B: Org-root journeys, the Org delete fix, §5.3 off the old model, live Claude suites on the vault

- Triggering role, report path and round: Implementation Engineer, `implementation-handoff.md` (IR-B1), Round B, head
  `5ea653f641` (code `e470f42603`).
- Triggering finding or case IDs: none (baseline of Round B).
- Related revision IDs: SR-002, SR-005, IR-B1.
- Coverage decisions or durable test paths changed:
  - `autobyteus-server-ts/tests/e2e/projects/collaboration-contract-stories.e2e.test.ts`, §5.3 `sees(ctx, receiver,
    header)`: it reads the named receiver's conversation.
  - Why: O1 and O2, and O6 and O7, send identical headers, so O2's and O7's checks passed on the earlier step's message.
  - Proof: NC-2 passes on the old check with O2 sending nothing, and fails on the new one.
- Cases: API-B01…B06.
- Commands, environment, fixture or broader-validation delta:
  - my own clone;
  - the fix reverted temporarily for red;
  - two synthetic control vaults (`/tmp/api685/vault-badkey`, `/tmp/api685/vault-nokey`);
  - the whole server unit suite and the typecheck.

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: the coverage investigation (Round B), the execution report (Round B), the
  progress log, `evidence/api-e2e/API-B0*`.
- Prior result and confidence: N/A. Current: `Pass`, 95%.
- New or remaining failure IDs: none. OBS-B1, a follow-up candidate: the live Claude suites fail instead of skipping when
  the vault lacks the Anthropic key.
- Recommended owner: `/delivery_engineer`.
- Remaining risks: B-3's Team-unit case is proven at unit level only; the live suites ran once.

### API-REV-C1 — Round C: the Team open race, the add-node form, the Refresh error, root events in the wire log

- Trigger: IR-C1, head `700ed967d8`. Related: SR-003, SR-006, SR-008, DEC-C2.
- Durable test paths changed: none.
- Temporary edits, all reverted: the product files at `1e65bd1989^` for red; a one-line wire-log dump in
  `mobile-shell-probe.mjs` for AC-C4.
- Cases: API-C01…C06, every heavy run at load ≤ 40, `--maxWorkers=2`, one at a time.

#### Prior Failure Resolution

None.

- Current: `Pass`, 95%.
- AC-C1's "about 100" clause is recorded as not run (DEC-C2).
- Follow-up candidate OBS-C1: the stop probe's SGD-05/06 (b) samples at a fixed 300 ms. Its one failure here was that
  race, 3/3 alone and 8/8 on the next full run.
- Recommended owner: `/delivery_engineer`.

### API-REV-D1 — Round D1: notices on earlier trace pages

- Trigger: IR-D1, head `3fabaf9827`. Related: SR-004.
- Durable test paths changed: `autobyteus-web/components/workspace/agent/__tests__/AgentConversationFeed.spec.ts`. One case
  renders a browse page's background-task and "New task" notices through the real notice component (AC-D1's background
  clause). Red/green proven.
- Broader validation: the fresh-start build (`generated/graphql.ts`). It also covers Round B's `typecheck-baseline.json`,
  which my Round B check missed.

#### Prior Failure Resolution

None.

- Current: `Pass`, 95%. Recommended owner: `/delivery_engineer`.

### API-REV-D2 — Round D2: who wrote a person message in a peer run

- Trigger: IR-D2, head `863bc94abd`. Related: SR-010.
- Durable test paths changed: `autobyteus-web/tests/e2e/mobile-person-avatar-cases.mjs` (new case MSP-685-3) and its line in
  `mobile-shell-probe.mjs`. It covers a peer Team member run and the queued step; it is red with D2 undone and green with it.
- New observation: OBS-D2-1, a follow-up candidate. A peer run's `/ws/peer-run` snapshot carries no `input_state`, so its
  queued messages vanish from a reopened or reloaded window.

#### Prior Failure Resolution

None.

- Current: `Pass`, 95%. Recommended owner: `/delivery_engineer`.

### API-REV-E1 — Round E: load-sensitive tests without races, the named `ps` cause, peer requests without keep-alive

- Trigger: IR-E1 (`71851cea6e`), E-7/E-8 (`960a28f887`), E-9 (`c4fbff6be3`). Related: SR-011, SR-012, SR-014.
- Durable test paths changed by me: none.
- Finding during the round: API-F03 reproduced FU-A4 in alpha's own client, 3 of 18 blocked trials. That led to SR-014
  (E-9), which API-F07 proves: 0 of 24.
- New items:
  - BASE-E1, a base failure (the registry-order test's synthetic dates), sent to the Solution Designer and placed in E2
    (SR-015);
  - OBS-E1, strict mode stripped from the integration live suites.

#### Prior Failure Resolution

None.

- Current: `Pass`, 94%. Recommended owner: `/delivery_engineer`.

### API-REV-E2 — Round E2: tests and one docs item from autobyteus-661; the stale registry test; strict live mode

- Trigger: IR-E2-1 (`a6ce3141e1`), E2-5 (`1d7b13c589`), complete at `770cc00f6f`. Related: SR-013, SR-015, SR-016, SR-017.
- Durable test paths changed by me: none.
- Reused checks under the skill's rule: IMP-E2-2-02 (the RC file under the minimal PATH) and IMP-E2-3-01's each-alone runs.
  The code each exercises is unchanged since it ran.

#### Prior Failure Resolution

- **BASE-E1** (Round E: the registry-order test failed on the base). Resolved by E2-5. The whole server unit suite passes,
  9530 tests (API-G07).
- **OBS-E1** (Round E: strict mode stripped). Resolved by E2-6. Strict now fails with the named capability (API-G06).
- Current: `Pass`, 95%. Recommended owner: `/delivery_engineer`.

### API-REV-E3 — Round E3: Remove/Unpair reports what happened; a desktop node's server version

- Trigger: IR-E3-1, `8754accb99`. Related: SR-018.
- Durable test paths changed by me: none.
- Broader validation: the packaged desktop app as an isolated instance with a second node (API-H03). It proves the
  revocation the browser probe cannot reach: B's owner-credential rows went from 1 to 0. It also showed the failed-revocation
  display.
- New: OBS-E3-1, for the Solution Designer. A successful Remove closes without listing its steps (661's design).

#### Prior Failure Resolution

None.

- Current: `Pass`, 95%. Recommended owner: `/delivery_engineer`.

### API-REV-H — Round H: a tab picked during an Org's open; the stale doc bullet

- Trigger: IR-H1, `c63eb934eb` (fix `19d57ba0d5`). Related: SR-019.
- Durable test paths changed by me: `autobyteus-web/tests/e2e/owner-scoped-file-reads-probe.mjs`, new case B-009 (the Team
  case).
- Reused under the skill's rule: the implementer's H-11 (9 spec files, 115/115) and H-12 (web typecheck) at `19d57ba0d5`.
  `c63eb934eb` changes ticket documents only.
- Broader validation: the desktop real stack with an in-page trace (API-I03).
- **Failure (AC-H1).** B-008 failed 3 of 9 under load. The Org open's route update clears the selection intent token about
  10 ms before the Org's scope arrives, and a pick in that gap is lost to the default. X3 is the deterministic spec.
  Classification: Local Fix.
- Observations: OBS-H-1 (a pick is never released; not reachable that I found), OBS-H-2 (Chrome for Testing sends no node
  credential on WebSocket upgrades; use the system Chrome).

#### Prior Failure Resolution

None.

- Current: **Fail**. Recommended owner: `/code_reviewer` (failure-origin review).

### API-REV-H2 — Round H round 2: the open tracked by the composable (CR-H-001)

- Trigger: IR-H2, `577287feed` (fix `79b4426c67`). Related: CRR-001.
- Durable test paths changed by me: none (B-009 from API-REV-H is unchanged).
- Reused: API-I05 (the whole web suite) and API-I06 (the whole phone probe), per the reviewer's plan.

#### Prior Failure Resolution

- **CR-H-001 (the gap): resolved.** A pick forced into the gap holds on the real stack at the fix and is lost at
  `19d57ba0d5` (API-J03 gap-fix / gap-prev). X3 passes. The two new spec cases are red at `19d57ba0d5`.
- **New failure (API-J02 X4/X5, API-J04 B-010).** The open ends only when the user picked during it. Without a pick, the
  open stays "in progress" after its scope applies. A later, ordinary pick is then counted as that open's pick and survives
  a scope change that begins no token. On the real stack, a pick of Artifacts on a Team followed by browser Back to the Org
  keeps Artifacts; the base gives the Org its default (D-17). This contradicts the fix's own rule ("another scope releases
  it and gets its default") and REQ-H1's unchanged D-17. Classification: Local Fix.

- Current: **Fail**. Recommended owner: `/code_reviewer` (failure-origin review).

### API-REV-H3 — Round H round 3: a pick with no run shown holds for the next scope (SR-020)

- Trigger: IR-H4, `34ecd8c636` (code `0575203b85`). Related: SR-020 (the revised REQ-H1, AC-H1), CRR-002.
- Durable test paths changed by me: `autobyteus-web/tests/e2e/owner-scoped-file-reads-probe.mjs`, **new case B-010** (Back to
  the Org gives its default after an ordinary pick). B-009 (API-REV-H) is unchanged.
- Reused: API-I05 (the whole web suite) and API-I06 (the whole phone probe). The change is one flag in one composable.

#### Prior Failure Resolution

- **CR-H-001 (the gap):** still resolved under the new rule. A pick forced into the gap holds, because the scope is null
  there (API-K02 `h4-gap`).
- **CR-H-002 / API-REV-H2's D-17 regression (X4/X5, B-010):** resolved. X4/X5 pass. B-010 gives the Org its default at
  +0.3 s and +3 s, and fails with `79b4426c67`'s composable.

- Current: `Pass`, 95%. Recommended owner: `/code_reviewer`, for the test-code review of B-009 and B-010 that CRR-002 asked for.

### API-REV-H3a — CR-T-001: B-010's timing (test code only)

- Trigger: CRR-003 (`53e3884c3e`), CR-T-001, owned by API/E2E. B-009 needs no change.
- Durable test path changed: `owner-scoped-file-reads-probe.mjs` B-010 only. The product code is unchanged since `34ecd8c636`.
- (a) The preconditions are now observed, not slept:
  - The shown scope is read from the collaboration tab's label ("Org" / "Team"), which comes from the shown target's root
    kind.
  - After the Org opens: "Org" with its default. After the Team member opens: "Team" with its default.
  - Just before Back: "Team" on Artifacts, asserted.
- (b) After Back: a bounded wait (30 s) for "Org", then a bounded wait (10 s) for its default, then the default asserted 3 s
  after the Org is shown. `pickedAt` is gone (`orgShownAt`).
- Rerun (API-K04): at `53e3884c3e` Pass ×2; with `79b4426c67`'s composable **Fail**, at "Back to the Org shows its default".
  The Team was observed shown before the pick in both.

#### Prior Failure Resolution

- **CR-T-001:** resolved, pending the code reviewer's re-review of B-010.
- Current: `Pass`, 95%. Recommended owner: `/code_reviewer` (proportional re-review of B-010).
