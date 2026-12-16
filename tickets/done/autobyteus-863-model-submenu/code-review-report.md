# Code Review Report — autobyteus-863

## Review Round Meta

- Review Entry Point: `API/E2E Failure-Origin Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-002: UC-007, REQ-005, AC-006, DEC-004 resolved Beta by the user, Scope Guardrail line 60)
- Investigation Notes Reviewed As Context: not needed; the failure is in the release run, not in the picker paths
- Solution Revision Record Reviewed As Context: SR-002 via `handoff-sr-002.md`
- Design Spec Reviewed As Context: N/A. The release adds no software design, and the failure-origin review does not rebuild one
- Supplemental Task Artifacts Reviewed As Context: `release-deployment-report.md` (DR-001, DR-002), `delivery-revision-record.md`, `follow-ups.md`, `RELEASE.md` (Cutting The Release, Watching The Rollout, Recovery)
- Relevant Solution Revision IDs: SR-001, SR-002
- Design Review Report Reviewed As Context: N/A (direct route)
- Architecture Review Revision Record Reviewed As Context: N/A
- Relevant Architecture Review Revision IDs: N/A
- Implementation Handoff Reviewed As Context: not needed; the failing case does not run picker code
- Implementation Revision Record Reviewed As Context: N/A to this failure
- Relevant Implementation Revision IDs: IR-001 (unchanged; not implicated)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: CRR-001
- Current Review Round: 1
- Review Scope: N/A (failure-origin round)
- Review Scope Evidence (round >1): N/A
- Trigger: API-REV-002 Fail (API/E2E, 2026-12-16)
- Prior Review Round Reviewed: none (direct route; no earlier code review)
- Latest Authoritative Round: 1
- Coverage Investigation Reviewed: `api-e2e-coverage-investigation.md`
- Execution Coverage Report Reviewed: `api-e2e-execution-coverage-report.md` (API-REV-002 section)
- API/E2E Revision Record Reviewed: `api-e2e-revision-record.md`
- Relevant API/E2E Revision IDs: API-REV-001 (Pass, AC-001–005), API-REV-002 (Fail, AC-006)
- Delivery Revision Record Reviewed: `delivery-revision-record.md`
- Relevant Delivery Revision IDs: DR-002
- Failing Case IDs: API-07 and API-09 (AC-006); API-08 is the passing control
- Exact Failing Commands / Execution Mode: from a fresh `git clone --no-local -b v1.5.18-beta.5` (detached `b54f904a43bb`), `python3 <evidence>/API-07-ios-floor.py v1.5.18-beta.5 1.5.18 406` → exit 1. The real job: iOS run 49736469753 attempt 1, job 153232798658, step "Upload IPA to App Store Connect/TestFlight"
- Failure Evidence Paths: `evidence/DR-002-ios-upload.txt`, `evidence/DR-002-rollout.json`, `evidence/API-07-fresh.txt`, `evidence/API-07-ios-floor.py`, `evidence/API-08-recovery.txt`

## Routing Classification Review

- Task size: `Small`
- Architectural risk: `Low`
- Selected route: `API/E2E Failure-Origin Review`
- Independent source review required by the classification: `Failure-origin exception`
- Classification evidence or correction required: none. The release needs no software change, so Small / Low stands.

## Review Scope

- Reviewed: the iOS upload failure of the `v1.5.18-beta.5` rollout. I traced it from the beta base selection, through the tag and the iOS metadata resolver, to the archive and Apple's upload check.
- Files and areas: `scripts/release_versions.py` (next-beta base, lines 159–194), `autobyteus-ios/scripts/resolve-ios-release-metadata.py` (lines 79–98: `ios_marketing_version = semantic_version_core`), the `release-ios.yml` archive inputs (lines 525–526, quoted in API-07-fresh.txt), the tag inventory (`git tag -l`), the upload log excerpt, and the API-07 helper.
- Explicit exclusions: the picker source and tests (AC-001–005 stand on API-REV-001 at 95.7%), the desktop, Android and server rollout (succeeded, 30/30 assets), and the release process itself (Scope Guardrail).

## Use Cases And Behavior Basis

- Approved requirements basis understood: UC-007 / REQ-005 / AC-006 require a release of the user's chosen kind (Beta, DEC-004) on a commit containing the fix, published per RELEASE.md "Watching The Rollout". RELEASE.md counts a release as done only when all four workflows succeed, TestFlight included. A failed pipeline follows RELEASE.md Recovery and must be reported truthfully.
- Behavior-basis status: `Confirmed`. The failing scenario still represents approved behavior.
- Changed or newly discovered behavior: no new behavior. The approved version recommendation in DEC-004 (`v1.5.18-beta.N`, "recompute at tagging") no longer satisfies AC-006 (see F-001).
- Remaining material ambiguity: which successor version the user accepts (see F-001).

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Evidence |
| --- | --- | --- | --- |
| UC-007 | Confirmed | `desktop-release.sh beta` → `release_versions.py next-beta` picks the base as the next patch after the highest stable tag (`v1.5.17`), giving `1.5.18-beta.5`. The tag push starts four workflows. In the iOS workflow, the resolver sets `ios_marketing_version` = the semantic core `1.5.18` (build = run number 406). The upload was rejected with Apple 90186 ("train version '1.5.18' is closed") and 90062 ("must contain a higher version than that of the previously approved version [1.5.18]"). | Apple's approved floor (1.5.18) is state outside the repository. Neither the base selection nor any check before tagging sees it. |

## Supported Product Scenario And Reachability Gate

| Scenario ID | Related IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Entry Surface / Event | Shape | Forward Path / Lifecycle | Expected Outcome | Independent Evidence | Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-007, REQ-005, AC-006, RELEASE.md Watching The Rollout | Operational | Delivery engineer at the user's request | Release the merged fix as a Beta | `desktop-release.sh beta` → tag push → four workflows | Normal | Traced above | All four workflows succeed, TestFlight included | User's SR-002 request and DEC-004 answer; real run 49736469753 | Supported Normal Scenario | Use |
| S-2 | RELEASE.md Recovery ("Ours", "Acting on it") | Contract | Release recovery | A deterministic pipeline failure is fixed forward with the next version, through the Solution Designer on a release request | Recovery steps 1–3 | Explicit Edge | Partial release stays in place; next version is cut | Successor release passes all four workflows | RELEASE.md lines 497–543 | Supported Explicit Edge Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract | Independent Trigger | Forward Path / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | Every `1.5.18[-beta.N]` tag maps to iOS marketing `1.5.18`, which Apple has closed. The default next beta (`1.5.18-beta.6`), a rerun, a higher build, or a `v1.5.18` stable would all be rejected again. A base above 1.5.18 clears the recorded floor. | S-1, S-2 | Real tag push of the user-authorized beta | Upload rejected deterministically → AC-006 cannot be met on the 1.5.18 line | DR-002-ios-upload.txt (90186, 90062); resolver line 98; API-07 exit 1; API-08: beta.6 exit 1, `--base 1.5.19` → `1.5.19-beta.1` exit 0, newest, Android 10051901 > 10051805 | Promote (F-001) | This ticket: Requirement Gap (release recovery scope) | Fix forward with the existing `--base` option. No software change. The successor version needs an owner decision (below). |
| C-2 | Picker implementation defect | S-1 | — | Upload rejects on Info.plist version only; desktop, Android and server succeeded from the same commit | Upload log; DR-002-rollout.json | Reject | — | Not implicated |
| C-3 | Platform/transient failure → rerun | S-2 | — | Apple returns a version rule, not a service error; the same tag gets the same version | 90062 text; resolver is deterministic | Reject | — | A rerun would repeat the rejection; RELEASE.md "Ours" applies |
| C-4 | API/E2E test or environment problem | S-1 | — | API-09 is the real signed job; API-07 reproduces it from a clean clone | API-07-fresh.txt, DR-002 receipt | Reject | — | Evidence is sound. API-07's floor is supplied by hand, so it proves only the comparison, which the report states |
| C-5 | Nothing in the release procedure checks Apple's approved marketing version before tagging. RELEASE.md Recovery step 2 asks for this class of failure to become a local check, a rule or a durable test. | S-2 | This failure | Without it, the next release on the 1.5.18 line, by any ticket, fails the same way | `next-beta` reads only Git tags; no RELEASE.md step names an App Store floor | Promote | Follow-up (FU-004) | Scope Guardrail: "no change to the release process". Fixing forward does not need it, because `--base` exists |
| C-6 | How Apple came to approve 1.5.18 (presumably an external App Store submission of a 1.5.18 beta build after betas 1–4 uploaded on 2026-12-15) | S-2 | — | Affects which version line the user wants, not the classification | Not in the evidence | Hold for Evidence | — | Not needed to route; the Solution Designer may ask the user |

## Findings

### F-001 — The default beta base cannot satisfy AC-006; fixing forward needs a version above 1.5.18 (`Requirement Gap`, Solution Designer)

- Protects: UC-007 / REQ-005 / AC-006, RELEASE.md Recovery.
- Origin: ours (in RELEASE.md's sense: the same commit and version fail again). The cause is not this ticket's code. It is the release version selection meeting App Store state outside the repository. `next-beta` takes the base from Git stable tags (`v1.5.17` → `1.5.18`). The iOS resolver ships the semantic core as `CFBundleShortVersionString`. Apple had already approved 1.5.18 and closed that train. API/E2E's preliminary origin is confirmed.
- Not an implementation defect, not a test, fixture or environment problem, and not transient. It was not detectable in source review, and none was run on this direct route. The checks before tagging do not cover it either: no RELEASE.md step reads Apple's state, so DR-002 followed the guide.
- Why it goes to the Solution Designer and not straight to Delivery: AC-006 is in scope and is blocked. RELEASE.md Recovery step 3 says a release request is fixed "as a new change through the Solution Designer". The approved basis (DEC-004's `v1.5.18-beta.N`) no longer holds. Moving to `1.5.19-beta.1` (or another base) is a version-line choice. It also means the next stable can no longer be `v1.5.18` for iOS. The user should confirm it, or the Solution Designer should record it within the user's Beta direction.
- Proportionate response (no software change): record the chosen successor base in the requirements (e.g., `--base 1.5.19`, currently `1.5.19-beta.1`). Then Delivery cuts it from current `personal` with the existing `desktop-release.sh beta --base …` path. It refreshes the checks before tagging and the tag inventory, confirms the current App Store floor where it can, and runs `API-07-ios-floor.py <tag> <floor> <build>` on the proposed checkout. It watches all four workflows and records the result (API-09 equivalent). Keep `v1.5.18-beta.5` as the recorded partial release. Do not move or delete tags, rerun the iOS job, or merge the picker again.
- Residual risk: API-07 clears only the floor it is given. An approved or closed 1.5.19 train cannot be ruled out without App Store Connect access. Only the next real upload proves admission.

## Follow-ups

- FU-004 (`follow-ups.md`): a check before tagging, or a base-selection rule, that respects the App Store approved marketing version (RELEASE.md Recovery step 2). Outside SR-002. Not urgent by the ticket-scope definition, but it affects the next release from any ticket on the 1.5.18 line, so sending it early is advisable.

## Classification And Routing

- Result: failure origin confirmed. Classification **`Requirement Gap`** (release recovery scope), owner Solution Designer → afterwards Delivery for the authorized fix forward.
- Findings: F-001 (this ticket). Follow-up: FU-004.
- No scorecard (failure-origin round). AC-001–005 and API-REV-001 are unaffected.
- After the fix forward: Delivery records the successor tag. A new API/E2E round is needed only if the Solution Designer requires the API-07 recheck to be owned by API/E2E. API/E2E has already handed the command to Delivery.
