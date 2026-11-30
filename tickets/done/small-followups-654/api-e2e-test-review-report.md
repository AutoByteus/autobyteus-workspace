# API/E2E Test Review Report — autobyteus-654 Small follow-ups

## Review Meta

- Review Round: 4 (round 1: CRR-003, Fail; round 2: CRR-004, Pass; round 3: CRR-006, item P's probe; round 4: CRR-007, delivery's base refresh and the MSP-654-1 rename; round 5: CRR-008, CR-654-T03)
- Trigger: `/api_e2e_engineer`, API/E2E round 1 Pass (API-REV-001, 93%); test commits `d7bd55d7af`, `41baa7e362`; documents and evidence `12efaf8c51`
- Requirements Doc Reviewed As Context: [requirements-doc.md](requirements-doc.md) (SR-001)
- Investigation Notes Reviewed As Context: [investigation-notes.md](investigation-notes.md)
- Solution Revision Record Reviewed As Context: [solution-revision-record.md](solution-revision-record.md)
- Design Spec Reviewed As Context: [design-spec.md](design-spec.md) (K1 R-2/R-7, I1 R-1/R-6, H4 R-9, J1)
- Supplemental Task Artifacts Reviewed As Context: [follow-ups.md](follow-ups.md) (FU-007, FU-008 new); `evidence/API/` (`API-01-RF-01.json`, API-02…API-10 logs)
- Architecture Review Revision Record Reviewed As Context: ARCH-REV-003 (the architecture reviewer's uncommitted file)
- Implementation Revision Record Reviewed As Context: IR-002
- Original Code Review Report: [code-review-report.md](code-review-report.md) (CRR-002 Pass)
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md)
- Current Code Review Revision ID: `CRR-008`
- Coverage Investigation: [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md)
- Execution Coverage Report: [api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md)
- API/E2E Revision Record Reviewed As Context: [api-e2e-revision-record.md](api-e2e-revision-record.md) (API-REV-001)
- Delivery Revision Record Reviewed As Context: N/A
- API/E2E Result: Pass
- Final Validation Confidence: 93%
- Prior unresolved test-review findings rechecked: none
- Project testing guideline(s) applied: TESTING.md: built-server E2E on test-owned roots (`env -i`, `mktemp` HOME); scripted models; browser probes. No conflicts.
- Supported Product Scenario Basis Confirmed: `Yes`

No `src/` change since `06e8f976c1`: `git diff 06e8f976c1..41baa7e362` touches only the five test files below.

## Changed Durable Test Scope

| Durable Test Path | Change | Related Scenario / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/tools/read-file-large-built-server.e2e.test.ts` | Added (RF-01, gated `RUN_READ_FILE_E2E=1`) | REQ-K1 (R-2, R-7) | A real agent turn with the real `read_file`: the whole-file refusal, reading in parts by its continuations, CRLF kept | CR-654-T01 |
| `autobyteus-web/tests/e2e/runtime-switch-probe.mjs` | Updated (RSW-02) | REQ-I1 | Antigravity → native AutoByteus: the preface reaches the native model; one marker row live and after a reload, no preface row | Good: asserts that the case reaches I1's path (`prefaceSent`) |
| `autobyteus-web/tests/e2e/mobile-live-file-refresh-cases.mjs` | Updated (MSP-39, a fifth rewrite) | REQ-J1 | A same-size, same-mtime in-place rewrite is shown on desktop and phone | — |
| `autobyteus-web/tests/e2e/mobile-team-stream-recovery-cases.mjs` | Updated (MSP-124) | REQ-H4 (R-9) | A 40 s turn after a gap: reads continue, no counted failure, no notice, no early replacement; the stream is replaced after the turn | CR-654-T02 (naming) |
| `autobyteus-server-ts/tests/e2e/node-files/node-files.e2e.test.ts` | Updated | REQ-J1 (stale expectation fixed) | The exact version from the file's stat; a same-size rewrite with the old mtime gets 200, the new bytes and a new ETag; the original is restored | The control with the base's `versionOf` fails (304) |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | Case IDs and headers per file |
| Assertions prove approved requirements instead of incidental implementation details | Fail (CR-654-T01) | Strong overall. RF-01: every line once and in order across the parts, continuations on all parts but the last, the refusal with the byte count, CRLF kept. RSW-02: the preface sent, then one marker row live and after a reload, no preface row. MSP-124: no counted failure, no notice, no early replacement, the reply after. node-files: the exact version, and 200 with the new bytes. But RF-01's per-part bound is `≤ 2 MiB + 64 KiB` while its message says "a part within 2 MiB of text" and the product guarantees ≤ 2 MiB. The evidence shows parts of 2,097,147 and 2,097,179 bytes including the ~80-byte note, so the slack isn't needed, and it would hide a cap regression of up to 64 KiB |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass, one note | RF-01's scripted model is a copy of autobyteus-638's: CR-654-T01 (unused copied fields and comment). The LM Studio stand-in records user inputs for RSW-02 |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | Temp roots; `until` deadlines; node-files restores the file in `finally`; MSP-124 ends the turn in `finally` |
| Large files remain coherent and navigable rather than mixing unrelated scenarios | Pass | — |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Fail (CR-654-T01, T02, minor) | RF-01 carries `modelListRequests`/`modelListDelayMs` (never read, never set) under a comment about "RUN-03/04 slow the restore", 638's running-runs cases. MSP-124's temp folder is named `msp121-` (the ID before the rename) |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | Pass | API-01 (RF-01), API-02 (RSW-02), API-03/04 (MSP-39, MSP-124), API-05: 116/119 (MSP-82/87 are FU-003; MSP-105 is FU-007). API-07: node-files rewritten; the terminal test passes with a real-path HOME |
| Test callers and fixtures exercise an independently established supported scenario rather than proving one by themselves | Pass | Each case is a REQ scenario. H2 and H3 aren't driven end to end, honestly reported (millisecond window; the server never sends an invalid snapshot); their specs with failing controls stand |
| Each test enters through its scenario's real trigger and follows the real actor's or event's steps, without a setup real use does not produce | Pass — deviation recorded, reason holds | `utimes` to the old mtime reproduces "within the same second" deterministically. MSP-124's held turn uses the scripted runtime's `untilFile` |

## Findings

| Finding ID | Test Path / Scenario | Evidence | Required Action | Classification / Owner |
| --- | --- | --- | --- | --- |
| CR-654-T01 | `read-file-large-built-server.e2e.test.ts` RF-01 | Line 246-247: `toBeLessThanOrEqual(2 * 1024 * 1024 + 64 * 1024)` under the message "a part within 2 MiB of text"; `API-01-RF-01.json` shows the parts at the cap. Lines 59-61, 75-76: `modelListRequests`/`modelListDelayMs` and the "RUN-03/04 slow the restore" comment, copied from 638 and unused here | Assert each part's text without the note `≤ 2 * 1024 * 1024` (the product's bound). Remove the unused model-list fields and their comment (or reword it, if kept for a reason here). Re-run RF-01 | `Local Fix` / `api_e2e_engineer` |
| CR-654-T02 | `mobile-team-stream-recovery-cases.mjs` MSP-124 | Line `fs.mkdtemp(path.join(os.tmpdir(), 'msp121-'))`: the case is MSP-124 | Rename the prefix to `msp124-` (no re-run needed beyond a syntax check) | `Local Fix` / `api_e2e_engineer` |

## Follow-ups

- Follow-ups this review added: None.
- **FU-007** (MSP-105, a member tap while the history sync mounts the same live Team), checked with the three questions:
  - This change didn't cause it. The error comes from `teamRunOpenCoordinator.ts:61`, unchanged on this branch.
  - H2 changed `openTeamMemberRunFromHistory`, but it retries only on recovery feedback `retry`, so this error passes through as before.
  - The pattern is already known at the base: `mobile-live-reconnect-cases.mjs:237` matches this exact console line.

  Confirmed as a follow-up.
- **FU-008** (`languageDetector.spec.ts`'s Monaco import under load): untouched by this branch. Confirmed.
- FU-003 and FU-006: unchanged.

## Round 2 — Recheck (API-REV-002, test fix `a8c3a42abb`)

| Finding | Status | Verification |
| --- | --- | --- |
| CR-654-T01 | Resolved | Each RF-01 part's text, without the note and its newline, is checked with `toBeLessThanOrEqual(2 * 1024 * 1024)`. The copied `modelListRequests`/`modelListDelayMs`, their GET-handler lines and the "RUN-03/04" comment are gone; `wait` stays, as the harness uses it. Re-run with `env -i` and a real-path HOME: `Tests 1 passed (1)`. The parts without the note are 2,097,069 and 2,097,101 bytes, ≤ 2,097,152 (`API-01-read-file-rf-01-crr003.log`, `API-01-RF-01-crr003.json`) |
| CR-654-T02 | Resolved | MSP-124's temp prefix is `msp124-`; `node --check` passes |

The diff `cce22c91bc..04764b0724` outside the ticket folder touches exactly these two test files (2 insertions, 7 deletions). No source change.

## Round 3 — Item P's probe (API-REV-003, test fix `1f643962da`)

- **Scope:** `remote-nodes-page-probe.mjs`. I reviewed NP-P's one-layout check in CRR-005 (source round 3). Here I review the `text()` helper change.
- **The change:** `text(locator)` still returns null when the count is 0, and now reads with `innerText({ timeout: 2_000 }).catch(() => null)` instead of Playwright's default 30 s wait.
- **Why it is right:** a row's "Checking…" line (`v-if="view.checking"`) is removed when its check settles. Removed between the count and the read, the read waited 30 s, past NP-02's 15 s settle bound (`API-13-nodes-probe-run-1-np-02-race.log`). The product behaved correctly. Treating an element removed in that gap as "not there" says what a count of 0 already says.
- **Loosening, judged acceptable:** a read failing for another reason also gives null. `innerText` waits only for the element to be attached, so for an element that stays it does not fail. The helper's callers poll it (`waitFor`) or compare it with expected text, so a missed read is retried or fails the comparison; an absence check could only pass wrongly for an element attached but unreadable for 2 s.
- **Unchanged:** the other count-then-read (a dialog's error text, line 635) is not on a line that ends by itself.
- **Runs (API-13 run 2):** 14 × Pass. NP-P: the stacked grid below 48rem, the two-column grid at 2560; all 12 measurements `sideways: false`, `ok: true`.
- **Checks (API-14):** the node specs (69), the boundary guards, the audit and the typecheck pass.
- **Result:** Pass.

## Round 4 — The base refresh and the H4 case rename (IR-004, `b947069a37`)

- **The cause:** delivery's base refresh (merge `e751b8b6bc` of origin/personal `393eb49593`) brought autobyteus-674's phone case `MSP-124` beside this ticket's H4 case, which was also `MSP-124`. The case-ID guard (`mobile-shell-case-ids.spec.ts`) refused the duplicate.
- **The rename:** H4's case is now TESTING.md's per-ticket form `MSP-654-1` everywhere in `mobile-team-stream-recovery-cases.mjs`: its `runCase`, the `probe.selected` list, the header, the temp prefix (`msp-654-1-`) and both screenshot names. `git grep` shows no `MSP-124` left in that file. autobyteus-674's `MSP-124` is unchanged.
- **The merge, checked as an exact union.** With the merge base `0fdf69b620`, for every file this ticket changes (217) and every file the base changes (215), I compared the `+/-` lines before and after the merge: all identical. Three files were changed by both sides (`claude-sdk-client.ts` and its unit test, `mobile-shell-probe.mjs`), and both sides are kept in each.
- **Interactions checked:**
  - None of this ticket's tests or web code uses the removed GraphQL fields `restoreAgentRun`/`agentRunCollaborationMemberProjection`. The remaining `restoreAgentRun` names are the service method and the base's test helper.
  - Nothing in the base's code uses a name this ticket removed (`getSessionMessages` in `src`, `ClaudeSessionMessageCache`, `TOOL_INTERRUPTED_NOTE`, `nodeRowLayout`, the old `size`/`modifiedMs` user-file shape).
  - Both callers of `toolActivityDetailSections` pass `t`.
- **Evidence (IMP-27):**
  - the case-ID spec: 4 passed;
  - the web and server typechecks at their baselines;
  - the server and the phone bundle rebuilt on the merged branch;
  - `--cases=MSP-654-1` Pass (40 s hold, 5 reads, 0 failures, 0 notices, recovered with 0 failed attempts);
  - `--cases=MSP-124` Pass (674's case).
- **CR-654-T03 (`Local Fix`, `api_e2e_engineer`; small):** the case list comment at the top of `mobile-shell-probe.mjs` names each case with its ticket (`MSP-119 autobyteus-541`, `MSP-121 autobyteus-669`, `MSP-124 autobyteus-674`). H4's case was never listed there, under either ID, and this ticket edits that file (L9's `openRow`). Add the line `MSP-654-1 autobyteus-654 H4 …` when re-running the H4 evidence.
- **Result:** the rename and the merge Pass. CR-654-T03 is open (a comment line; no re-run beyond the H4 evidence API/E2E owns).

## Round 5 — CR-654-T03 and H4 on the merged branch (API-REV-004, `3621336e81`)

- **CR-654-T03: resolved.** `mobile-shell-probe.mjs`'s case list now has `MSP-654-1 autobyteus-654 H4 …` (4 comment lines, after MSP-119/120's entry, naming its case file). `node --check` passes. It is the only non-ticket change in `1685e756bf..0cc091bb79`.
- **H4 on the merged branch (API-15):**
  - The server dist and the phone bundle were built after the merge; only test files and docs changed since.
  - `--cases=MSP-119,MSP-120,MSP-654-1`: 3 × Pass. MSP-654-1: 40 s hold, 5 reads, 0 failures, 0 notices, no early replacement, replaced 9.9 s after the turn's end with 0 failed attempts, the reply shown.
  - H4's specs: 60 passed.
- **Result:** Pass.

## Latest Authoritative Result

- Result: `Pass` (round 5)
- Changed durable test paths reviewed: the five above, plus `remote-nodes-page-probe.mjs` (rounds 3 and CRR-005)
- Unresolved finding IDs: none
- Recommended Recipient: `delivery_engineer`
- Notes:
  - P's delivery condition is met (CRR-005).
  - Follow-ups to send: FU-002, FU-003 (urgent), FU-005, FU-006, FU-007, FU-008.
