# Handoff Summary: autobyteus-738 (ios-1515-demo-fixes-738)

## What Was Delivered

The four 734 findings in iOS 1.5.15, plus the flaky scan test from the beta.13 release.

- **D-4:** the demo opens Teams, Orgs and their members.
- **D-3:** the demo's Messages screen shows the messages instead of an error.
- **D-1:** on the phone, focusing the composer or the pairing field does not zoom, and the screen is back in place after the keyboard closes. The desktop composer is unchanged.
- **D-2:** an open run says "Not reachable" when its node goes away, and shows its status again when it returns.
- **FU-REL13-01:** the iOS demo scan test waits for the demo, not for a 0.7 s hint.

## Routing

- `task_size` `Medium`, `architectural_risk` `Low`; direct route. Design and code review: `N/A — not applicable`.

## Integrated State

- Ticket branch `codex/ios-1515-demo-fixes-738`, fast-forwarded to API/E2E's `b381e96c32`.
- Base: `origin/personal` `127bc64358`, already contained and still the tip at delivery. No merge, no rerun.
- Validated app source: `8d84962915`. Later commits change ticket documents, docs and phone-probe test files only.

## Verdict For The Store

**Safe to submit the build from this source: yes** (API/E2E's verdict on `1171aff2e5` / source `8d84962915`; final confidence 96%). It carries to the merge commit because the app source is identical (see the release/deployment report).

It does not cover: iOS 27 (FU-738-002), real iPhone and iPad hardware, or a later tag that holds more commits. The stable tag's own iOS build gets its own short check, with `probe-rerun-guide.md`.

## Store Screenshot Candidates

`evidence/api-e2e/API-05-store-candidates-iphone/` (34, 1320×2868) and `.../API-05-store-candidates-ipad/` (36, 2752×2064), en-US, 9:41. Overview sheets: `evidence/api-e2e/API-05-sheet-iphone.png`, `API-05-sheet-ipad.png`. They are candidates: some show a keyboard or a sheet, so someone picks.

## Release

No release: not asked for, and tagging, `release-ios.yml` and App Store Connect are outside this Task. A beta or stable release is available when the founder wants it. Notes for it: `release-notes.md`.

## Open Items

- Follow-ups: `follow-ups.md`, FU-738-001..005 (004 and 005 are new from delivery).
- Wording note for the Solution Designer: the design spec says "then `messageId` desc"; the node and the demo order `messageId` ascending at an equal `createdAt`. No user-visible effect.
- DEC-002 says every other `/mobile` field is already 16 px. The phone's own fields are; the shared model-settings drop-downs on New run and Settings are 14 px (FU-738-004).
- Proposed guide fixes: docs sync report.
