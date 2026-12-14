# API/E2E Test Review Report: autobyteus-792 Part B

## Round 2 — API-REV-011 (CRR-018): Not Applicable

- **Trigger:** API-REV-011 `Pass` (95.1%) at `7def4fb3e0` (IR-014, the base merge `17e97c25ce`), from `/api_e2e_engineer`. Report committed at `262aaefc69`.
- **No durable test was added, updated or removed by API/E2E this round:**
  - `262aaefc69` changes only `tickets/`.
  - The three server E2E files are unchanged since `52b85bf7c1`.
  - The three web specs (`nativeFolderConsumers`, `ExtensionsManager`, `WindowsSetup`) only moved into catalog folders during the merge, with imports changed. CRR-017 reviewed those moves and IR-014's added `WindowsSetup.spec.ts` cases.
- **Result:** `Not Applicable`. CRR-016's Pass for the six paths stands.
- **CR-21** (CRR-017, Low): resolved in `c71112f874`. `settings` was added to IR-014's Picked groups, citing IMP-184.
- **Recommended Recipient:** `delivery_engineer`.

## Round 1 — API-REV-010 (CRR-016)

## Review Meta

- Review Round: 1
- Trigger: API-REV-010 `Pass` (95.4%), from `/api_e2e_engineer`. Report committed at `52b85bf7c1`.
- Context reviewed:
  - requirements: `requirements-doc.md`;
  - investigation: `investigation-notes.md`;
  - solution history: `solution-revision-record.md`, up to SR-030;
  - design: `design-spec.md` (DS-B2, B3, B5, B10, B12, B13, B14, B15).
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md`
- Architecture Review Revision Record Reviewed As Context: up to ARCH-REV-011
- Implementation Revision Record Reviewed As Context: up to IR-013
- Original Code Review Report: `code-review-report.md`, latest CRR-015 Pass 10/10
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-016`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md` (API-REV-010)
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md`, up to API-REV-010
- Delivery Revision Record Reviewed As Context (delivery re-entry only): N/A
- API/E2E Result: `Pass`, 95.4%, with no category below 90%. Tested `ab74281aeb` with the matched pair from Desktop run 49205296751.
- Final Validation Confidence: as recorded by API/E2E.
- Prior unresolved test-review findings rechecked: none; this is the first test review.
- Project testing guidelines applied: `TESTING.md`, including the changes `29c4a1db2d` and `f7edbbcc89` that API/E2E recorded. There is no test catalog. No conflict was found.
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

| Durable Test Path | Change | Related Use Case / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/node-desktop/node-desktop-routes.e2e.test.ts` | Updated (`24b90c1b32`) | AC-B14, DS-B14 | The node-desktop HTTP and WS routes | The new case streams over a real Unix socket, after the TCP listener is closed so that loopback cannot satisfy the test. It covers both `view` and `control`, and the refusal without a starter. It is skipped on win32, where Unix sockets don't apply. |
| `autobyteus-server-ts/tests/e2e/remote-access/phone-access-running-routes.e2e.test.ts` | Updated (`5c6eef640a`) | AC-B15, DS-B12 | The phone-access network route | Covers the WSL mode under NAT and mirrored, and suppression under NAT. `vi.stubEnv` / `unstubAllEnvs` replace manual environment restores. |
| `autobyteus-server-ts/tests/e2e/private-network/private-network-two-server.e2e.test.ts` | Updated (`f8e930896d`) | Preserved behavior (FU-737-02 baseline) | PN-08 history across two servers | Reads each peer run's frames through `agentRunHistoryPage` and the shared `historyEntriesOfFrames` helper. |
| `autobyteus-web/components/folderPicker/__tests__/nativeFolderConsumers.spec.ts` | Added (`12597c6080`) | AC-B13, DEC-017 | The four remaining native folder pickers | `describe.each` over the pickers, `it.each` over whether the node shares this computer's files. Each case clicks Browse, gets the refusal for a folder that isn't shared, then retries and uses the node path. |
| `autobyteus-web/components/settings/__tests__/ExtensionsManager.spec.ts` | Updated (`12597c6080`, `f9bd1af8f1`; later implementation edits) | DS-B10 | The extension card on first start | With no Linux engine build, Your AutoByteus stays on the card and no install starts. The router stub and an explicit dialog stub were added. |
| `autobyteus-web/components/windowsSetup/__tests__/WindowsSetup.spec.ts` | Updated (`1d47f58ce8`; the later IR-012/013 cases are implementation's) | AC-B1, AC-B4, AC-B9 | The first-start screen | Refusal advice without technical detail, Try again, and Check again when no drive fits. |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | Each name states the behavior and its AC, for example "streams the WSL starter desktop over its private socket (AC-B14)" and "waits for Check again when neither drive fits (AC-B4)". |
| Assertions prove approved requirements instead of incidental implementation details | Pass | They assert route results, close codes, screen text and actions. The socket test closes TCP first, so only the private socket can pass it. |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | `initializeNetworkConfig()`, the `pickers` table, the shared `historyEntriesOfFrames` helper, and the existing `state()` / `act` setup fixtures. |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | `vi.stubEnv` with `unstubAllEnvs`, `unmount` in `finally`, a reset after every mock, a temporary socket path under the test's data folder. |
| Large files remain coherent and navigable rather than mixing unrelated scenarios | Pass | The largest file (529 lines) covers one route surface. |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | The one `skipIf(win32)` states its reason: it uses a Unix socket. The old `nodeHasDesktop` flag was replaced, not kept. |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | Pass | The same six paths as API-REV-004 onwards. API-REV-010 reran them: server E2E 25/25 (including PN-08 and PN-10), web 49/49. |
| Test callers and fixtures exercise an independently established supported scenario rather than proving one by themselves | Pass | Each case maps to an approved AC or preserved behavior listed above. |
| Each test enters through its scenario's real trigger and follows the real actor's or event's steps | Pass | Real HTTP/WS injection and a real socket for the routes, and clicks on rendered controls for the pickers and setup. |

Note, not a finding: the AC-B15 route case branches on `runsInContainer()`. It asserts the documented behavior of whichever host runs it, and on the usual CI and Mac hosts that is the mode and NAT suppression.

## Findings

None for the test code.

## Observations From API-REV-010 (judged at API/E2E's request; not test code)

- **O-1 (Low): this ticket, a copy decision.**
  - `PortConflictDetails` shows `server.conflict.guidance` on both Windows screens. That text begins "Restart Server controls only this app's managed backend…", but those screens offer Try again or Restart AutoByteus, and no button called Restart Server.
  - This ticket introduced it: IR-012 moved the shared block onto the Windows screens (DS-B2 step 0, CR-20). I accepted the "no new copy" reuse in CRR-014 without reading the text in its new place, so this is a review gap of mine.
  - The rest of the guidance stays true.
  - The wording falls under DEC-009, so the Solution Designer decides: a Windows variant or an omitted first sentence, fixed before delivery; or explicit acceptance.
- **O-2: no finding.** After a Windows program holding 42817 stops, a mirrored start waited 106 s. That is the leftover-connection wait the design accepted (DS-B12 part 2), inside the 300 s bound and with the note shown.
- **O-3: no finding, residual.** In mirrored mode with the VM up, a Windows program could not bind 42817 for 171 s. That is WSL mirrored mode reserving the port for the Linux, which affects other programs on the PC. Phone Setup already warns that the change affects all of WSL. Recorded for the Solution Designer's awareness.

## Follow-ups

- Follow-ups this review added: None.

## Latest Authoritative Result

- Result (latest, round 2, CRR-018): `Not Applicable`. Round 1's `Pass` (CRR-016) stands for the six paths.
- Result (round 1, CRR-016): `Pass`
- Changed durable test paths reviewed: the six above
- Unresolved finding IDs: none. O-1 is resolved by SR-031 and IR-014 (CRR-017), and CR-21 by `c71112f874`.
- Recommended Recipient: `delivery_engineer`. O-1 goes to `solution_designer` separately, because it may add one small copy change before finalization.
- Notes: AC-B2 and AC-B10 remain Accepted Unverified Risk (DEC-023(c)). A failed `netstat` read and non-English Windows are covered by unit tests only.
