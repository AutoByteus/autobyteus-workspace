# API/E2E Test Review Report — autobyteus-1029

Ticket files are relative to this folder; test paths to `autobyteus-web/tests/e2e/`.

## Review Meta

- Review Round: 1
- Trigger: API-REV-001 Pass, test diff `dc354605db..5356e222f5`, HEAD `203173a29b` (worktree clean)
- Context: `requirements-doc.md`, `investigation-notes.md`, `solution-revision-record.md` (SR-002), `design-spec.md`, `architecture-review-revision-record.md` (ARCH-REV-002), `implementation-revision-record.md` (IR-001); no supplements
- Original Code Review Report: `code-review-report.md` (CRR-001 Pass)
- Code Review Revision Record: `code-review-revision-record.md`; current revision: CRR-002
- Coverage Investigation / Execution Report / Revision Record: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-revision-record.md`
- API/E2E Result: Pass; Final Validation Confidence: 97.0% (minimum 95%)
- Prior unresolved test-review findings rechecked: none exist
- Project testing guideline applied: `TESTING.md`, `TEST-CATALOG.md`; one discrepancy, see Header Lines
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

| Durable Test Path | Change | Related | Coherent Test Responsibility |
| --- | --- | --- | --- |
| `app-pages/application-chat-message-box-probe.mjs` | Updated | UC-001, UC-004; AC-001, AC-004 | Picker choice, draft and one dictation through both switches, at 1280 and 320 px |
| `app-pages/application-computer-viewer-probe.mjs` | Updated | UC-002, UC-004, UC-005; AC-002, AC-005, AC-006 | Chinese words and ends; same control connection through a switch; own language; end of listening |
| `app-pages/application-name-language-probe.mjs` | Updated | UC-004, UC-006; AC-004, AC-007 | Reading place, draft and step words through Settings on a built node |
| `helpers/garden-chat.mjs` | Added | same | The stored conversation and the reading check |
| `helpers/bilingual-application-page.mjs` | Updated | same | Mounts the chat in the shared page |
| `phone/mobile-applications-1001-cases.mjs` | Updated | UC-001; AC-001 | MSP-1029-1: Chinese chat on a paired phone with an English browser |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names | Pass | Cases sit beside their surface's existing ones. Header Lines below |
| Assertions prove approved requirements | Pass | CV-17 checks the same open control stream object and typing before and after (`ab`), not only a count. The reading check needs the English step to wrap and the Chinese not to, a scroll change over 40 px, the same first entry and all 32 replies |
| Reading check not weakened by `5356e222f5` | Pass | The bound per switch went from under 1 px to 0.5 px, and both directions now need the reflow. It compares with the place just before the switch, as AC-004 asks. API-11 gives the same half-pixel rounding in a plain scroller without the SDK |
| Fixtures and helpers reused | Pass | One page and one conversation for the built node and the phone |
| Isolation and determinism | Pass | Own page and context per case, no fixed waits in the added code, scripted voice answers only the panel's requests |
| Browser errors decide the result | Pass | Added message-box pages feed `browserErrors`; viewer cases name their expected errors |
| Large files remain coherent | Pass | |
| No stale, duplicated or disabled tests | Pass | Existing English cases kept |
| Agrees with investigation and evidence | Pass | API-05 101, API-06 19, API-07 15 cases (third run, at `5356e222f5`), API-08 repeat, all Pass. The failed second API-07 run is recorded with its cause |
| Reality check and real trigger | Pass | Settings switch, pairing and typing are real; only history, voice and the screen's far end are scripted |
| Added or moved tests in their group's folder | Pass | No new test file; the added file is a helper |
| Changed tests within the group pick | Pass | `app-pages`, `phone`; outside: None |
| Catalog check | Pass | `pnpm check:test-catalog`, run by me at `203173a29b`: 3782 files, 80 groups, OK |
| Group Evaluation | Pass | `app-sdks` 50, `app-pages` 88, `phone` 113: one feature each; right |

### Rejected observation

API-08's image shows the replies in a serif font and the panel's own words in another. I measured the fonts in Chrome: this happens only when a page sets no font at all. Messages (`lang=""`) keep the font they had before the change; with `system-ui` all text has one font. The test page sets no font on its body. Not a defect.

## Findings

None that blocks.

### Header Lines (Low, for delivery's documentation sync)

`TESTING.md` ("Do not add") puts a probe's cases in its file header. Comments only; no test result depends on them, so a further round is not proportionate:

1. `app-pages/application-chat-message-box-probe.mjs:10-11`: "Every case runs on a page that styles … and on one that does not, at 1280x850, 390x720 and 320x575" is no longer true. Add `MB-picker-<width>` and `MB-voice-<width>` (autobyteus-1029 AC-001, AC-004; 1280 and 320 px wide, plain page).
2. `phone/mobile-shell-probe.mjs`, beside the line of `MSP-1003-1`: add `MSP-1029-1` (autobyteus-1029 AC-001: the chat in Chinese on a paired phone with an English browser; `mobile-applications-1001-cases.mjs`).
3. `phone/mobile-applications-1001-cases.mjs:3`: the same case after `MSP-1003-1`.
4. `app-pages/application-name-language-probe.mjs`, the line of `NL-03`: it also keeps the chat's draft and reading place (autobyteus-1029 AC-004).

## Follow-ups

- Follow-ups this review added: None. FU-002 (narrow page in the phone emulation) is rightly outside: the same picture existed before this change.

## Latest Authoritative Result

- Result: **Pass**
- Changed durable test paths reviewed: the six above
- Unresolved finding IDs: None; four header lines for delivery
- Recommended Recipient: `/delivery_engineer`
- Notes: `origin/personal` is at `d6fa808bec` (autobyteus-158, server definition saves). It shares no file with this change outside `tickets/`; delivery takes it in.
