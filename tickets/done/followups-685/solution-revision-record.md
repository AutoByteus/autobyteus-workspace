# Solution Revision Record

## Revision Index

| Revision ID | Entry Point / Trigger | Prior Result | Current Result | Affected Canonical Artifacts |
| --- | --- | --- | --- | --- |
| SR-018 | Round E3 designed (2026-12-02) | SR-017 | REQ-E3-1, E3-2 and AC-E3-1…3 approved within the direction; design E3-1, E3-2; Medium / Low, direct, last build round. FU-D2-1 stays a 685 item waiting for the founder (the PM's correction) | `requirements-doc.md`, `design-spec.md` |
| SR-017 | The PM's scope check (2026-12-02) | SR-016 | E2-5 refined (a synthetic released list). E2 kept small. The Remove/Unpair false failure and "Server version unknown" form **Round E3** (product, designed next). FU-D2-1 named for the final list | `requirements-doc.md`, `design-spec.md`, `investigation-notes.md` |
| SR-016 | Round E delivery's FU-E1 (2026-12-02) | SR-015 | REQ-E2-6 / AC-E2-7 in Round E2: the test setup lets `AUTOBYTEUS_LIVE_STRICT` through; the helper comment corrected | `requirements-doc.md`, `design-spec.md` |
| SR-015 | API/E2E: a base unit test fails since beta.7 (2026-12-02) | SR-014 | REQ-E2-5 / AC-E2-6 in Round E2: the registry-order test derives its synthetic dates from the newest released entry | `requirements-doc.md`, `design-spec.md` |
| SR-014 | API/E2E reproduces FU-A4 (API-F03) (2026-12-02) | SR-013 | REQ-E4's outcome: direct peer requests without keep-alive, owned by `PeerConnector`; AC-E10. E-4's branch 3 withdrawn. Round E stays Medium / Low | `requirements-doc.md`, `design-spec.md` |
| SR-013 | The PM adds 661 FU-04, FU-11, FU-15 and the Private Network docs item (2026-12-01/02) | SR-012 | Round E2 (REQ-E2-1…4, AC-E2-1…5) approved within the direction; Small / Low, direct, after Round E | `requirements-doc.md`, `design-spec.md` |
| SR-012 | Implementation's Round E findings (2026-12-02) | SR-011 | REQ-E7 (one retry of a timed-out `ps` read in the AGY stop) and REQ-E8 (the RC proxy forwards without keep-alive) added to Round E; FU-A4's product candidate closed as not reproduced | `requirements-doc.md`, `design-spec.md` |
| SR-011 | Round E designed (2026-12-02) | SR-010 | REQ-E1…E6, AC-E1…E7 approved within the direction; design E-1…E-6; Medium / Low, direct, after D2 | `requirements-doc.md`, `design-spec.md` |
| SR-010 | ARCH-REV-001 Fail (AR-001 Requirement Gap; AR-002, AR-003 Design Impact) (2026-12-02) | SR-009 | REQ-D2 re-decided: a web-only label rule resting on the `admitsOwner` invariant; the stored ID, the peer marking and the contract changes withdrawn; Small / Low, direct | `requirements-doc.md`, `design-spec.md` |
| SR-009 | Round D2 contract proven by a two-node prototype (2026-12-02) | SR-008 | REQ-D2 / AC-D2 approved within the direction; design D2 items 1–6; Large / High, architecture review | `requirements-doc.md`, `design-spec.md`, `evidence/investigation/D2-*` |
| SR-008 | Implementation's C-3 report: no background read observed; `read()` clears the error at its start (2026-12-01) | SR-007 | REQ-C3 and AC-C3 refined: the error stays until a read succeeds, not until one starts; one store line changes; the original trigger is recorded as not reproduced. Round C stays Small–Medium / Low, direct | `requirements-doc.md`, `design-spec.md` |
| SR-007 | beta.6 out; the PM makes FU-A1…A4 items (beta.6 FU-008) (2026-12-01) | SR-006 | Round E planned for FU-A1…A4 (trace each by cause; two product candidates) | `investigation-notes.md` |
| SR-006 | The PM adds 684 FU-01 (2026-12-01) | SR-005 | REQ-C4 / AC-C4 / C-4 in Round C (test probe capture); 684 merged, so refresh the base before the next merge | `requirements-doc.md`, `design-spec.md` |
| SR-005 | Implementation's Round B report: a product defect and a model question (2026-12-01) | SR-004 | REQ-B3 (the Org delete removes its unit runs' ad-hoc Tasks) and REQ-B4 (§5.3 leaves the pre-CM-3 461 model, with a coverage map) approved within the direction; design B-3, B-4; still Medium / Low, direct | `requirements-doc.md`, `design-spec.md` |
| SR-004 | Round D split; D1 designed (2026-12-01) | SR-003 | Round D1 (REQ-D1, AC-D1) approved within the direction; design D1-1…D1-3 with an additive web/server contract; Small–Medium / Low, direct, after Round C. D2 (677 FU-002) needs a stored field and a cross-node field: contract and prototype first | `requirements-doc.md`, `design-spec.md` |
| SR-003 | Round C designed (2026-12-01) | SR-002 | Round C (REQ-C1…C3; AC-C1…C3; DEC-C1) approved within the direction; design C-1…C-3; Small–Medium / Low, direct, after Round B | `requirements-doc.md`, `design-spec.md` |
| SR-002 | Round B designed while Round A is implemented (2026-12-01) | SR-001 | Round B (REQ-B1, B2; AC-B1…B3) approved within the direction; design B-1, B-2; Medium / Low, direct, after Round A | `requirements-doc.md`, `design-spec.md` |
| SR-001 | Task autobyteus-685 from `/project_task_manager` (the founder: "Dispatch 685"), 2026-12-01 | N/A | All items verified present on `b835c56f5c`; four rounds planned. Round A (test code) approved and designed: Small / Low, direct | `investigation-notes.md`, `requirements-doc.md`, `design-spec.md` |

## Revision Entries

### SR-001 — Items verified; Round A designed

- **Verification:** every item was checked against the current code. None is fixed, so none is dropped. FU-009 is watch only. R, F and G are the founder's.
- **Rounds:**
  - A: test code;
  - B: test code and test infrastructure;
  - C: small web items;
  - D: web items with rows and notices.
- **Round A:** REQ-A1…A4 and AC-A1…A5, approved within the direction. Design A-1…A-4. Small / Low, direct to `/implementation_engineer`.

### SR-002 — Round B designed

- **677 FU-003:** trace the three untraced causes first, then judge each expectation against the Collaboration Model. A contradicting product answer is reported as a product defect, not hidden.
- **654 FU-006:** TESTING.md's Claude isolation (throwaway `HOME` and `CLAUDE_CONFIG_DIR`, api-key mode, the test vault) and a fixed builder. A duplicate suite may be retired, with its reason recorded.
- **Classification:** Medium / Low, direct.

### SR-003 — Round C designed

- **654 FU-007:** an open that finds its Team mounted by another caller continues on the mounted Team (a typed outcome, one continuation, the existing mounted path), instead of failing.
- **654 FU-005:** the add-node form wraps by card width (a container query, as in `NodeRow.vue`).
- **654 FU-002:** DEC-C1 says any successful read clears the Refresh error, as today. The probe holds its failing route through the persistence window and records the background reads that cleared it under load.
- **Classification:** Small–Medium / Low, direct.

### SR-004 — Round D split; D1 designed

- **D1 (677 FU-001):** the earlier pages get a `notice` visual from the already-stored notice traces. The web browse view renders it with the latest feed's notice component and label rule. The contract addition is additive.
- **D2 (677 FU-002):** recognizing "this node's owner" in a run another node holds needs the posting node's pinned **node ID** (`PeerNode.nodeId`, pinned at pairing). Today the stored mark holds only a name, which is this node's label for the peer and can be renamed or reused.
  - The likely contract: the stored `user` trace gains the posting node's ID next to its name; the run's node tells a requesting peer which messages that peer's own owner posted.
  - This adds a stored field and a cross-node field. Design it data contract first, with a two-node prototype (DESIGN.md rule 13), then send it to architecture review.
  - A mark without an ID (older messages) shows "Owner of node <name>", never "You", so no migration is needed.

### SR-005 — Round B: the Org delete defect included; §5.3 leaves the old model

- **Trigger:** the implementation engineer's B-1 trace.
  - `ad-hoc-task-delegation` "Agent Org root" exposes a product defect: `deleteStoredRun` deletes the unit runs but not their ad-hoc Tasks. That contradicts projects.md § Retention together with CM-3.
  - `collaboration-contract-stories` §5.3 compares with the 461 model, which predates CM-3.
- **Decisions:**
  - **Include the defect** (REQ-B3). It is one line in the existing owner, the documented rule already requires it, and the founder's one-ticket rule applies.
  - **§5.3 is mapped to CM-3 Org journeys** and takes direct assertions where uncovered, instead of revising a done ticket's evidence model (REQ-B4).
  - "Revise the model" was rejected: the model is ticket evidence, its size is unclear, and the Collaboration Model document is the contract.
  - "A separate Task" was rejected: the founder's one-ticket rule.
- **Classification:** Round B stays Medium / Low, direct. Its product change is one best-effort cleanup loop in an existing owner.
- **The founder confirmed REQ-B3** (2026-12-01, his words): "if you permanently deleted the history, it doesn't make any sense that you still keep the temporary task there".

### SR-006 — 684 FU-01 joins Round C

- The stop and send probes' frame capture records `ROOT_EXECUTION_EVENT` frames, by type and event kind only. It is test code and fits Round C's probes.
- autobyteus-684 is merged as `d8df477ad6`; the next round refreshes from `origin/personal` before its handoff.

### SR-007 — FU-A1…A4 become Round E

- Beta v1.5.15-beta.6 is out, and the merge hold is lifted. The PM recorded Round A's four follow-ups as items of this ticket (beta.6 FU-008), so they form Round E instead of being filed. They are designed after Round D1. FU-A2 and FU-A4 may be product causes.

### SR-008 — C-3: the error stays until a read succeeds

- **Evidence:** with the failing route held through the window, 0 background reads in 34 runs at load 166–335, and 654's failure was not reproduced. But `projectTaskStore.ts:117` clears the error when **any** read starts, so the banner hides during every read, failing ones included. That contradicts DEC-C1 ("a **successful** read clears it") and is a plausible cause of the original disappearance: any read that started in the window, for example on a remount, would hide it.
- **Decision:** option (b). The store keeps the error until a read succeeds; a failing read keeps or replaces it. It is a one-line product change in the existing owner, within the direction. Option (a) would leave a known mechanism in place; option (c) adds load runs without a hypothesis worth their cost.
- The original under-load trigger is recorded as not reproduced.
- **Machine load rule** (the PM, 2026-12-01: the founder's Mac at load ~320): no more induced-load runs (burners) in this ticket. Run one heavy suite at a time with capped workers (`--maxWorkers=2`) and one browser probe at a time, and wait while `uptime` shows a load above 40. AC-C3's "under heavy load" part is met by the runs already recorded (load 166–335).

### SR-009 — Round D2: the poster's node ID, proven by a prototype

- **Contract:** the stored `user` trace keeps the posting peer's pinned node ID (`peer_owner_node_id`). The node that holds the run marks `postedByViewer` per requesting peer, and the ID never travels.
- **Prototype:** the whole two-server file passed 62/62 with the patch. Alpha read its own owner's message as `postedByViewer: true` with no ID; beta's owner's message was unmarked. Native ingest, the live observation and a third node are designed but not prototyped.
- "Match the label" was rejected: labels are unique per node but can be renamed or reused, and the Task asked for robust recognition. "Migrate older marks" was rejected: older marks simply never show "You".
- **Classification:** Large / High, so the package goes to `/architecture_reviewer`.
- Process note: the prototype's install and build ran at load 58. My load wait had passed at under 40, but I did not check again before starting; the two-server run started at load 30. From now on I check `vm.loadavg` right before each heavy step.

### SR-010 — Round D2 re-decided after ARCH-REV-001

- **AR-001 (accepted):** only the delegating node can post an owner message into a run or read it (`admitsOwner`, `remote-run-links.ts:151`; RC-35). So a peer-owner mark on a run A reads was always posted by A's owner, a third node can neither post nor read, and the stored ID duplicated the back-link's pinned ID. I missed this invariant: I designed from the label's weakness ("labels can be reused") without tracing who can reach the outlets at all.
- **Decision:** the reviewer's option (a), placed in the web.
  - On a peer run: marked → "You", unmarked → "Owner of node <run's node>".
  - There is no server, wire or contracts change, so AR-002 (the per-agent stream's outlets) and AR-003 (the strict schemas) no longer apply.
  - Older marks are handled correctly by the same rule.
- **Option (b) rejected:** no supported path exists for a different poster.
- **Classification:** Small / Low, direct to `/implementation_engineer`.
- **Design case:** a stored field designed for a case the access rules make impossible (principle: trace the real path, including who can reach it). Recorded in `docs/design-cases.md`, as DESIGN.md directs the Solution Designer.

### SR-011 — Round E designed

- **Items:** FU-A1…A4 (beta.6 FU-008), FU-B1 and FU-C1.
- **Rule for the load-sensitive cases:** remove the race instead of proving behavior under load. This fits the machine-load rule.
- **The two product candidates:**
  - FU-A2 becomes a readable error, with no behavior change;
  - FU-A4 is traced deterministically first. A retry is allowed only once, and only on proof of non-delivery plus the receiver's dedupe; anything more comes back to me.
- **Classification:** Medium / Low, direct.

### SR-012 — Round E: one `ps` retry; the proxy's stale hop

- **E-2's named cause was seen live:** a `ps` stall over 2 s at load about 59 failed a user's Stop, while ten reads afterwards took 23–27 ms. It is transient, so the stop's discovery retries a timed-out read once, with the same limit, within the stop's 5 s deadline (REQ-E7). Raising the limit was rejected: it would slow every real timeout and was not shown to be needed.
- **E-4:** the product's peer client does not reuse stale sockets. The test proxy's keep-alive agent did. The proxy forwards with `agent: false` (REQ-E8). FU-A4's product candidate is closed as not reproduced, with the trace notes as evidence.
- **Classification:** Round E stays Medium / Low, direct. API/E2E validates E-7 and E-8 with the rest.

### SR-013 — Round E2 from autobyteus-661's follow-ups

- **Added by the PM's Task comments:** three test items (the sandbox expiry wait, the two-server liveness helper's `lsof`, and the phone probe's case order) and one docs item (what the Private Network program opens; REQ-014's wording). All are verified present on `origin/personal`.
- **The archived REQ-014** gets a dated clarification line, not a rewrite, so the record stays honest about what was approved and when it was clarified.
- **Classification:** Small / Low, direct, after Round E.

### SR-014 — FU-A4 reproduced; direct peer requests without keep-alive

- **Evidence:** the implementer's trace (12/12, at load 13) said Node's global `fetch` never reused a stale socket. API/E2E's rerun of the same script (load about 30) failed 3 of 18 blocked-loop trials with `ECONNRESET` on the first request after a same-port restart; the next request succeeded. That is FU-A4.
- **Decision:** option (c), at the one owner. `PeerConnector` gives direct targets a keep-alive-free `undici` Agent.
  - Option (a), a retry, was rejected: a reset can come from a live server's early refusal, and not every peer request has a receiver-side dedupe.
  - Option (b), a follow-up, was rejected: it is a user-visible failure, and the fix is small.
- **Classification:** Round E stays Medium / Low. The change is the transport option of one existing owner, with no change to request semantics, proven by the trace, a spec and the RC file.
- **Lesson:** a trace that finds nothing at low load does not close a load-dependent candidate. The second run at a different load found it.

### SR-015 — A stale synthetic date in the migration-order test

- `app-data-migration-registry-order.test.ts:57` hard-codes "later" dates. v1.5.15-beta.7 released `20261201_peers_to_node_keys`, so `20261130_a` now dates before the newest released entry and the case fails on `origin/personal` itself.
- **Decision:** fix it here, in Round E2. It needs E2's base merge, it is test code only, and the one-ticket rule applies. Dates are derived from `RELEASED`, so the next release does not break it again.
- Round E is reported with this as a named base failure, fixed by E2.

### SR-016 — Strict live mode reaches the server's live suites

- FU-E1: the server test setup strips `AUTOBYTEUS_LIVE_STRICT`, so TESTING.md's "turns them into failures" did not hold there, and Round E's helper comment claimed it did.
- **Decision:** make the code match the existing rule (allow the variable through and fix the comment) instead of proposing a rule change. It is test infrastructure only, and in Round E2.

### SR-017 — Scope check: E2 stays small; Round E3 for two product items

- **E2-5 refined at the PM's request:** the rule cases use a synthetic released list, so they are independent of the real migrations' dates.
- **E2 contains:** E2-1 (661 FU-04), E2-2 (661 FU-11), E2-3 (661 FU-15), E2-4 (the Private Network docs paragraph and the REQ-014 note), E2-5 (the order test) and E2-6 (FU-E1). FU-C1 was delivered in Round E (E-6).
- **Round E3, product, designed next:** the Remove/Unpair false failure (Task comment 2026-12-02 08:55) and "Server version unknown" for a desktop-app node (06:55). Both are product code, so they are not in the quick test-and-docs round that turns `personal` green.
- **FU-D2-1** stays on the final follow-up list. It reverses autobyteus-540 D-8 (a peer input-state read), so it is its own design, and the PM files it as its own Task unless the founder wants it here.

### SR-018 — Round E3; FU-D2-1 waits for the founder

- **E3-1:** removal steps mean "ensure absent", so `PEER_NOT_FOUND` is done. The dialog says "refused: <reason>" or "could not be reached" by failure kind. The credential revocation becomes a step with its real outcome.
- **E3-2:** the desktop gives its embedded server its version. C1's `version` field is filled for an embedded server, a growth the frozen contract allows. "Show 'version not reported'" was rejected: the version is knowable, and the founder checks nodes' versions.
- **FU-D2-1:** at the PM's correction, it stays an item of 685, "needs its own design and the founder's word", with R, F, G and the TESTING.md questions. It is not designed or built unless he says so.
- **Final follow-up list:** the PM's 11:10 comment's list, as the PM asks.
- **E3-2 as built (implementation, accepted):** the route reads the existing `AUTOBYTEUS_RELEASE_VERSION`, which the desktop already sets to `app.getVersion()` for its embedded server (`baseServerManager.buildServerEnv`, autobyteus-581; the server's `RELEASE_VERSION_SETTING`), instead of a second variable with the same value. One owner for the fact; the desktop code is unchanged except for a comment.
| SR-019 | The PM's message of 2026-12-07: Task comments FU-751-04 and FU-738-005, "your next round, normal route, no release" | Round E3 delivered; 685's founder items held | Round H: REQ-H1 (a tab picked during an Org's open at a member stays; likely cause: the contextual default re-applies when the Org's scope key arrives after the pick), REQ-H2 (one stale doc bullet). Small / Low, direct. The ticket folder moves back to `tickets/in-progress/` for this round. R, F, G and FU-D2-1 stay held for the founder | requirements-doc (Round H), design-spec (Round H) |
| SR-020 | Design Impact IR-H3 (CR-H-002 / CRR-002) from `/implementation_engineer`, 2026-12-07 | Open tracking by the selection token (IR-H1…H3), which cannot tell a no-change open (H-17, a D-17 regression) from an open in progress | Option (b): a tab picked while no scope is shown (null key) holds for the next scope; any other pick is ordinary. All open tracking is removed. Accepted: an empty-workspace pick holds for the first run opened; the gap pick with Org A shown gives way to B's default, as on the base. Small / Low, direct; approved within the direction | requirements-doc (REQ-H1, AC-H1), design-spec (SR-020) |
