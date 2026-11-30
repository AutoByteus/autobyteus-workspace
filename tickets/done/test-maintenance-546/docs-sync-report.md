# Docs Sync Report

## Scope

- Ticket: `test-maintenance-546` (Project Task `autobyteus-546`), **Round A** (test, probe, fixture and asset items; Rounds B and C are separate deliveries, DEC-001)
- Trigger: API/E2E `API-REV-001` passed (direct low-risk route, `Medium`/`Low`), 2026-11-30
- Bootstrap base reference: `origin/personal` `0fdf69b620`
- Integrated base reference used for docs sync: `origin/personal` `56fb340b4a`: first `a6fbab07eb` (autobyteus-674, the person's own avatar) merged as `2da617c87d` in DR-001, then `56fb340b4a` (autobyteus-680, the Windows launcher fix) merged as `5188eea835` in DR-002; no conflict either time
- Post-integration verification reference: head `5188eea835` (the cases and results are in `release-deployment-report.md`, "Initial Delivery Integration Refresh" and "DR-002")

## Why Docs Were Updated

- Summary: Round A changed tests, probes, fixtures and the iOS icon set; **no product source changed**. The long-lived docs that describe how this repository is tested are `TESTING.md`'s, and the ticket (API/E2E's document) already updated it in three places. Delivery's sync checked those edits against the final code, and searched every other doc for what the ticket changed (the icon slots, the phone probe's case-ID form, the episodic catalog, the faithful-ledger rule).
- Why this should live in long-lived project docs: the three new testing rules (a per-ticket phone case ID, the file-event helper names, the derived episodic catalog) apply to every later ticket that adds a phone case or fingerprints `memory/`.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result (`Updated`/`No change`/`Needs follow-up`) | Notes |
| --- | --- | --- | --- |
| `TESTING.md` | the ticket's own rules (A3, A6, A11) and the faithful-ledger rule A10 follows | **Updated by the ticket** (not by delivery); checked: no change needed | Three additions: (1) the phone probe's new-case ID `MSP-<ticket>-<n>` (e.g. `MSP-546-1`), existing `MSP-<n>` IDs stay, duplicates refused before the probe starts (`tests/e2e/mobile-shell-case-ids.mjs`, its spec); (2) the file-event helpers by name: `os-file-event-probe.ts` (`labelFileEventTimeout`, `osDeliversFileEvents`) and `os-latency-under-load.ts` (`OS_FILE_EVENT_WAIT_MS`, `FILE_EVENT_TEST_TIMEOUT_MS`, `SERVER_UNDER_FSEVENTS_LOAD_TEST_TIMEOUT_MS`); (3) "Derived episodic catalog": `memory/episodic/` is derived, so suites that fingerprint `memory/` leave it out. Delivery grepped each name in the code: all five exports exist. The merged base (autobyteus-674) added a phone case `MSP-124` in the old form, and the guard's fourth spec test reads the real merged probe and its case modules and finds no duplicate. The faithful-ledger rule (line ~378) still matches `faithful-upgrade-ledger.ts` after A10 added `SERVER_OWN_PATHS` and `skipFolder` there; those are helper details, and the episodic part of them is the third rule above. |
| `DESIGN.md` | rule 11 (tests follow the code) and any prompt or test-only-surface rule | No change | The ticket follows rule 11 (the tests follow their owners' current behavior); no product design changed; the removal of the two test-only GraphQL fields (REQ-009) is Round B. |
| `RELEASE.md` | the ticket's iOS asset change (A7) and the release checks that read the icon set; **it also gained a paragraph from autobyteus-680 (the public launcher is served from `personal`) in the DR-002 base** | No change by this ticket | RELEASE.md names `ios-icon:check` and the iOS release contract check; both pass on the 14-slot set (`API-03-ios-icons.log`); no release step changed. |
| `autobyteus-ios/README.md` ("App icon") | A7 removed four iPad @1x slots | No change | It states how the set is generated and checked (`ios-icon:build`, `ios-icon:check`), not a slot count; a repository search for "18 slots", `AppIcon-ipad-…@1x` finds only the remaining `@2x` entries in `Contents.json`. |
| `autobyteus-server-ts/docs/modules/agent_orgs.md` ("Delegation") | A2's OT-1 expects the delegating run per kind | No change | The doc already says "a delegation by a unit's agent names the unit run as its delegating run", which is what the test now asserts. |
| `autobyteus-server-ts/docs/design/node_access_model.md` (NA-3, NA-4) | A4's `studio-server-http-contract` asserts 403 outside a container and 200 inside one | No change | The case follows NA-3 (client address) and NA-4 (container admits every arrival); the doc is right. |
| `autobyteus-server-ts/docs/modules/agent_memory.md` (episodic catalogs) | the derived-catalog rule in TESTING.md | No change | It already lists `memory/episodic/` as the node's derived catalogs, not run data. |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `TESTING.md` | Addition (by the ticket, A3, A6, A11) | the three rules above | later tickets follow them |
| *(none by delivery)* | — | Delivery changed no long-lived doc | the ticket's edits are accurate against the merged code |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| A phone probe case ID is per ticket | two parallel tickets cannot meet on one ID when their branches merge | `requirements-doc.md` REQ-008, A11 | `TESTING.md` |
| `memory/episodic/` is derived | a suite that proves "nothing changed" under `memory/` must leave it out | DEC-002, A3 | `TESTING.md` |
| The file-event helpers | a watcher test labels a timeout instead of failing as a product bug under load | A4, A6 | `TESTING.md` |
| A shell's `AUTOBYTEUS_*` variables beat a suite's `.env` | already stated by TESTING.md ("E2E runs inherit the shell"); A1 made the suite robust to it | A1 | `TESTING.md` (existing) |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| The four iPad @1x app-icon slots and their PNGs (`AppIcon-ipad-20x20@1x`, `29x29@1x`, `40x40@1x`, `76x76@1x`) | nothing: iOS 17 has no 1x iPad; 14 slots remain | `Contents.json` itself; `ios-icon:check` ("all 14 slots match the logo") |
| The probe's in-file duplicate-ID check | `tests/e2e/mobile-shell-case-ids.mjs` with a spec | `TESTING.md` (the case-ID rule) |

## No-Impact Decision (Use Only If Truly No Docs Changes Are Needed)

- Not used for the whole report: the ticket updated `TESTING.md`. For delivery's own part: **no further doc change was needed**, as the table shows.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: verify from evidence, archive the Round A ticket, finalize on `origin/personal` without a release, update the founder's checkout, clean up.
- Notes: `follow-ups.md` FU-002 (the stale comment in `runs-in-container.ts`) is a code comment in product source that this test-only round does not touch; it stays a follow-up, as do FU-001, FU-003, FU-004 and FU-005 (the chat model menu's runtime rows reorder while it is open, found in IR-003's re-validation: a product matter for the Solution Designer, not a doc). They are the Solution Designer's to send.
- DR-002: the second base merge brought two files (`RELEASE.md`, a launcher script); no doc this ticket changed or checked is affected (`TESTING.md` was not touched by that merge, and no file of this ticket's changed docs overlaps).
