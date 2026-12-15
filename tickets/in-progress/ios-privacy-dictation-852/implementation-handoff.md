# Implementation Handoff: autobyteus-852 (ios-privacy-dictation-852)

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: direct implementation route (`Small` / `Low`); no architecture review selected
- Requirements doc: `requirements-doc.md` (Approved, SR-002)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md` (SR-001, SR-002)
- Design spec (required on every route): `design-spec.md` (Ready)
- Supplemental task artifacts: `app-privacy-assessment.md` (for 851; the Solution Designer sends it, AC-005); `follow-ups.md` (FU-852-001..003, not fixed here)
- Design review report: `N/A — not applicable`
- Architecture review revision record: `N/A — not applicable`
- Triggering rework report, revision record, or evidence: SR-002 (`solution-revision-record.md`), from API/E2E's `evidence/api-e2e/API-01-statement-check.md` statement 11 (in its worktree `ios-privacy-dictation-852-api-e2e`)

All paths are in `/Users/normy/autobyteus_org/autobyteus-worktrees/ios-privacy-dictation-852/tickets/in-progress/ios-privacy-dictation-852/`. Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/ios-privacy-dictation-852`, branch `codex/ios-privacy-dictation-852`, base `origin/personal` `a7ebaa88b0`.

## Current Implementation Summary

- Implementation cycle: `Rework`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-002` (IR-001 the baseline)
- Related solution revision IDs: `SR-001`, `SR-002`
- Related architecture-review revision IDs: `N/A`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A` (the trigger is API-01 statement 11, before an API/E2E revision entry)
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: API-01 #11

`docs/privacy/ios-mobile-privacy-policy.md` now holds the design spec's target text (SR-002) word for word (commits `10a0fe0428`, IR-001, and `86a8509514`, IR-002):

- a new "Microphone and dictation" section;
- the media cache added to the local-data list;
- a new "Your choices" section;
- "The app contains no analytics or advertising services." added to the developer-data paragraph;
- ", including messages you send," added in the node section;
- "Last updated: December 15, 2026";
- IR-002 (SR-002): in "When it records", "At 10 minutes the app stops by itself and turns what you said into text, as if you had tapped stop."; "Where it goes" begins "When you tap stop, or the app stops at 10 minutes, the recording is sent…". Nothing else changed (IMP-07: 2 lines).

The camera/QR and contact sections are unchanged. The path is unchanged.

**The date:** "Last updated" is December 15, 2026, today's date and the expected merge date. If the merge on `personal` lands on another day, delivery changes that one line to the merge date (REQ-003). AC-004 checks the date at the public URL.

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Small`
- Architecture risk (`Low`/`High`): `Low`
- Design classification section / evidence reference: design-spec.md "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: one Markdown file changed; no code, configuration, build or reader (no test or script references the file: `git grep "ios-mobile-privacy-policy\|privacy-policy\|docs/privacy"` outside `tickets/` finds nothing). The escalation trigger did not fire: the spot checks below agree with every statement checked.
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): `Direct API/E2E` (per `get_handoff_rules`)
- Lightweight implementation self-review completed for the direct route: `Yes` (the statement map below; spot checks at the shipped tag)
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | "Microphone and dictation" section with only investigated facts (REQ-001), including the 10-minute automatic stop (SR-002) | `docs/privacy/ios-mobile-privacy-policy.md` § "Microphone and dictation" | Implemented; identical to the SR-002 target (IMP-06); renders as a level-2 heading on GitHub (IMP-06) |
| UC-002 | Media cache in the local-data list; "Your choices" (REQ-002) | same file: local-data list item 4; § "Your choices" | Implemented (IMP-01, IMP-03) |
| UC-003 | `app-privacy-assessment.md` reaches 851 through the PM (REQ-005) | the Solution Designer's message | Not mine (AC-005); the file is unchanged |
| UC-004 | Camera/QR, node and contact sections keep their meaning; same path (REQ-004) | same file | Camera/QR and contact: byte-identical. Node section: only the approved clause ", including messages you send," (IMP-02) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`. Only the policy file and this ticket's folder changed. No code, Info.plist, privacy manifest, App Store Connect, Android or project rule file.

### Self-review: statements against the shipped source

The statement → evidence map is in design-spec.md (AC-001, AC-002), and every statement in the text has its row. The text adds no fact beyond the target. I re-read these at tag `v1.5.18-beta.3` (`7570ade7f8`), the build-404 source:

| Statement | Checked at the tag | Agrees |
| --- | --- | --- |
| "in the iPhone Settings app, under AutoByteus" | `Info.plist` `CFBundleDisplayName` = `AutoByteus` (the name Settings lists) | Yes |
| At 10 minutes the app stops by itself and the recording goes to the same node (SR-002) | README: "On Stop or at ten minutes the app returns one mono WAV to the page"; `ShellVoiceRecorder.swift:116` calls `finish()` at the limit; `voiceInputStore.ts:241-244`: `limitReached` only shows a notice, then the same `transcribeWithVoiceInput(nodeBaseUrl, audio.wav)` as a tapped stop | Yes |
| Removing a node deletes its entry and cached media | `AppShellCoordinator.swift` `presentRemove`: `savedNodeStore.removeEntry`, then `MediaRangeCache.shared.deleteNode(entry.id)` | Yes |
| Asked at the first tap; leave/call/disconnect ends and discards | `ShellVoiceRecorder.swift`: `AVAudioApplication.requestRecordPermission`; `interrupted` on interruption, on `routeChangeNotification` with `oldDeviceUnavailable`, and on lost input | Yes |
| The app does not use Apple's speech recognition | `Info.plist` has `NSMicrophoneUsageDescription` and no `NSSpeechRecognitionUsageDescription` | Yes |

## Key Files Or Areas

- `docs/privacy/ios-mobile-privacy-policy.md` (the only product-facing change)
- `tickets/in-progress/ios-privacy-dictation-852/implementation-handoff.md`, `implementation-revision-record.md`, `evidence/implementation/`

## Important Assumptions

- The design's A-1 and A-2 stand: the developer runs no node that App Store users connect to, and build 404 is `v1.5.18-beta.3` unchanged.
- The policy goes live before 1.5.18 ships, so "From version 1.5.18" describes the coming version (DEC-004).

## Known Risks

- U-1: a node stopped mid-transcription leaves its temp file. "then deletes it" describes normal operation (design map; FU-852-003).
- If the merge happens on a day other than December 15, 2026, the date must change to that day (see "The date" above).

## Task Design Health Assessment Implementation Check

- Reviewed change posture: Behavior Change (documentation of shipped behavior)
- Reviewed root-cause classification: No Design Issue Found
- Reviewed refactor decision (`Refactor Needed Now`/`No Refactor Needed`/`Deferred`): `No Refactor Needed`
- Implementation matched the reviewed assessment (`Yes`/`No`): `Yes`
- If challenged, routed as `Design Impact` (`Yes`/`No`/`N/A`): `N/A`
- Evidence / notes: the text is the design's target verbatim

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 17): `Yes` (no code touched)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes` (not applicable to a document)
- Canonical shared design guidance was reapplied during implementation, and file-level design weaknesses were routed upstream when needed: `Yes`
- Deviations from a design principle decided during implementation: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes` (no source file; the policy is 53 lines)
- Notes: none

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`
- Design-spec decision reference: design-spec.md "Data Contract / Persisted Data"
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Direct-use evidence or discard/rebuild result, when applicable: N/A
- Migration implementation and focused checks, only when `Migration Required`: N/A
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- This worktree has no `pnpm install`. Every check here ran with plain `node`, `git` or `gh`. Two checks could not run without an install; see Checks Run.

## Test Impact Plan

From TEST-CATALOG.md, before the change.

Picked groups:

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `others` | "Needed when: Every ticket" | — |

Unaffected areas:

- The change is one Markdown file under `docs/privacy/` that no code, script or test reads: every feature group, including `ios-app` and `phone` (the policy is not bundled or linked in the app, S-16).
- No item of "Changes that reach other features" applies: no owner input, tool, behavior, run status, GraphQL type, storage, test infrastructure, prompt, startup or runtime change.

Search:

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| The policy file and its path | `git grep -n -I "ios-mobile-privacy-policy\|privacy-policy\|docs/privacy" -- . ':!tickets'` | None |
| Always-run checks that read Markdown or `docs/` | `grep -rlE "docs/|\.md" <the others group's folders>` | `node-access-boundaries.test.ts` (reads `autobyteus-server-ts/docs/design/node_access_model.md` only); `scripts/test-catalog/*` (reads `TEST-CATALOG.md` only); `scripts/module-cycles/*` (excludes `docs/*.md`: `isCheckInput('docs/design.md') === false`). None reads the policy |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `others` group | `others` | `Still Valid` | — | No test reads the changed file; no test added (the check of a document's wording is the evidence map, AC-001/002, and the public URL after the merge, AC-004) |

- Selected to run: IMP-04, IMP-05 (the parts that run without an install); IR-002: IMP-06, IMP-07

## Checks Run

Evidence is in `evidence/implementation/`. macOS, Node v22.23.1. Load at the checks: 13–22.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | Extract the ```` ```markdown ```` block of design-spec.md § "The Policy Text (target)" and `diff` it with the file | 587c36b124 + the change, committed unchanged as 10a0fe0428 | macOS, `awk`/`diff` | `docs/privacy/ios-mobile-privacy-policy.md` | AC-001, AC-002, REQ-001..003 | Pass | `IMP-01-02-text-and-diff.log` | `IDENTICAL to the design's target text` |
| IMP-02 | `git diff --word-diff=plain a7ebaa88b0 -- docs/privacy/ios-mobile-privacy-policy.md`; `git status` outside `tickets/` | same | git | same | AC-003, REQ-004 | Pass | `IMP-01-02-text-and-diff.log` | Camera/QR and contact: no change marks; node section: only `{+node, including messages you send,+}`; only ` M docs/privacy/ios-mobile-privacy-policy.md` outside the ticket |
| IMP-03 | Render with GitHub's own GFM renderer: `gh api markdown -F text=@docs/privacy/ios-mobile-privacy-policy.md -f mode=gfm -f context=AutoByteus/autobyteus-workspace` | same | `gh`, GitHub API | same | REQ-003; AC-004's heading | Pass | `IMP-03-github-render.html` | 7 headings incl. `<h2 dir="auto">Microphone and dictation</h2>`; `<em>Last updated: December 15, 2026</em>`; 3 lists, 15 items; the issues link is a link |
| IMP-04 | `node ./scripts/guard-web-boundary.mjs`, `guard-localization-boundary.mjs` (from `autobyteus-web`) | same | Node v22.23.1, no install | `autobyteus-web` source (unchanged) | TESTING.md once per ticket | Pass | `IMP-04-guards.log` | `[guard:web-boundary] Passed.`, `[guard:localization-boundary] Passed.` |
| IMP-05 | `node scripts/test-catalog/check.mjs`; `node --test scripts/test-catalog/*.test.mjs` | same | Node v22.23.1, no install | `TEST-CATALOG.md` and the test files | `others` | Pass | `IMP-05-others-node-only.log` | `check:test-catalog: 3637 test files in 65 groups, 718 folder lines; OK`; `tests 27, pass 27, fail 0` |
| IMP-06 | IR-002: extract the design's revised target text and `diff` it with the file; render with `gh api markdown … -f mode=gfm` | a1fd1e1978 + the change, committed unchanged as 86a8509514 | macOS, `diff`, `gh` | the policy file | AC-001, REQ-001, REQ-003 | Pass | `IMP-06-07-sr002-text.log`, `IMP-06-github-render.html` | `IDENTICAL to the design's target text`; 7 headings, 3 lists, 15 items; both new sentences in the render |
| IMP-07 | IR-002: `git diff --word-diff=plain 10a0fe0428 -- docs/privacy/ios-mobile-privacy-policy.md` | same | git | the policy file | AC-003, "nothing else changes" | Pass | `IMP-06-07-sr002-text.log` | only `{+At 10 minutes … tapped stop.+}` and `{+or the app stops at 10 minutes,+}`; `2 2 docs/privacy/ios-mobile-privacy-policy.md` |

- Base merged this round: `No` (base `a7ebaa88b0`)
- Reuse after IR-002 (two sentences in the policy): IMP-06 replaces IMP-01 and IMP-03 for the text and its render; IMP-02 still holds (IMP-07 shows the change is inside the dictation section, so camera/QR, node and contact are as in IMP-02). IMP-04 and IMP-05 stand: they do not read the policy (Test Impact Plan search), so the change cannot reach them.
- Not run, and why:
  - `audit:localization-literals`: it imports packages and this worktree has no install (`ERR_MODULE_NOT_FOUND`). It scans only `autobyteus-web` localization scopes, which this change cannot reach.
  - The module-cycle tests (`scripts/module-cycles/*.test.mjs`): they need `typescript` from the install (all 13 failures in IMP-05's log say so). The check excludes `docs/*.md`.
  - The rest of `others` (server architecture and integration, web `others`, `test-support`): needs an install and builds, and no test there reads the policy (Test Impact Plan search).
  - AC-004 (the public URL after the merge): delivery's.

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces / journeys: the policy page GitHub serves at `https://github.com/AutoByteus/autobyteus-workspace/blob/personal/docs/privacy/ios-mobile-privacy-policy.md`, linked from App Store Connect. No app UI changes.
- Approved references: design-spec.md § "The Policy Text (target)"
- Rendered surface used: GitHub's GFM renderer through its API (IMP-03; again for IR-002 in IMP-06), the same renderer the blob page uses
- Inspected: heading order and levels, the italic date, the three bulleted lists with bold lead-ins, the contact link
- Issues found and corrected: none
- Limitations: the page itself at the public URL can only be checked after the merge (AC-004, delivery)

## Downstream Coverage Hints / Suggested Scenarios

- AC-001/AC-002: read the text against the design's statement → evidence map; my spot checks are in "Self-review" above.
- AC-004 after the merge: the blob and raw URLs on `personal` show "Microphone and dictation" and the merge date.

## API / E2E / Executable Coverage Investigation And Execution Still Required

- None beyond API/E2E's own group pick: the change has no executable surface. The URL check (AC-004) is delivery's, after the merge.
