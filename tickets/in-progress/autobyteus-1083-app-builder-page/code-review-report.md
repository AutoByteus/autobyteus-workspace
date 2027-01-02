# Code Review Report: autobyteus-1083

T = this ticket folder, W = `autobyteus-web`, S = `autobyteus-server-ts/src`.

This round looks only for the origin of two failures found by API/E2E. The full source review and its scorecard are rounds 1 to 3 (CRR-001 to CRR-003); the last one is this file at `cef1d331be`.

## Review Round Meta

- Review Entry Point: `API/E2E Failure-Origin Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-009)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-009), DS-004, DS-005, DS-007
- Relevant Solution Revision IDs: SR-003, SR-005 to SR-009
- Relevant Architecture Review Revision IDs: ARCH-REV-002, ARCH-REV-004
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Relevant Implementation Revision IDs: IR-001 (origin), IR-004 (current)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: CRR-004
- Current Review Round: 4
- Review Scope: `N/A` (failure-origin round)
- Trigger: API/E2E result Fail, API-REV-001
- Prior Review Round Reviewed: 3 (CRR-003, Pass)
- Latest Authoritative Round: 4
- Coverage Investigation Reviewed: `api-e2e-coverage-investigation.md`
- Execution Coverage Report Reviewed: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed: `api-e2e-revision-record.md`
- Relevant API/E2E Revision IDs: API-REV-001
- Delivery fields: N/A
- Failing cases: API-05F (AC-015), API-05M (AC-014, AC-016)
- Exact Failing Commands / Execution Mode: built server and Nuxt dev, one Chrome 159, `npm run install:app -- --autobyteus-data <test data>` from a terminal; steps in `evidence/API-05-refusal.txt`
- Failure Evidence Paths: `evidence/API-05-refusal.txt`, `evidence/API-05-bad-open.png`, `evidence/API-05-menu-open-window.png`, `evidence/API-05-menu-fresh.png`
- Reality check:
  - **05F:** a person whose App Builder has just installed a version AutoByteus refuses clicks the link in an earlier message to see what is wrong. An ordinary act, no coincidence. Only the text of the message was scripted, nothing was held or delayed.
  - **05M:** a person has Applications open while the App Builder's agent, or he in a terminal, installs the app. An ordinary act, no coincidence, nothing scripted.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `API/E2E Failure-Origin Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none

## Review Scope

- Reviewed: the path from a link or card to the app's page, and the path from the catalog notice to the card, at `7584353503` (HEAD `53ddf406b0` adds tests and documents only); the same places on the base `6db0e7a26c`.
- How established: both failures were **reproduced** by API/E2E, twice each. I found the causes by **reading**; each chain below is complete in the code, so I ran nothing more. Points marked "by reading" were not run by anyone.
- Not reviewed: the changed tests. They get their own review after a pass.

## Use Cases And Behavior Basis

- Both scenarios are still approved behavior:
  - UC-004: "The app can't run: its page says why". UC-008: "the app's page with the reason". AC-015 names the message's link too.
  - REQ-016, UC-014, AC-014: list, Applications page and link of an open window follow within 2 seconds, without a reload. AC-016: the menu's "other entries are there as before".
- Behavior-basis status: `Confirmed`. No change of the requirements is needed.

## Findings

### CR-008: The page of a refused app says "Application not found" (`High`, category 1; API-05F)

- Protects: UC-004, UC-008, UC-010, AC-015.
- Cause:
  1. `W/composables/useApplicationLinks.ts` resolves a link among the runnable **and the refused** apps. Right: a refused app is still installed.
  2. `W/composables/useApplicationOpening.ts` can't read the readiness of a refused app and goes to `/applications/<id>`, trusting that "the settings page shows the reason for the failed read".
  3. `W/components/applications/ApplicationShell.vue` knows only `getApplicationById`. The server's `application(id)` answers null for a refused app, so the page shows "Application not found". The reason is already in the window, in `applicationStore.unavailableApplications`.
- Origin: **implementation defect of this ticket** (IR-001). On the base the page says the same, but nothing led there: a refused app stands only on its card in Applications. The new link is the first way to it. The design says only "the app's page opens"; the requirement says what must stand on it.
- Close relatives, by reading:
  - The page is already open when the app becomes refused: the list read drops its detail record, so a working settings page turns into "Application not found".
  - The other way round: a repaired app gets no detail record from the list read, so the page would stay wrong until it is opened again.
  - On the phone the same link gives "Couldn't open" without the app's name, and the server's "Application '<id>' was not found." (`useMobileApplicationOpening.ts`, `S/application-platform/launch-configuration`).
- Required action:
  - The page of an installed app that AutoByteus refuses names the app and says why, with the words of its card (`useApplicationRefusalReason`; the exact detail for the owner only). "Application not found" stays for an app that isn't installed.
  - It follows when the app is refused or repaired while the page is open.
  - On the phone the same link names the app and gives the reason the phone's list already gives.
  - If this needs new words or a new layout, ask the Solution Designer; don't invent them.
- Tests: the page for a refused app, for one that isn't installed, and for both changes while it is open; the phone's link.
- Classification: `Local Fix`, implementation engineer.

### CR-009: An open Applications page gets the new card but not what it came from (`Medium`, category 1; API-05M)

- Protects: UC-014, REQ-016, AC-014, AC-016.
- Cause:
  1. `W/stores/runningApplicationsStore.ts:59-61` answers the catalog notice with `applicationStore.fetchApplications(true)` alone.
  2. The card's source, Reload and Remove… come from another list: `packageOf` in `W/pages/applications/index.vue` looks in `applicationPackagesStore`, and without a row there the card offers Settings only (`ApplicationCard.vue`, `canReload`, `canRemove`, `sourceLabel`).
  3. That list is read when the page opens, on Refresh, after the window's own actions, and when the window gets the focus. While he stays in the window, as when the App Builder installs for him, none of these happens.
- Origin: **implementation defect of this ticket** (IR-001). The notice is new, and it refreshes one of the three lists the page joins. DS-007 in the design names only the app list, so the design didn't point it out; no owner or contract has to change.
- Close relative, by reading: the page's third list, AutoByteus's own list (`applicationListingStore`), isn't read again either. An app from it that another window installs, updates or removes keeps its old entry here: still offered under "Available to install", still with "Update to …", or missing there after a removal.
- Required action:
  - While the Applications page is open in an owner's window, a catalog notice brings everything the cards are made of up to date, within the 2 seconds of AC-014. For AutoByteus's list the node's answer from memory is enough (`read(false)`).
  - A window without the owner's rights asks for none of the owner's lists, and a closed page asks for nothing.
  - `applicationsPageStore` already joins the three lists and is the natural owner. The feed's store should not learn about packages.
- Tests: with real stores, a notice while the page is open: owner, not owner, page closed.
- Classification: `Local Fix`, implementation engineer.

## Was It Detectable In Source Review?

Yes, both. This is a gap in my review, not only runtime behavior.

- **CR-008:** CRR-001 confirmed UC-004, UC-008 and UC-010 with "a failed read → settings" and stopped there. `resolve()` names `unavailableApplications` in plain sight; the last step, what the page shows for such an app, was not followed.
- **CR-009:** CRR-001 confirmed UC-014 up to `fetchApplications(true)`. What else the card on that page reads was not asked.

Category 1 of the scorecard in CRR-003 (10) was therefore too high: with these findings it is 7. The next source review scores it anew. The other categories are not affected.

## Follow-ups

- Follow-ups this review added: None. Both failures, with their relatives, belong to this ticket: they are in code the ticket added, or block its criteria.

## Classification

`Local Fix`, for both.

## Recommended Recipient

`/implementation_engineer`, by the rule for an API/E2E failure whose origin is an implementation defect. After the fix: source review, then API/E2E, which starts with 05F and 05M.

## Residual Risks

- API/E2E's results outside these two cases stand and can be reused where the fix doesn't touch them.
- Still open there, on the corrected source (DEC-017): the desktop walk, the production demo build, the paired phone (AC-001, AC-009), and the change from a finished part to Ready (AC-007).

## Latest Authoritative Result

- Review Decision: **Fail**
- Findings: CR-008 (High), CR-009 (Medium)
- Score: not scored in this round; category 1 of CRR-003 is corrected from 10 to 7
- Failure Origin: implementation defects of this ticket, both missed in source review
- Recommended Recipient: `/implementation_engineer`
