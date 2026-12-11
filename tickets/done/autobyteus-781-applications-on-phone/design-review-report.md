# Design Review Report — autobyteus-781 Applications on the phone

## Review Round Meta

- Upstream Requirements Doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-781-applications-on-phone/tickets/in-progress/autobyteus-781-applications-on-phone/requirements-doc.md` (unchanged since SR-013; AC-004 = 401)
- Upstream Investigation Notes: `…/investigation-notes.md`
- Upstream Solution Revision Record: `…/solution-revision-record.md` (SR-001..SR-014)
- Reviewed Design Spec: `…/design-spec.md` (SR-014, Ready)
- Supplemental Task Artifacts Reviewed: approved UI/UX spec `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/applications-on-phone-781/ui-ux-spec.md`; `follow-ups.md` (FU-781-01..04); `architecture-handoff.md`
- Relevant Solution Revision IDs: SR-012, SR-013, SR-014
- Architecture Review Revision Record: `…/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-003`
- Current Review Round: 3
- Trigger: Solution Designer, SR-014 "resolves both ARCH-REV-002 findings"
- Prior Review Round Reviewed: ARCH-REV-002 (Fail, AR-014 Medium, AR-015 Low)
- Latest Authoritative Round: 3
- Current-State Evidence Basis: base `origin/personal@0444abdec0` (worktree HEAD, unchanged). Round 1's module graph is reused.

## Routing Classification Review

- Task size `Large`, architectural risk `High` (security-boundary change). Independent review required: `Yes`. No correction.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`. The requirements are unchanged since round 2.
- Round 3 re-opened these code paths:
  - `NodeChangeFeed.retain`/release (`nodeChangeFeed.ts:36-50`);
  - `getRunningApplicationsFeed` and its parser (`runningApplicationsFeed.ts:11-56`);
  - `runningApplicationsStore` (`applyMessage`, `reset`);
  - `buildLaunchSetupGateState` (`applicationSetupGate.ts`);
  - the panel's load and notice (`ApplicationLaunchSetupPanel.vue:186-262`);
  - `useApplicationConfiguration.gateInput` (`:176-185`);
  - the configuration contract's secret states (`SET`/`NOT_SET`/`UNAVAILABLE`, `required`);
  - `ApplicationKeptPage.vue`.

| UC ID | Status | Alignment | Evidence | Spines | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | New | Pass | Pass | Pass | Confirmed | AR-016 (Low, wording) |
| UC-002 | New | Pass | Pass | Pass | Confirmed | — |
| UC-003 | New | Pass | Pass | Pass | Confirmed | — |
| UC-004 | New | Pass | Pass | Pass | Confirmed | — |
| UC-005 | New (pass) | Pass | Pass | Pass | Confirmed | — |
| UC-006 | New | Pass | Pass | Pass | Confirmed | AR-017 (Low, missing file row) |
| UC-007..009 | Passing through | Pass | Pass | Pass | Confirmed | — |
| UC-010 | New | Pass | Pass | Pass | Confirmed | — |
| UC-011 | New | Pass | Pass | Pass | Confirmed | AR-016 (Low) |
| UC-012 | New | Pass | Pass | Pass | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose | Linked | Complete | Consistent | Status | Action |
| --- | --- | --- | --- | --- | --- | --- |
| UI/UX spec | Pass | Pass | Pass | Pass | Pass | — |
| requirements-doc.md | Pass | Pass | Pass | Pass | Pass | — |
| follow-ups.md | Pass | Pass | Pass | Pass | Pass | FU-781-02..04 recorded; the Solution Designer sends them when the ticket leaves the team |

## Task Design Health Assessment Verdict

Pass (unchanged).

## Data Contract Verdict

| Record / Message | Fields | Identity/lifecycle | Walked | Checked | Layers follow | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Phone page pass | Pass | Pass | Pass | Pass | Pass | Pass |
| Page descriptor | Pass | Pass | Pass | Pass | Pass | Pass |
| Running feed `nodeInstanceId` | Pass | Pass (one per process) | Pass | Pass | Pass with AR-017: the web parser rebuilds the payload field by field and is not in the file mapping | Pass |
| `APPLICATION_SECRET_OWNER_ONLY` | Pass | Pass | Pass | Pass | Pass | Pass |

## Persisted-Data Transition Verdict

`Not Affected`. Pass.

## Spine Inventory Verdict

| Spine | Verdict | Notes |
| --- | --- | --- |
| DS-001 | Pass | the list reads `readApplicationLaunchReadiness(appId)` per non-running app on each opening of the list |
| DS-002 | Pass | the phone host wraps `ApplicationKeptPage` (record kept), and the surface launches the page |
| DS-003 | Pass | — |
| DS-004 | Pass | — |
| DS-005 | Pass | AR-014 resolved: `MobileApplicationHost` is the retainer for the whole paired session. It holds the feed while Applications or an app is shown, or while a page is kept. The last `nodeInstanceId` survives a release. |
| DS-006 | Pass | — |
| DS-007 | Pass | — |
| DS-008 | Pass | — |
| DS-009 | Pass | the fix place now comes from `readiness.requiredSecretMissing` |

## Boundary Encapsulation Verdict

Pass. The phone retains the feed through `getRunningApplicationsFeed()`, the same refcounted owner the desktop layout uses, and opens no socket of its own.

## Existing Capability / Subsystem Reuse Verdict

Pass. The round-2 suggestion was adopted: the phone host wraps `ApplicationKeptPage.vue`, which already keeps the `ApplicationDetailRecord` (`:19-28`) and now passes `presentation` through, re-emits `launch-state` and exposes `retry()`.

## Ownership Overlap Verdict

| Item | Owner | Holds? |
| --- | --- | --- |
| Feed retention on the phone | `MobileApplicationHost` (one handle) | Pass. `ApplicationFullModeHost`'s unconditional retain does not overlap: retains are counted. |
| Restart fact | `runningApplicationsStore` | Pass |
| Launch readiness of an app | `readApplicationLaunchReadiness` | Pass, with AR-016: its core should be the existing `buildLaunchSetupGateState` and `buildLaunchReadinessNotice`, not a third readiness rule |
| Fix place | `applicationSetupFixPlace(readiness)` | Pass |
| Page launch, links, setup, kept page close | unchanged from round 2 | Pass |

## Dependency Graph Verdict

Round 1's graph at `0444abdec0` is reused. SR-014 adds these web edges:
- `MobileApplicationHost → services/runningApplications/runningApplicationsFeed.ts` (retain). This edge was already listed.
- `→ utils/application/applicationLaunchReadiness.ts`, which reaches `applicationSetupGate.ts`, `applicationLaunchReadinessNotice.ts`, `applicationRestClient.ts` and the contracts package. None of these reaches the mobile components or the application stores' consumers.

No new cycle, back edge or bypass. Pass.

| Break | Adds/extends? | Verdict |
| --- | --- | --- |
| Module cycle | No | Pass |
| Back edge | No | Pass |
| Core → feature | No | Pass |
| Boundary bypass | No | Pass |
| Hidden dependency | No | Pass |
| Unused / missing edge | No | Pass |

## Interface Boundary Verdict

| Interface | Verdict | Notes |
| --- | --- | --- |
| Server interfaces | Pass | unchanged |
| `ApplicationSurface` / `ApplicationKeptPage` `presentation`, `launch-state`, `retry()` | Pass | — |
| `applicationSetupFixPlace(readiness)` | Pass | decides from `requiredSecretMissing` (AR-015 resolved) |
| `readApplicationLaunchReadiness(applicationId)` | Pass (Low) | One shape now (AR-015 resolved). Its wording has three gaps (AR-016): the type name, the translator and app name it needs, and the composable's use of it. |
| `runningApplicationsStore.nodeRestarts` | Pass | — |

## Subsystem Allocation / Reusable Structures / Tightness / File Responsibility / Placement

Pass, except one file missing from the mapping:
- The web feed parser `services/runningApplications/runningApplicationsFeed.ts` (`parseRunningApplicationsMessage`, `:11-24`) builds a new payload from `applications` and `stoppedApplicationIds` only. As written it would drop `nodeInstanceId` before the store sees it.
- The file is in the dependency list (retain) but not in the Target File Mapping (AR-017, Low).

## Removal / Decommission Completeness Verdict

Pass. Per-instance `readReadiness` is gone; the round-2 removals hold.

## Legacy / Backward-Compatibility Verdict

Pass (rule 9).

## Change / Refactor Safety Verdict

Pass.

## Example Adequacy Verdict

Pass. The new example `<ApplicationKeptPage presentation="phone" @launch-state=…>` matches the file row.

## Design Walk Verdict

`Pass`. I redrew DS-005 in call order:
1. `MobileApplicationHost` sits at shell level, mounted while paired (`MobileRemoteAccessShell.vue:3-14`).
2. It calls `getRunningApplicationsFeed().retain()` while Applications or an app is shown, or a page is kept.
3. Each frame arrives (`isConnectedFrame` is true for every frame, so the first frame after a reconnect counts) and goes to `runningApplicationsStore.applyMessage`, which updates `nodeInstanceId` against the last one and runs `closePage` for stopped apps.
4. The host watches for its kept app.

Cases walked:
- **Restart while an app is shown:** the socket closes, the feed retries (`nodeChangeFeed.ts` backoff, capped at 10 s), the first frame carries a new ID, and the restarted screen shows. OK.
- **Restart while released** (run list, no page kept): the first frame after the next retain carries a new ID. No page is kept, so nothing shows, as the UI/UX spec intends. OK.
- **Stop from the computer while shown:** `closePage` runs, then "Stopped from your computer." OK.
- **Network gap:** same ID, no restart fact. OK.
- **First frame ever:** there is no previous ID. The rule "differs from the last frame's" needs a last frame, so it is not a restart. Noted under AR-017 so the test pins it.
- **UC-011:** `readApplicationLaunchReadiness`, then `requiredSecretMissing` (a required secret `NOT_SET`/`UNAVAILABLE`, from the contract's `ApplicationConfigurationSecretState`) gives `computer`, otherwise `phone`. OK.

## Material Premise Validation

- MP-001, MP-002: resolved (round 2).
- MP-003 (feed closed while an app is shown): resolved. The retainer's span covers every screen that reacts to the facts.

## Unresolved Gaps

None.

## Review Decision

`Pass`, with two Low findings for implementation to fix in passing.

## Findings

### AR-016 — `readApplicationLaunchReadiness`: name, inputs and the composable's use (Low)

- Type: Design Impact (wording) · Severity: Low · Category 7 (Interface Boundaries) · New
- Protects: UC-001, UC-011, REQ (readiness rows, fix place); keeps the desktop panel's behavior unchanged (Change Sequence step 3)
- Three gaps; the ownership is right:
  1. The new type `ApplicationLaunchReadiness` has the same name as the contracts package's `ApplicationLaunchReadiness` (`application-sdk-contracts/src/execution-resources.ts:203`). The new file reads that contract type from the launch view, and `applicationSetupGate.ts` and the panel import it. Give the new type its own name (for example `ApplicationLaunchReadinessReading`).
  2. `blockingReason` and `notice` are translated, and the notice names the app (`buildLaunchReadinessNotice({ readiness, views, appName, t })`). The signature `(applicationId)` has neither. Pass `t` and the app name in, or say where they come from.
  3. Build the function on a pure core over the two loaded views: `buildLaunchSetupGateState` with no drafts or saves, plus `buildLaunchReadinessNotice` and the secret states. Then:
     - the reader for rows and DS-009 fetches both views and calls the core;
     - `useApplicationLaunchSetup` calls the core on the views it already loaded, so there is no second fetch;
     - the draft-aware gate (dirty, saving, Check again keeping drafts) stays exactly as the desktop has it.
- Recipient: Implementation Engineer (fix in passing)

### AR-017 — The web feed parser is missing from the file mapping (Low)

- Type: Design Impact (wording) · Severity: Low · Category 9 (Owner-To-File Mapping) · New
- Protects: UC-006, AC-009 (restart fact)
- `parseRunningApplicationsMessage` (`services/runningApplications/runningApplicationsFeed.ts:11-24`) rebuilds the payload with only `applications` and `stoppedApplicationIds`. Without a change, `nodeInstanceId` never reaches `runningApplicationsStore`. Under rule 9 the parser should require the field.
- State in the same change:
  - `runningApplicationsStore.reset()` (run on a node rebind) also clears the last instance ID;
  - the first frame with no previous ID is not a restart.
- Recipient: Implementation Engineer (fix in passing)

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 10 | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 9.5 | AR-016 (L) (AR-015 resolved) |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 9.5 | AR-017 (L) |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — (AR-014 resolved) |

Overall: 9.9 / 10. The pass bar (9.5 in every category) is met.

## Classification

N/A (Pass).

## Recommended Recipient

Implementation Engineer.

## Residual Risks

- **UC-004 on iOS:** the opener requires `navigator.userActivation.isActive` in the `/mobile` page after a tap inside the cross-origin app frame (`applicationExternalLinkOpener.ts:83`). WKWebView was not measured.
  - AC-007 must run in the real iOS app (the design notes this) and in the Android app.
  - If WebKit does not propagate the activation, every phone link is refused with `no_activation`. That returns to the Solution Designer.
- **Real phone WebViews**, and Android `window.open` with `setSupportMultipleWindows(false)`: covered by the validation runs.
- **Retention across screens:** the host's retain must follow the screen and kept-page state reactively. A component test should show that the feed stays open from the list into an app and back, and closes on the run list with nothing kept.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass` (MP-001..MP-003 resolved)
- Score: overall 9.9/10; category 7 = 9.5 (AR-016), category 9 = 9.5 (AR-017)
- Notes: Round 3. AR-014 and AR-015 are verified resolved in the current spec and against the code. Two new Low findings are passed to implementation to fix in passing.
