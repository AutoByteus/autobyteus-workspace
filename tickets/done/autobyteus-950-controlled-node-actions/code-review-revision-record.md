# Code Review Revision Record — autobyteus-950

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation review, round 1; IR-001 and IR-002 | N/A | Fail (9.7; category 4: 8) | CR-001, CR-002, CR-003 |
| CRR-002 | `code-review-report.md` | Implementation review, round 2; IR-003 | Fail | Pass (10) | CR-001, CR-002, CR-003 (resolved) |
| CRR-003 | `api-e2e-test-review-report.md` | Test-code review, round 1; API-REV-001 | N/A | Pass | None |

## Revision Entries

### CRR-001 — Baseline: behavior right, one ownership breach

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: implementation review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or case IDs: Implementation Engineer, `implementation-handoff.md`
- Relevant solution revision IDs: SR-002, SR-004
- Relevant architecture-review revision IDs: ARCH-REV-002 (AR-003 item 4)
- Relevant implementation revision IDs: IR-001 (`b465174ae8`, `ab07820624`), IR-002 (`c862383ffd`)
- Relevant API/E2E revision IDs: `N/A`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `N/A`
- Current authoritative result: Fail, `Local Fix`
- What changed in the review result and why: first result. CR-001 (Medium): `nodeChangeDialogStore.unpair` writes the list store's `movedFromPaired`, where the reviewed design gives that to `nodeListStore`. CR-002 and CR-003 (Low): three comments and two sentences of `docs/settings.md` are not true any more.
- Supported product scenario / material-premise basis changes: None

#### Prior Finding Resolution

None

- New or remaining finding IDs: CR-001, CR-002, CR-003
- Material score or classification changes: `N/A`
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: packaged apps, a second machine and a real computer made With AutoByteus are for API/E2E.

### CRR-002 — The three findings are resolved

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: implementation review, round 2
- Review scope: `Targeted Delta Review` (`3fdc190de9..190c94563e`)
- Triggering role, report path, and finding or case IDs: Implementation Engineer, IR-003; CR-001 to CR-003
- Relevant solution revision IDs: SR-004
- Relevant architecture-review revision IDs: ARCH-REV-002 (AR-003 item 4)
- Relevant implementation revision IDs: IR-003 (`9349ea771f`, `be2cd9294d`, `60bd785259`)
- Relevant API/E2E revision IDs: `N/A`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: Fail (CRR-001)
- Current authoritative result: Pass
- What changed in the review result and why: each finding was checked in the current code. Categories 4 and 10 go to 10; the others are carried from CRR-001.
- Supported product scenario / material-premise basis changes: None

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open, Medium | Resolved | IR-003, `9349ea771f` | `nodeListStore.ts:210` `endMoved`, called at `nodeChangeDialogStore.ts:120`; no other store writes `movedFromPaired`. The dialog spec checks the call, the list spec that one row's line ends and another's stays. The IR-001 entry carries the correction |
| CR-002 | Open, Low | Resolved | IR-003, `9349ea771f` | The three comments say what `GLOSSARY.md` says; a fourth in `privateNetworkNodesStore.ts` too. What is left ("someone else's node") is in the Found lists, which are out of scope, and in the test network's own persons |
| CR-003 | Open, Low | Resolved | IR-003, `9349ea771f` | "No agents shared"; "When nodes are asked" compared with every caller of `askAll` and `askAgain` |

- New or remaining finding IDs: None. The implementer's own question about `arrivedKey` is candidate C-8, rejected with its reason.
- Material score or classification changes: category 4 from 8 to 10, category 10 from 9.2 to 10
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: as CRR-001; and the author address of the branch's commits, for delivery before a push.

### CRR-003 — The added test proves what it says

- Canonical review report updated: `api-e2e-test-review-report.md`
- Review entry point and round: successful API/E2E test-code review, round 1
- Review scope: one case added to `useControlledComputerNodes.spec.ts` (`d20860b19c`)
- Triggering role, report path, and finding or case IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md`, E-01
- Relevant solution revision IDs: SR-004
- Relevant architecture-review revision IDs: ARCH-REV-002
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `N/A` for this entry point; the source review stays Pass (CRR-002)
- Current authoritative result: Pass
- What changed in the review result and why: first test-code review; the case fails with the fault put in and passes without it.
- Supported product scenario / material-premise basis changes: None

#### Prior Finding Resolution

None

- New or remaining finding IDs: None
- Material score or classification changes: `N/A`
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: as API-REV-001; AC-005's wording for a node that is off; the target branch has moved.
