# Implementation Revision Record — autobyteus-950

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, `design-review-report.md`, round 2 | AR-001 to AR-003 (settled in the build) | `Initial Baseline` | SR-004, ARCH-REV-002 | SR-004 built; to code review |
| IR-002 | Solution Designer, message, 2026-12-25 | DEC-007 | `Requirement Gap` (resolved) | SR-004, ARCH-REV-002 | One text goes back; to code review |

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
