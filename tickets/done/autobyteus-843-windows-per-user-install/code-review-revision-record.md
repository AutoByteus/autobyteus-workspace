# Code Review Revision Record — autobyteus-843

The latest `code-review-report.md` (or `api-e2e-test-review-report.md`) is authoritative for its current result. This record keeps the chronological history.

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1 (IR-001) | N/A | Pass 10 | None |
| CRR-002 | `code-review-report.md` (Round 2 section) | Implementation Review, round 2: change 6, Tailscale recognition (IR-002) | Pass 10 (CRR-001, installer) | Fail 9.7 | CR-2 (High, Design Impact) |
| CRR-003 | `code-review-report.md` (Round 3 section) | Implementation Review, round 3: change 6 reworked (IR-003) | Fail 9.7 (CRR-002) | Pass 10 | CR-2 resolved |
| CRR-004 | `api-e2e-test-review-report.md` | Test-code review after API-REV-001 Pass | Pass 10 (CRR-003) | Not Applicable | None |

## Revision Entries

### CRR-001 — Windows installs for the current user only: source review Pass

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review` (`3da850f932`, `9e0d97bc5e`, `3bc6bfbf4c`; base `940936fd26`)
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` (IR-001)
- Relevant solution revision IDs: SR-001, SR-002
- Relevant architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: **Pass**, 10/10, no findings
- What changed in the review result and why: this is the initial baseline. Each design walk was traced through the include and electron-builder 25.1.8's templates:
  - fresh install;
  - per-user update;
  - all-users update, including its elevated inner run;
  - installer run by hand over an all-users copy;
  - uninstall.
- Supported product scenario / material-premise basis changes: none. C-1 to C-6 were rejected or verified (hand-typed `/allusers`/`/currentuser`, created parents, silent fresh install, macro-name case, "Settings > Apps", the go-back's reliance on `Abort` last).

#### Prior Finding Resolution

None.

- New or remaining finding IDs: none
- Material score or classification changes: N/A
- Recommended recipient: `/api_e2e_engineer`; informational note to `/implementation_engineer`.
- Remaining risks or uncertainty:
  - Nothing has run on Windows; AC-1…AC-6 are for the isolated runners. The go-back in AC-2 has only been read in the NSIS source.
  - Docs impact (`electron_packaging.md`) is for delivery.

### CRR-002 — Change 6 (Tailscale recognition): Fail, CR-2 Design Impact

- Canonical review report updated: `code-review-report.md`, "Round 2" section (prepended; round 1 kept below it)
- Review entry point and round: Implementation Review, round 2
- Review scope: `Full Re-Audit` of change 6. It changes data that the node's network admission reads (`tailscaleAddresses`) and touches files no prior round reviewed. The installer is carried from CRR-001: no installer file changed since `1fd774d875`.
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` (IR-002), commits `92f464617c`, `4180ec274b`
- Relevant solution revision IDs: SR-003, SR-004
- Relevant architecture-review revision IDs: ARCH-REV-003, ARCH-REV-004
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass 10 (CRR-001, the installer)
- Current authoritative result: **Fail**, 9.7. Category 1 is 7 (CR-2, High); the other categories are 10.
- What changed in the review result and why: the change accepts a `.ts.net` reverse name or a Tailscale-range IPv6 as proof of Tailscale on an interface **with a hardware address**. On such an interface both come from the joined network (its DNS, its router advertisement).
  - An operator of any network that hands out `100.64/10` can therefore make the node's Wi-Fi or Ethernet "Tailscale".
  - Network admission then admits that network's `100.64/10` clients without the owner's "Allow phones on this network?" decision.
  - Phone Setup offers that network as the Tailscale way ("None: Tailscale encrypts device to device").
  - Before this change, an interface with a hardware address was never Tailscale. The case contradicts REQ-8 ("does not take another network … for Tailscale"), on macOS and Linux as well as Windows.
  - The code follows the design exactly and is otherwise clean (one owner of the ranges, no new cycle, AC-8 tests and mutations), so this is a design gap: `Design Impact`.
- Supported product scenario / material-premise basis changes: new contract scenario S-7 (an untrusted local network's operator controls its addressing and DNS; network admission exists for that case).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| (CRR-001) | No findings | — | — | Installer files unchanged since `1fd774d875` |

- New or remaining finding IDs: CR-2 (High, category 1, `Design Impact`)
- Material score or classification changes: overall 10 → 9.7 (category 1: 10 → 7)
- Recommended recipient: `/solution_designer`. Options offered in the report:
  - (a) marks on a hardware interface only in mirrored WSL (`AUTOBYTEUS_WSL_NETWORKING`);
  - (b) also require a `/32` IPv4 on a hardware interface;
  - (c) the founder accepts the risk.
- Remaining risks or uncertainty: the installer (CRR-001 Pass) is independent of CR-2 and may proceed through API/E2E.

### CRR-003 — Change 6 reworked: Pass, CR-2 resolved

- Canonical review report updated: `code-review-report.md`, "Round 3" section (prepended)
- Review entry point and round: Implementation Review, round 3
- Review scope: `Full Re-Audit` of change 6. It changes two interfaces (`NodeNetworkFactsSource.wslNetworking()`, the classifier's mode parameter) within CR-2's files. The installer is carried from CRR-001, unchanged.
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` (IR-003), commits `6e1d7cbafd`, `dd4f5c9b70`, `0dcdedbd18`; CR-2
- Relevant solution revision IDs: SR-005
- Relevant architecture-review revision IDs: ARCH-REV-005
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail 9.7 (CRR-002)
- Current authoritative result: **Pass**, 10
- What changed in the review result and why: a hardware-address `100.64/10` address is now a Tailscale candidate only in mirrored WSL with a `/32` lease (`isTailscaleCandidate`). Elsewhere it is excluded before any lookup or mark. The mode has one reader. The hostile-network shapes are tested and mutation-checked (IMP-14).
- Supported product scenario / material-premise basis changes: S-7's remaining case (a crafted `/32` lease on mirrored WSL) is accepted by DEC-6

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-2 | Open (High, Design Impact) | Resolved | SR-005, ARCH-REV-005, IR-003, DEC-6 | `network-interface-classifier.ts:68-69,113-116,145-147`; `node-network-service.ts:66-71,139,220-230`; CR-2 tests in both specs; IMP-14 |

- New or remaining finding IDs: none
- Material score or classification changes: 9.7 → 10 (category 1: 7 → 10)
- Recommended recipient: `/api_e2e_engineer`; informational note to `/implementation_engineer`
- Remaining risks or uncertainty:
  - The DEC-6 residual.
  - A phone over a real tailnet and the Windows app on mirrored WSL are not shown (the founder's PC after the beta, with his word).

### CRR-004 — Test-code review after API-REV-001: Not Applicable

- Canonical review report updated: `api-e2e-test-review-report.md` (new)
- Review entry point and round: proportional test-code review, round 1
- Review scope: `N/A` (test review)
- Triggering role, report path, and finding or case IDs: API/E2E, `api-e2e-execution-coverage-report.md` (API-REV-001, Pass, 95%), commit `aa8c382e1a`
- Relevant solution revision IDs: SR-001…SR-005
- Relevant architecture-review revision IDs: ARCH-REV-002, ARCH-REV-004, ARCH-REV-005
- Relevant implementation revision IDs: IR-001…IR-003
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass 10 (CRR-003)
- Current authoritative result: test review `Not Applicable`
- What changed in the review result and why: API/E2E changed no durable test (`git diff --stat e280546976..aa8c382e1a -- . ':!tickets'` is empty)
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None open.

- New or remaining finding IDs: none
- Material score or classification changes: none
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty:
  - The execution report records installer testing on the founder's PC, a recorded departure from TESTING.md rule 2 with his agreement; the PC was restored to beta.1 all-users.
  - Docs sync: `electron_packaging.md`.
  - DEC-6 residual.

### CRR-005 — Implementation review of change 7 (IR-004, ticket round 2): Pass, 10

- Canonical review report updated: `code-review-report.md` (Round 4 section on top)
- Review entry point and round: implementation review, round 4
- Review scope: `Full Review` of change 7 (a new change in a file no earlier round reviewed); changes 1–6 carried from CRR-001 and CRR-003
- Triggering role, report path, and finding or case IDs: implementation, `implementation-handoff.md#ir004`, commits `0ffa2532f8` (on `983d2d3585`) and `363cc1574b`
- Relevant solution revision IDs: SR-006
- Relevant architecture-review revision IDs: ARCH-REV-006
- Relevant implementation revision IDs: IR-004
- Relevant API/E2E revision IDs: N/A (AC-10 next)
- Relevant delivery revision IDs: DR-001 (beta.2 post-release Design Impact that led to P-9)
- Prior authoritative result: test review `Not Applicable` (CRR-004); last implementation review Pass 10 (CRR-003)
- Current authoritative result: `Pass`, 10 / 10
- What changed in the review result and why: change 7 reviewed. On the PC's own mirrored node, one rule (`skipsIpProbe`) skips the IP self-probe for Same Wi-Fi and Tailscale; the Serve name is still probed and preferred only when it answers with this node's ID; other kinds unchanged.
- Supported product scenario / material-premise basis changes: none (P-9 and DEC-6 as approved)

#### Prior Finding Resolution

None open.

- New or remaining finding IDs: none. Candidates C-4-1…C-4-5 rejected.
- Material score or classification changes: none; Small / High kept
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: whether Windows reaches its own Serve name, and real tailnet pairing, are AC-10 on the founder's PC (DEC-8); AC-11 after beta.3; DEC-6 residual.

### CRR-006 — Test-code review after API-REV-002: Not Applicable

- Canonical review report updated: `api-e2e-test-review-report.md` (Round 2 section on top)
- Review entry point and round: proportional test-code review, round 2
- Review scope: `N/A` (test review)
- Triggering role, report path, and finding or case IDs: API/E2E, `api-e2e-execution-coverage-report.md` (API-REV-002, Pass, 95%, cases API-843-18…25), commit `5c238c0c69`
- Relevant solution revision IDs: SR-006
- Relevant architecture-review revision IDs: ARCH-REV-006
- Relevant implementation revision IDs: IR-004
- Relevant API/E2E revision IDs: API-REV-002
- Relevant delivery revision IDs: DR-001
- Prior authoritative result: Pass 10 (CRR-005)
- Current authoritative result: test review `Not Applicable`
- What changed in the review result and why: API/E2E changed no durable test (`git diff --stat 8a56e6876f..5c238c0c69 -- . ':!tickets'` is empty)
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None open.

- New or remaining finding IDs: none
- Material score or classification changes: none
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: the target advanced to `0c6fd3a63b`, where `autobyteus-web/docs/remote_access.md` also changed (+6); integrated gates on the actual merge; AC-11 after beta.3; DEC-6 residual.
