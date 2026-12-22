# Code Review Revision Record

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation review of IR-001 | N/A | Fail (Design Impact, with one Local Fix) | CR-001, CR-002 |
| CRR-002 | `code-review-report.md` | Implementation review of IR-002 | Fail | Pass | CR-001, CR-002 (both resolved) |
| CRR-003 | `api-e2e-test-review-report.md` | Test-code review after API-REV-001 | Pass (CRR-002) | Pass | None |

## Revision Entries

### CRR-001 — first source review: the local network accepted by a setting, and a slow close

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 1. Review scope: `Full Review`
- Trigger: `/implementation_engineer`, `implementation-handoff.md`, IR-001
- Relevant revisions: SR-005, SR-006; ARCH-REV-002; IR-001; API/E2E and delivery `N/A`
- Prior authoritative result: N/A
- Current authoritative result: `Fail`. Category 1 at 7, all others 10, overall 9.7
- What changed in the review result and why: baseline
- Supported scenario basis changes: S-1 (a node whose local network is listed in `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS`) and S-2 (closing while the other computer does not answer) added. S-1 is new evidence against ARCH-REV-002's "both read the same store"

#### Prior Finding Resolution

None.

- New or remaining finding IDs: CR-001 (High, Design Impact), CR-002 (Medium, Local Fix)
- Material score or classification changes: N/A
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: AC-002, AC-003, real Linux, WSL and Windows, installed app

### CRR-002 — both findings resolved

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 2. Review scope: `Targeted Delta Review` (10 files, +198 / -18, all for the two findings)
- Trigger: `/implementation_engineer`, `implementation-handoff.md`, IR-002
- Relevant revisions: SR-007; ARCH-REV-003; IR-002; API/E2E and delivery `N/A`
- Prior authoritative result: `Fail` (CRR-001)
- Current authoritative result: `Pass`. Overall 10, no category below 10
- What changed in the review result and why: category 1 from 7 to 10, both findings verified in the current code
- Supported scenario basis changes: None

#### Prior Finding Resolution

| Finding | Prior status | Current status | Evidence |
| --- | --- | --- | --- |
| CR-001 | Open, High | Resolved | `network-admission.ts` `acceptsNetworkOf`, asked by `mcp-gateway-addresses.ts`; IMP-12 (red before), IMP-13, IMP-14, IMP-19 |
| CR-002 | Open, Medium | Resolved | `pinned-fetch.ts:52`; the close test: 10.5 s before (IMP-12), passes with its 2 s limit now |

- New or remaining finding IDs: None
- Material score or classification changes: category 1, 7 to 10
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: AC-002, AC-003, closing against a silent computer through a running node, real Linux, WSL and Windows, installed app

### CRR-003 — test-code review of the composed-server address test

- Canonical review report updated: `api-e2e-test-review-report.md`
- Review entry point and round: Successful API/E2E Test-Code Review, round 1. Scope: one added test file
- Trigger: `/api_e2e_engineer`, API-REV-001 Pass, `33f098d7c2`
- Relevant revisions: SR-007; ARCH-REV-003; IR-002; API-REV-001; delivery `N/A`
- Prior authoritative result: `Pass` (CRR-002, implementation review; stays in force)
- Current authoritative result: `Pass`
- What changed in the review result and why: first test-code review
- Supported scenario basis changes: None

#### Prior Finding Resolution

None open.

- New or remaining finding IDs: None
- Material score or classification changes: N/A
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: those of API-REV-001 (no second physical computer, unsigned desktop package, Docker node on the published image with this server package mounted)
