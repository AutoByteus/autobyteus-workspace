# Implementation Revision Record — autobyteus-950

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, `design-review-report.md`, round 2 | AR-001 to AR-003 (settled in the build) | `Initial Baseline` | SR-004, ARCH-REV-002 | SR-004 built; to code review |
| IR-002 | Solution Designer, message, 2026-12-25 | DEC-007 | `Requirement Gap` (resolved) | SR-004, ARCH-REV-002 | One text goes back; to code review |
| IR-003 | Code Reviewer, `code-review-report.md`, round 1 | CR-001 to CR-003 | `Local Fix` | SR-004, ARCH-REV-002, CRR-001 | The three findings fixed; back to code review |

## Revision Entries

### IR-001 — SR-004: the Nodes page goes by control

- Triggering role, report path, and round: Architecture Reviewer, `design-review-report.md`, round 2 (SR-004).
- Triggering finding IDs: `N/A` (baseline). The three Low findings are settled below.
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: SR-004 is built at `ab07820624`; source review is next.
- Related solution revision IDs: SR-001 to SR-004
- Related architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Why this baseline is recorded: first implementation handoff. SR-002 was started and paused for the UI design before it was handed off; its server, connector and store parts for the record correction are kept (`b465174ae8`), and its `NodeRow.vue` change is replaced.
- Approved behavior or requirement IDs affected: REQ-001 to REQ-013, AC-001 to AC-017, QR-001 to QR-003, UC-001 to UC-016.
- Implementation delta: see `implementation-handoff.md`, Current Implementation Summary.
- Changed files or areas: `b465174ae8` (record correction), `447dbf5e41` (merge of `origin/personal` `5e77d09f71`, no file changed on both sides), `ab07820624` (page, stores, texts, tests, probes, documents).
- Review findings settled:
  - AR-001: AC-005 for a node that is off or needs connecting is tested as the report says (U's two lines, this node's record gone, the row stays); the rest is AC-013, the row is asked again.
  - AR-002: `pairingEnded` is called only after an Unpair whose plan is done; Pair, Pair again and "finish" ask the row again.
  - AR-003: Pair again's local-network question and request and `managedComputers.observe` stay in `NodeRow`; `canUnpairHere` reads the network phases; `nodeListStore` clears the "moved" line when Unpair starts.
    (Correction with IR-003: the last part was not so at `ab07820624`. `nodeChangeDialogStore` deleted the list store's
    entry itself, CR-001. It is built as resolved since `9349ea771f`.)
  - Suggestion taken: `AddNodePanel` passes the paired row's name as `expectName`.
- Local validation and result: `implementation-handoff.md`, Checks Run.
- Next recipient or routing: by `get_handoff_rules` (Large, High: source review).
- Remaining limitations or risks: `implementation-handoff.md`, Known Risks.

### IR-002 — The local-network question keeps autobyteus-944's wording

- Triggering role, report path, and round: Solution Designer, message of 2026-12-25; `requirements-doc.md` DEC-007 and the
  correction note in `solution-revision-record.md`.
- Triggering finding IDs: DEC-007 (the question I raised with IR-001).
- Classification: `Requirement Gap`, resolved: the approved UI spec (line 216) and autobyteus-944 gave two sentences.
- Prior authoritative result: IR-001 at `ab07820624`, in source review.
- Current authoritative result: `c862383ffd`.
- Related solution revision IDs: SR-004
- Related architecture-review revision IDs: ARCH-REV-002 (no new review of the design)
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Why this implementation revision is recorded: the text built in IR-001 undid a deliberate change of autobyteus-944.
- Approved behavior or requirement IDs affected: DEC-007, UC-008.
- Implementation delta: `nodes.localNetwork.allowPairBody` is back to the sentence on `origin/personal`, in en and zh-CN
  (both lines compared equal); one assertion follows.
- Changed files or areas: `localization/messages/{en,zh-CN}/privateNetworkNodes.ts`, `NodeRow.spec.ts`; with them the
  Solution Designer's `requirements-doc.md` and `solution-revision-record.md`.
- Local validation and result: IMP-74, pass.
- Next recipient or routing: the Code Reviewer, whose review of IR-001 has started.
- Remaining limitations or risks: unchanged from IR-001.

### IR-003 — Source review round 1: the list store ends the moved line; comments and documents

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md`, round 1 (CRR-001, `Fail`, `Local Fix`).
- Triggering finding IDs: CR-001 (Medium), CR-002 (Low), CR-003 (Low).
- Classification: `Local Fix`
- Prior authoritative result: `c862383ffd` (IR-002), failed source review.
- Current authoritative result: `be2cd9294d`; back to source review.
- Related solution revision IDs: SR-004
- Related architecture-review revision IDs: ARCH-REV-002 (AR-003 item 4)
- Related code-review revision IDs: CRR-001
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Why this implementation revision is recorded: the dialog store wrote a record the list store holds, against AR-003
  item 4, while IR-001 said it was built as resolved; comments and two document passages said what is no longer so.
- Approved behavior or requirement IDs affected: AC-010 (behavior unchanged).
- Implementation delta:
  - CR-001: new `nodeListStore.endMoved(key)`; `nodeChangeDialogStore.unpair` calls it. The dialog spec checks the call,
    the list store's spec the effect.
  - CR-002: the three comments, and a fourth of the same kind that the review did not list
    (`privateNetworkNodesStore.ts`, `pairByAddress`).
  - CR-003: `docs/settings.md`, "When nodes are asked" rewritten from every caller that asks a row; "No agents shared".
- Changed files or areas: `9349ea771f` (fix), `be2cd9294d` (its new test used a constant local to other tests),
  `60bd785259` (`VaultName.vue`: its comment still named `NodeRow.vue` for renaming, which the split moved to
  `NodeRowName.vue`).
- Found while checking this round: on this Mac `git grep -E` matches nothing for a pattern with `\b` and reports no
  error. My comment search before the IR-001 commit used it, so it proved nothing. Rerun with `-P`, it found the
  `VaultName.vue` comment and nothing else to change.
- Local validation and result: IMP-75 (23 spec files that read the changed modules), IMP-76 (two-server integration),
  IMP-77 (web typecheck): pass. The first run of IMP-75 and IMP-77, at `9349ea771f`, failed on that one test.
- Next recipient or routing: the Code Reviewer.
- Remaining limitations or risks: unchanged. Not changed here: `NodeRow.vue` still sets `list.arrivedKey` to null itself
  once it has brought the moved row into view (DS-008 names no writer; CRR-001 has no finding on it).
