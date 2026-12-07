# Implementation Revision Record — followups-685 (autobyteus-685)

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-H4 | `/solution_designer`, SR-020 (`4224d6a118`) | IR-H3's Design Impact | `Design-Decided Fix` (Round H) | SR-020 | A tab picked while no run is shown holds for the next scope; the open tracking removed; H-17 committed; B-008 red on the base; B-003, B-008, B-009 Pass on the real stack. Next `/api_e2e_engineer` |
| IR-H3 | `/code_reviewer`, CRR-002 (failure-origin review of Round H) | CR-H-002 | `Local Fix` (Round H), returned as a Design Impact | SR-019, CRR-002 | An open settles at its first scope shown, or another run shown in that scope; X4, X5 and S-H4 durable, red at `79b4426c67`; an open that changes nothing (a click on the selected Team's row) cannot settle inside `useRightSideTabs`. Next `/solution_designer` |
| IR-H2 | `/code_reviewer`, CRR-001 (failure-origin review of Round H) | CR-H-001 | `Local Fix` (Round H) | SR-019, CRR-001 | The open tracked from its token to its scope (the token is cleared at the route push, before the scope); X3 durable, red at `19d57ba0d5`; OBS-H-1 closed; B-008 and B-009 3 of 3. Next `/api_e2e_engineer` |
| IR-H1 | `/solution_designer`, `design-spec.md` Round H (SR-019, `16bb02751e`) | FU-751-04, FU-738-005 | `Initial Baseline` (Round H) | SR-019 | H1: a pick during an open stands (the open by its selection intent; the latest open begun); cause confirmed on the real stack; spec red then green; B-008 Pass. H2: one doc bullet. Next `/api_e2e_engineer` |
| IR-A1 | `/solution_designer`, `design-spec.md` Round A (SR-001, `32d1cfc3de`) | N/A | `Initial Baseline` (Round A) | SR-001 | A-1…A-4 implemented (test code only); every failure under load classified; next `/api_e2e_engineer` |
| IR-B1 | `/solution_designer`, `design-spec.md` Round B (SR-002 `bb75067eb2`; SR-005 `c49e1ffd72`) | B-1 findings: the Org delete defect, §5.3 vs the 461 model (both decided in SR-005) | `Initial Baseline` (Round B) | SR-002, SR-005 | B-1…B-4 implemented; B-3 is the one product line; next `/api_e2e_engineer` |
| IR-C1 | `/solution_designer`, `design-spec.md` Round C (SR-003, SR-006, SR-008) | C-3's cause not reproduced (decided in SR-008, option b) | `Initial Baseline` (Round C) | SR-003, SR-006, SR-008 | C-1…C-4 implemented and green; origin/personal 373d9e42cd merged; next `/api_e2e_engineer` |
| IR-D1 | `/solution_designer`, `design-spec.md` Round D1 (SR-004) | N/A | `Initial Baseline` (Round D1) | SR-004 | D1-1…D1-3 implemented; red, then green; MSP-685-1 Pass; next `/api_e2e_engineer` |
| IR-E3-1 | `/solution_designer`, `design-spec.md` Round E3 (SR-018, `3a185a81a3`) | N/A | `Initial Baseline` (Round E3) | SR-018 | E3-1 Remove/Unpair outcome and the revocation step; E3-2 a desktop node's version; next `/api_e2e_engineer` |
| IR-E3 | `/solution_designer`, SR-014 (`cac5eaadd1`): FU-A4 reproduced by API/E2E (API-F03) | E-4 branch 3 withdrawn; E-9 | `Design-Decided Fix` (Round E) | SR-014 | E-9 direct peers without keep-alive (`c4fbff6be3`); the trace: connector 0/24, global fetch 13/24 |
| IR-E2-1 | `/solution_designer`, `design-spec.md` Round E2 (SR-013, `8bd90ed4d4`) | N/A | `Initial Baseline` (Round E2) | SR-013 | base merge `98530a1f99`; E2-1…E2-4; next `/api_e2e_engineer` |
| IR-E2 | `/solution_designer`, SR-012 (`65487dd2bf`): decisions on IR-E1's two findings | E-7, E-8 | `Design-Decided Addition` (Round E) | SR-012 | E-7 one more `ps` read on a timeout; E-8 the proxy without an agent; next `/api_e2e_engineer` |
| IR-E1 | `/solution_designer`, `design-spec.md` Round E (SR-011, `0dbe78f161`) | E-2's named cause seen live (`ps` over 2 s): a new item for the designer | `Initial Baseline` (Round E) | SR-011 | E-1…E-6 implemented; E-4 traced, no product cause (branch 3); next `/api_e2e_engineer` |
| IR-D2 | `/solution_designer`, `design-spec.md` Round D2 (SR-010, `0c2eef3293`) | N/A | `Initial Baseline` (Round D2) | SR-009 (withdrawn), SR-010 | D2-1…D2-3 implemented; red, then green; MSP-124 and MSP-685-2 Pass; next `/api_e2e_engineer` |

## Revision Entries

### IR-A1 — Round A: load-safe and order-correct tests

- Classification: `Initial Baseline` for Round A.
- Current authoritative result:
  - **A-1:** red on base under load, green under load and without burners.
  - **A-2:** RC-50 asserts the product's order, with ties forced.
  - **A-3:** RC-35 is independent, RC-31 records its run early, RC-37 names its precondition, and RC-12 establishes its premise.
  - **A-4:** PRS-01 waits for the trace; red and green with 677's reproduction.
  - The RC file passed 62/62 twice under load; the remaining failures at higher load are classified (FU-A1…A4).
- Approved behavior affected: REQ-A1…A4; AC-A1…A5.
- Implementation delta: `implementation-handoff.md` "Implementation Trace".
- Follow-ups: `follow-ups.md` FU-A1…FU-A4.

### IR-B1 — Round B: the Org-root journeys on CM-3, the Org delete's unit Tasks, and the live Claude suites on the vault

- Classification: `Initial Baseline` for Round B.
- Current authoritative result:
  - **B-1:** the causes of all five journeys are traced (`IMP-B1-00`); the five files pass in full.
  - **B-3:** the Org delete also removes its unit runs' ad-hoc Tasks (red, then green; the journey passes unchanged).
  - **B-4:** §5.3 asserts against the product, with a coverage map.
  - **B-2:** the three live suites pass 22/22 on the test vault; the user's `~/.claude` is untouched.
- Approved behavior affected: REQ-B1…B4; AC-B1…B5.
- Implementation delta: `implementation-handoff.md` "Round B".

### IR-C1 — Round C: the Team open race, the add-node form, the Refresh error, the root frames in the stop log

- Classification: `Initial Baseline` for Round C.
- Current authoritative result:
  - **C-1:** a typed `TeamMountedElsewhereError`; the selecting callers continue on the mounted Team; red on the base, then green.
  - **C-2:** the container layout; NP-C2 before and after; the nodes probe 15/15.
  - **C-3:** SR-008's store change, red on the base, then green. The probe holds the failing route and counts background reads: 0 in every run, so the original trigger is not reproduced.
  - **C-4:** root frames are logged by type and kind only.
  - The merged tree passes typecheck and the whole web suite.
- Approved behavior affected: REQ-C1…C3; AC-C1…C3; C-4.
- Implementation delta: `implementation-handoff.md` "Round C".

### IR-D1 — Round D1: notices on earlier trace pages

- Classification: `Initial Baseline` for Round D1.
- Current authoritative result: the earlier-trace page carries a `notice` visual (server, GraphQL, web fragment); the browse presentation and the feed show it as its own row through the latest feed's component. Unit, GraphQL e2e, browse and feed specs fail on HEAD and pass with the change. `MSP-685-1` shows "New task" on the first page, on the desktop (en and zh-CN) and on the phone.
- Approved behavior affected: REQ-D1; AC-D1.
- Implementation delta: `implementation-handoff.md` "Round D1".

### IR-D2 — Round D2: who wrote a person message in a run another node holds

- Classification: `Initial Baseline` for Round D2.
- Current authoritative result:
  - On a peer run, a marked person message is "You" with this node's picture; an unmarked one is "Owner of node <the run's node>" with the icon. This node's runs are unchanged.
  - The comment and the doc cite `admitsOwner` and RC-35.
  - The specs fail on HEAD and pass with the change.
  - `MSP-685-2` passes on the phone and the desktop, live and after a reload; `MSP-124` is updated to the rule and passes.
  - The whole web suite passes.
- Approved behavior affected: REQ-D2; AC-D2.
- Implementation delta: `implementation-handoff.md` "Round D2".

### IR-E1 — Round E: load-sensitive tests and two product candidates

- Classification: `Initial Baseline` for Round E.
- Current authoritative result:
  - **E-1:** RC-57 reads the 413 without racing its write, and asserts status and code.
  - **E-2:** the Stop names the process table's cause.
  - **E-3:** RC-33 wakes the Team first and asserts it.
  - **E-4:** traced. The product client does not reuse a stale socket; the test proxy does. RC-60 waits for beta on alpha's path; no product change.
  - **E-5:** the live Claude suites skip on a missing key, with the reason.
  - **E-6:** SGD-05/06 (b) is judged on the recorded sequence, proven with mutated recordings.
- **New item:** `ps` exceeded the 2 s limit once, live, at load about 59.
- Approved behavior affected: REQ-E1…E6; AC-E1…E7.
- Implementation delta: `implementation-handoff.md` "Round E".

### IR-E2 — Round E additions: one more `ps` read on a timeout; the proxy without an agent

- Classification: the designer's decisions on IR-E1's findings (SR-012).
- Current authoritative result:
  - **E-7:** the AGY Stop's discovery reads `ps` once more on a timeout only; red, then green.
  - **E-8:** the RC proxy forwards with `agent: false`; FU-A4 is closed as not reproduced.
- Approved behavior affected: REQ-E7, REQ-E8; AC-E8, AC-E9.
- Implementation delta: `implementation-handoff.md` "E-7 and E-8".

### IR-E3 — E-9: direct peer requests without keep-alive (SR-014)

- Classification: a design-decided fix, after API/E2E reproduced FU-A4 with the E-4 trace.
- Current authoritative result:
  - `PeerConnector`'s direct targets use one undici `Agent({ pipelining: 0 })`, closed in `close()`.
  - Spec: red, then green.
  - The trace with the connector: 0 failed of 24 blocked same-port restarts; the global client failed 13 of 24 in the same run.
  - The whole RC file: 61/61.
  - E-4's earlier "not reproduced" is corrected in the trace notes.
- It sits after the base merge, because it needs 661's `PeerConnector`.
- Approved behavior affected: REQ-E4 (its outcome); AC-E10.

### IR-E2-1 — Round E2: tests and docs from autobyteus-661's follow-ups (SR-013)

- Classification: `Initial Baseline` for Round E2.
- **Base merge:** `98530a1f99` (`origin/personal` `fb5ee68322`), and `3890401ff3`, RC-57's signature on node keys.
- Current authoritative result:
  - **E2-1:** the expiry case waits for the removal's final state.
  - **E2-2:** liveness by absolute path; a missing tool fails, named.
  - **E2-3:** cases start from the run list; 661's selection passes, and so does each case alone.
  - **E2-4:** the Private Network paragraph, cited to the program and its pinned Tailscale, plus REQ-014's dated clarification.
- Approved behavior affected: REQ-E2-1…4; AC-E2-1…5.
- Implementation delta: `implementation-handoff.md` "Round E2 (IR-E2-1) and E-9 (IR-E3)".

### IR-E3-1 — Round E3: Remove/Unpair reports what happened; a desktop app's node shows its version (SR-018)

- Classification: `Initial Baseline` for Round E3, the last build round.
- Current authoritative result:
  - **E3-1:** `PEER_NOT_FOUND` on a removal step is done. A failed step and its summary say "refused" with the node's reason, or "could not be reached" for no answer only. The desktop's revocation of this app's credential is awaited and shown as a step with its outcome; the list change stands either way.
  - **E3-2:** an embedded server's node-update route answers the version the desktop already starts it with (`AUTOBYTEUS_RELEASE_VERSION`). C1 only fills its existing field; the web needed no product change.
- Approved behavior affected: REQ-E3-1, REQ-E3-2; AC-E3-1…3.
- Implementation delta: `implementation-handoff.md` "Round E3 (IR-E3-1)".

### IR-H1 — Round H

- Triggering role, report path, and round: the Solution Designer, `design-spec.md` "Round H" (SR-019); Round H.
- Triggering finding IDs: FU-751-04 (H1), FU-738-005 (H2).
- Classification: `Initial Baseline` (Round H).
- Prior authoritative result: N/A for this round.
- Current authoritative result:
  - **H1:** an explicit tab pick made while an open is in progress stands when that open's scope arrives. The open is identified by the run-tree selection's intent token, as the latest open begun. The D-17 rules are unchanged.
  - **H2:** the stale bullet is rewritten to the code.
- Related solution revision IDs: SR-019.
- Related architecture-review, code-review, API/E2E and delivery revision IDs: N/A.
- Why this baseline is recorded: Round H.
- Approved behavior or requirement IDs affected: REQ-H1, REQ-H2.
- Implementation delta:
  - `b1c9836c3c`: the first fix, the spec, probe case B-008, both docs;
  - `19d57ba0d5`: the latest-open rule, after the real stack showed the token cleared at commit.
- Local validation and result: `implementation-handoff.md`, Round H, Checks Run.
- Next recipient or routing: `/api_e2e_engineer`.
- Remaining limitations or risks: the Team case (a Team member click, then a tab at once) is covered by the same rule, but only the Org case was probed.

### IR-H4 — Round H, SR-020: a pick with no run shown holds for the next scope

- Triggering role, report path, and round: the Solution Designer, `design-spec.md` SR-020 (`4224d6a118`); Round H.
- Triggering finding IDs: IR-H3 (Design Impact); CR-H-002.
- Classification: `Design-Decided Fix`.
- Prior authoritative result: IR-H3. An open settled at its first scope shown, but an open that changes nothing never settled (H-17).
- Current authoritative result: a tab picked while the scope key is null stays when the next scope arrives. Any other pick is ordinary, as on the base. No token is read.
- Related solution revision IDs: SR-019, SR-020.
- Related architecture-review, code-review, API/E2E and delivery revision IDs: CRR-002; API/E2E's API-J02 and API-J04.
- Why this implementation revision is recorded: SR-020.
- Approved behavior or requirement IDs affected: REQ-H1 and AC-H1 (the SR-020 wording).
- Implementation delta: `0575203b85`: `useRightSideTabs.ts` (the base plus `pickHeldForNextScope`), its spec, and `docs/chat.md`.
- Local validation and result: `implementation-handoff.md`, "Round H, SR-020 (IR-H4)".

### IR-H3 — Round H, Local Fix CR-H-002 (returned as a Design Impact)

- Triggering role, report path, and round: the code reviewer, `code-review-report.md` CRR-002 (CR-H-002); Round H.
- Triggering finding IDs: CR-H-002 (S-H3, S-H4).
- Classification: `Local Fix`, returned to the Solution Designer as a `Design Impact` for the path the composable cannot settle.
- Prior authoritative result: IR-H2. An open ended only when it was picked and its token cleared, so a stale open captured later picks.
- Current authoritative result: an open settles at the first scope applied after it began, or when another run is shown in the same scope. An open that changes nothing on screen (a click on the selected Team's row) never settles, and a later pick holds through Back (H-17).
- Related solution revision IDs: SR-019.
- Related architecture-review, code-review, API/E2E and delivery revision IDs: CRR-002; API/E2E's API-J02 (X4, X5) and API-J04 (B-010).
- Why this implementation revision is recorded: CR-H-002.
- Approved behavior or requirement IDs affected: REQ-H1 and its "Unchanged" D-17 list.
- Implementation delta: `74465ba2f2`: `useRightSideTabs.ts` (`settleOpen`, `shownRunKey`, `followShownRun`; `openCommitted` removed; the module comment) and the spec (X4, X5, two S-H4 cases, and the interim case with a `null` interim).
- Local validation and result: `implementation-handoff.md`, "Round H, Local Fix CR-H-002". The real stack was not run; it waits for the design decision.

### IR-H2 — Round H, Local Fix CR-H-001

- Triggering role, report path, and round: the code reviewer, `code-review-report.md` CRR-001 (CR-H-001); Round H.
- Triggering finding IDs: CR-H-001; also closes OBS-H-1.
- Classification: `Local Fix`.
- Prior authoritative result: IR-H1. A pick read the live token, which the route push clears before the scope arrives.
- Current authoritative result: the open is tracked from its token to its scope; a pick belongs to the open in progress; the pick is released when another scope applies.
- Related solution revision IDs: SR-019.
- Related architecture-review, code-review, API/E2E and delivery revision IDs: CRR-001; API/E2E's Round H report (X1–X3).
- Why this implementation revision is recorded: CR-H-001.
- Approved behavior or requirement IDs affected: REQ-H1.
- Implementation delta: `79b4426c67`: `useRightSideTabs.ts` (`followOpen`, `openInProgress`, `openCommitted`, `explicitTabOpen`, `pickedScopeKey`, the module comment) and two spec cases.
- Local validation and result: `implementation-handoff.md`, "Round H, Local Fix CR-H-001".
- Next recipient or routing: `/api_e2e_engineer` (the reviewer's rerun plan); B-009 then goes to the code reviewer's test-code review.
- Remaining limitations or risks: the real-stack runs were at low load; the repeated run under load is API/E2E's.
