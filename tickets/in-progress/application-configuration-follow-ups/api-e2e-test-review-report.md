# API/E2E Test Review Report — application-configuration-follow-ups (autobyteus-39)

This report holds the latest test-review result: Round B rerun 4 (CRR-013, `Not Applicable`), directly below. The Round B second pass (CRR-011, Pass) and first pass (CRR-010) follow it unchanged. Round A's result is CRR-003.

## Round B Rerun 4 (CRR-013)

### Review Meta

- Review Round: 4
- Trigger: API/E2E `Pass`, API-REV-006 (final confidence 94%). It tested commit `6a7f979178`: the merge `f3dc779d18`, IR-007 code `f9d039de28` and FU-014 `822638dd26`. Its documents and evidence are in `24a9a2e967`. Medium / High → proportional test-code review.
- Context reviewed:
  - `api-e2e-execution-coverage-report.md`, Round B rerun 4: the reuse plan by the four groups of `reusing-test-results.md`, and three real engines (a built server folder, an older base engine, an extracted Linux AppImage);
  - `api-e2e-revision-record.md` (API-REV-006);
  - `follow-ups.md` (FU-010, FU-013, FU-015);
  - `code-review-report.md` (CRR-012 Pass).
- Current Code Review Revision ID: `CRR-013`
- Prior unresolved test-review findings rechecked: none (TR-001 and TR-002 were resolved in CRR-011)
- Project testing guideline(s) applied: `TESTING.md` (Rule 13, the packaged installation; the devkit row)

### Changed Durable Test Scope

- No durable test file changed in this API/E2E round: `Yes`. `git diff --name-only 6a7f979178..24a9a2e967` lists only `tickets/` files. The two scripts `probes/API-B20-config-engine-scenarios.mjs` and `probes/API-B21-engine-installations.mjs`, and the load probe's `--autobyteus` change, are ticket-owned evidence, not durable coverage.
- The durable tests of this round are the implementation's: `application-config-engine`, `-export`, `-format`, the command test changes and `fake-autobyteus.mjs`. Their source review was CRR-012.
- Review result when no durable test file changed: `Not Applicable`

### API/E2E's test note (handled here)

API/E2E reported that `autobyteus-application-devkit/tests/application-config-engine.test.mjs`, this ticket's own test (IR-007), creates a folder per case in the OS temp folder (`tempDirectory`, `abx-config-engine-*`, l.32) and never removes it. I confirmed it: the file has no `after` hook and no `fs.rm`.

- This is a miss of my source review CRR-012. Its fixture row passed the file without checking cleanup.
- It changes no test result and no product behavior.
- The base's two engine test files have the same flaw (FU-015), and one change fixes all three.

So it is recorded as **FU-016** (non-urgent), tied to FU-015. It does not lower this result. The delivered design is no worse without the fix, and a dedicated loop through implementation, source review and API/E2E for a temp-folder cleanup would not be proportionate. The Solution Designer may still fold it into this ticket.

### Follow-ups

- Follow-ups this review added: FU-016

### Latest Authoritative Result

- Result: `Not Applicable` (no durable test file changed by API/E2E in API-REV-006)
- Changed durable test paths reviewed: none
- Unresolved finding IDs: none
- Recommended Recipient: `/delivery_engineer`
- Notes:
  - The cumulative package is validated. CRR-012 (source) and API-REV-006 (Pass, 94%) cover it.
  - Failures that also fail on the base are not this ticket's: FU-010 and FU-013 were already sent.
  - Not run: macOS and Windows layouts, and the Electron window of the merged build.

---

# Earlier Round B test reviews (CRR-010, CRR-011)

## Review Meta

- Review Round: 3 (Round B, second pass; the first pass was round 2, CRR-010)
- Trigger: round 2: API/E2E `Pass`, API-REV-004 (final confidence 93%), evidence `cbb8fa6c97`. Round 3: API-REV-005 `Pass` (93%), the TR-001/TR-002 corrections in `4e01528789`. Code under test `421cc837a6` in both. Medium / High → proportional test-code review.
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-006; REQ-008…REQ-010, AC-009…AC-013)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (F-28…F-32)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-004…SR-006)
- Design Spec Reviewed As Context: `design-spec.md`, Round B and SR-006
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md` (FU-008 resolved by DEC-009; FU-012 taken into this ticket as CR-007)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md` (ARCH-REV-004)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md` (IR-003…IR-006)
- Original Code Review Report: `code-review-report.md` (CRR-009 Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-011`
- Coverage Investigation: `api-e2e-coverage-investigation.md` (Round B)
- Execution Coverage Report: `api-e2e-execution-coverage-report.md` (Round B; API-REV-002…004)
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md`
- Delivery Revision Record Reviewed As Context: N/A
- API/E2E Result: `Pass` (API-REV-004)
- Final Validation Confidence: 93%
- Prior unresolved test-review findings rechecked: TR-001 and TR-002 (CRR-010). Both resolved; see Prior Finding Resolution below
- Project testing guideline(s) applied: `TESTING.md` (root), as the coverage investigation records; no conflicts
- Supported Product Scenario Basis Confirmed: `Yes`. The tests reproduce:
  - SCN-006: an operator at a real terminal, and the command against a locked data dir;
  - SCN-007: Studio reloads of deleted folders and a deleted package root;
  - SCN-008: the setup page wording in a real browser.

## Changed Durable Test Scope

| Durable Test Path | Change | Related Scenario / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-application-devkit/tests/application-config-terminal.test.mjs` | Added (API-REV-002, 8 cases), extended (API-REV-003, 28 cases) | AC-009, REQ-008 "hidden prompt", QR-003; CR-005, CR-007 | `config set-secret` and `list` at a real pseudo-terminal against a running built host: no echo, editing keys, exact saved value, cancel paths | TR-001 |
| `autobyteus-application-devkit/tests/application-config-lock-wait.test.mjs` | Added (API-REV-003) | AC-009 under load; SR-006 / CR-006 | The command waits out a lock released soon, and refuses with the fixed line after the bound | TR-002 |
| `autobyteus-application-devkit/package.json` | Updated | — | Both files in the `test` script | — |
| `autobyteus-web/tests/e2e/application-setup-header-probe.mjs` | Added (API-REV-002), extended (API-REV-003) | AC-013, REQ-010, DEC-006, DEC-009 | Three apps × two locales, rendered: panel header, card pill, entry gate, starting canvas, loading moment, Configure panel | — |
| `autobyteus-web/package.json` | Updated (API-REV-002) | — | Script `test:e2e:application-setup-header` | — |
| `autobyteus-server-ts/tests/e2e/applications/application-configuration.e2e.test.ts` | Updated: API-31 (API-REV-002) | AC-010, MP-B01, MP-B02 | A deleted folder through a package reload and a single-app reload, and a deleted package root, on a built Studio with a real vault | — |

- No durable test file changed: `No`
- Not reviewed as durable code: `probes/API-B-config-load-probe.mjs` (ticket-owned).

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | Each case names the key and the exact expected secret ("the Delete key at the hidden prompt: the saved secret is exactly \"abcd\""). File headers state purpose, prerequisites and the skip condition (no `python3`/pty). The probe header lists its cases. API-31's steps are commented. One wrong word: API-31's comment "C is gone, B's and E's secrets stay" names B where it means D (non-blocking) |
| Assertions prove approved requirements instead of incidental implementation details | Pass (round 3; Fail in round 2) | The exact-value cases assert the secret the backend actually sends (`Bearer <value>`), as do the no-echo screen check and the unchanged secret on cancel. The probe's texts are written from the requirements tables, not read from the catalogs. API-31 checks vault entry counts, kept value rows and the other apps' resolution. **But** the four older cases "… does not put control characters into the secret" (left arrow, Delete, Ctrl-D, Ctrl-U) still accept a refusal ("it ignores the key, or it refuses and changes nothing"). The approved behavior is now fixed (CR-005, SR-006: these keys are ignored), and the exact-value cases further down assert it for the same four keys. TR-001 |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | Reuses `buildConfigurationProbePackage`, `materializeApplicationTemplate`, `probe-node-access.mjs`; one pty driver for every terminal case; table-driven key cases |
| Test isolation and determinism are appropriate for the exercised boundary | Pass (round 3; Fail in round 2) | Isolation is good: own temp root, HOME, data dir and host, and the pty driver interrupts a command that never reached its expected output. **But** lock-wait case 2 proves the wait by subtracting the duration of a separate unlocked run from the locked run (`waited >= BOUNDED_WAIT_MS - 1500`, l.120-121). Whole-command durations on this host spread by about 5 s between identical idle runs (B-11 idle: 11.2–16.3 s). That spread is larger than the 1.5 s margin, so the assertion can fail although the wait happened. Case 1 of the same file already measures from a marker in the command's own output (`Secret vault:`, printed once the data dir is open). TR-002 |
| Large files remain coherent and navigable | Pass | One surface per file |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass (round 3; Fail in round 2) | TR-001: the four loose cases are stale (they allow a refusal the decided behavior excludes), and the exact-value cases for the same keys duplicate them. Each costs one CLI run in a pseudo-terminal. Nothing is disabled; the pty skip is explained |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | Pass | API-B10, the lock-wait cases, API-B13 and API-31 match the report's Cases table. Evidence: `B-rerun2-10-terminal-tests.log` (28/28), `B-rerun2-02-devkit-tests.log` (68/68), `B-rerun-10-lock-wait-negative-control.log` (both lock-wait cases fail with the wait removed), B-13 probe logs, B-12 logs |
| Test callers and fixtures exercise an independently established supported scenario | Pass | The keys are the ones the Solution Designer's rulings name (CR-005, CR-007). The lock is what a running host's write looks like to the command (SR-006, F-29). The deleted folders follow MP-B01 and MP-B02 |
| Each test enters through its scenario's real trigger and follows the real actor's steps | Pass | The built CLI runs as a pty child, and typing is byte by byte with real pauses. The browser enters through Studio's Enter button. API-31 reloads through the GraphQL mutation and the in-app reload route. The lock is a real second SQLite connection |

## Prior Finding Resolution (round 3)

| Finding ID | Prior Status | Current Status | Evidence |
| --- | --- | --- | --- |
| TR-001 | Open | Resolved | The four loose "… does not put control characters into the secret" cases are removed (28 → 24 cases). Their keys were already asserted exactly in the exact-value table: left arrow → `abc`, Delete → `abcd`, Ctrl-D mid-line → `abc`, Ctrl-U → `xyz`. `evidence/B-rerun3-10-terminal-tests.log`: 24/24 |
| TR-002 | Open | Resolved | Case 2 now measures inside the locked run, from `openedAt` (set in the stderr handler when `Secret vault:` arrives, not by polling) to exit. It asserts `≥ 5000 − 500` ms, and a diagnostic prints the value. The unlocked run remains only to set a known value for the "nothing changes" check. Case 1 uses the same `openedAt`. `B-rerun3-10-lock-wait-tests.log`: 2/2, "refused 5209 ms after its data dir was open". Negative control: with `timeout: 0` in the built opener, both cases fail; case 2 reports "refused 30 ms after its data dir was open" (`B-rerun3-10-lock-wait-negative-control.log`). Dist restored and diffed identical. Any delay of the marker through the pipe can only shorten the measured wait, so the lower bound cannot pass by mistake |

The non-blocking API-31 comment ("D's and E's secrets stay") was also corrected; it is a comment-only change.

## Findings (round 2; both resolved in round 3)

| Finding ID | Test Path / Scenario | Evidence | Required Action | Classification / Owner |
| --- | --- | --- | --- | --- |
| TR-001 | `application-config-terminal.test.mjs`, the loop "… does not put control characters into the secret" (left arrow, Delete, Ctrl-D, Ctrl-U) | The cases still accept `exit !== 0` with an unchanged secret. The approved behavior since CR-005 / SR-006 is that these keys are ignored and the typed text is saved: exit 0 with an exact value. The loop "… the saved secret is exactly …" asserts that for the same four keys. These four cases are the API-REV-002 regression check from before the behavior was decided. They are now weaker than the approved behavior and duplicate the exact-value cases | Remove the four loose cases. If a key is not yet covered by an exact-value case, move it there (Ctrl-U as `abc\u0015defg` → `defg` is already shaped that way) | `Local Fix`, `/api_e2e_engineer` |
| TR-002 | `application-config-lock-wait.test.mjs`, "a lock held past the bounded wait is refused … after the wait" | l.120-121 compute the wait as (locked run) − (separate unlocked run), with 1.5 s margin. Identical idle runs of the command on this host spread 11.2–16.3 s (`evidence/B-11-config-under-write-load.log`, sample A idle). So the assertion can fail although the 5 s wait happened, or pass by chance on a slow baseline | Measure the wait inside the locked run, from the moment the command reports its data dir open (`Secret vault:` on stderr, as case 1 uses) to its exit. Assert it is at least the bound minus a small margin. Drop the unlocked baseline run, or keep it only for the "nothing changes" check | `Local Fix`, `/api_e2e_engineer` |

Non-blocking notes (no action required):
- API-31's comment says "B's and E's secrets stay" where the code checks D and E.
- `application-config-command.test.mjs` (the implementation's test, not changed by API/E2E in this round) still has its own busy-lock refusal case. Once TR-002 is fixed, the lock-wait file covers the same refusal with timing. Whether to keep both is a later choice, not this review's.

## Follow-ups

- Follow-ups this review added: None.

## Latest Authoritative Result

- Result: `Pass` (CRR-011; round 2 was `Fail`, CRR-010)
- Changed durable test paths reviewed:
  - `autobyteus-application-devkit/tests/application-config-terminal.test.mjs`
  - `autobyteus-application-devkit/tests/application-config-lock-wait.test.mjs`
  - `autobyteus-application-devkit/package.json`
  - `autobyteus-web/tests/e2e/application-setup-header-probe.mjs`
  - `autobyteus-web/package.json`
  - `autobyteus-server-ts/tests/e2e/applications/application-configuration.e2e.test.ts` (API-31)
- Unresolved finding IDs: None (TR-001 and TR-002 resolved)
- Recommended Recipient: `/delivery_engineer`
- Notes:
  - Product code is `421cc837a6` (CRR-009 Pass).
  - Round B's validated package is complete: API-REV-002…005 with all of AC-009…AC-014 proven or closed by decision.
  - FU-009, FU-010 and FU-011 also fail on the base commit and are not this ticket's; FU-010 and FU-011 were already sent as urgent.
