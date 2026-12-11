# Architecture Review Revision Record — autobyteus-781

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / Architecture Design Complete (2026-12-11) | SR-011, SR-012 | N/A | Fail (Design Impact) | 8.9; category 11 = 7 | AR-001..AR-013 |
| ARCH-REV-002 | Round 2 / SR-013 revision (2026-12-11) | SR-013 | Fail | Fail (Design Impact) | 9.8; category 11 = 8 | AR-001..AR-013 resolved; AR-014 (M), AR-015 (L) new |
| ARCH-REV-003 | Round 3 / SR-014 revision (2026-12-11) | SR-014 | Fail | Pass | 9.9; categories 7, 9 = 9.5 | AR-014, AR-015 resolved; AR-016 (L), AR-017 (L) new, passed to implementation |

## Revision Entries

### ARCH-REV-001 — Server boundary sound; web owners and three phone rules need design

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-781-applications-on-phone/tickets/in-progress/autobyteus-781-applications-on-phone/design-review-report.md`
- Review round and trigger: round 1, Solution Designer handoff (task_size Large, architectural_risk High)
- Triggering role, report path, and finding IDs: Solution Designer, `architecture-handoff.md`; N/A
- Relevant solution revision IDs: SR-011, SR-012
- Prior authoritative decision: N/A
- Current authoritative decision: Fail — Design Impact
- What changed in the review result or what baseline was established: baseline. Server design (phone page pass, resolver fourth form, gate, permissions, secret refusal, `no-referrer`) passes. Web design reuses the wrong owner or none for the page launch (AR-001), link opening (AR-002), setup (AR-003) and icons (AR-007); leaves not-set-up rules (AR-004), the restart signal (AR-005) and the kept page's lifetime (AR-008) to implementation; AC-004 mismatch (AR-006); UC-005 spine attachment (AR-012); removal of `applicationIframe` incomplete (AR-013); Lows AR-009, AR-010, AR-011.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001..AR-013 (High: AR-005; Medium: AR-001, AR-002, AR-003, AR-004, AR-006, AR-007, AR-008, AR-012, AR-013; Low: AR-009, AR-010, AR-011)
- Material classification changes: none (Large / High confirmed)
- Score change and the resolved or new findings behind it: baseline 8.9
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: real phone WebViews unprobed (validation covers); module graph built with madge 8 at `0444abdec0`, reusable while the base is unchanged.

### ARCH-REV-002 — Round-1 findings resolved; feed retention and two interface shapes remain

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-781-applications-on-phone/tickets/in-progress/autobyteus-781-applications-on-phone/design-review-report.md`
- Review round and trigger: round 2, Solution Designer SR-013
- Triggering role, report path, and finding IDs: Solution Designer, `design-spec.md` "ARCH-REV-001 Resolution"; AR-001..AR-013
- Relevant solution revision IDs: SR-013
- Prior authoritative decision: Fail (ARCH-REV-001)
- Current authoritative decision: Fail — Design Impact (one Medium, one Low)
- What changed: every round-1 finding is verified resolved in the spec, the requirements and the code. Two new findings came from walking the revised DS-005 and the interface list.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (M) | Resolved | SR-013 | DS-002; `ApplicationSurface` `presentation`/`launch-state`/`retry()`; file row; surface owns descriptor (`ApplicationSurface.vue:200-203`) |
| AR-002 | Open (M) | Resolved | SR-013 | DS-006 through `applicationLinksStore` opener; phone trust false without read; host sets shown app and controls-open |
| AR-003 | Open (M) | Resolved | SR-013 | `useApplicationLaunchSetup` extracted from `ApplicationLaunchSetupPanel.vue:186-330`; health assessment "refactor: yes"; DS-004 no phone fetch |
| AR-004 | Open (M) | Resolved | SR-013 | `applicationSetupFixPlace`, DS-001 read policy, DS-009 sequence (input shape → AR-015) |
| AR-005 | Open (H) | Resolved | SR-013 | `nodeInstanceId` in the frame; feed service built once per process (`server-runtime.ts:213`, `build-studio-server.ts:289`, `create-application-orchestration-services.ts:205`) |
| AR-006 | Open (M) | Resolved | SR-013 | `requirements-doc.md:100` AC-004 = 401 from the gate |
| AR-007 | Open (M) | Resolved | SR-013 | `ApplicationIconTile` → `useAvatarObjectUrl` |
| AR-008 | Open (M) | Resolved | SR-013 | DS-008; `MobilePairedShell` stays mounted while paired (`MobileRemoteAccessShell.vue:3-14`) |
| AR-009 | Open (L) | Resolved | SR-013 | file rows added |
| AR-010 | Open (L) | Resolved | SR-013 | `implements PhonePagePassReader` with `import type` |
| AR-011 | Open (L) | Resolved | SR-013 | `requirements-doc.md:122,133-134,179` |
| AR-012 | Open (M) | Resolved | SR-013 | DS-007 primary from `revokeDevice` |
| AR-013 | Open (M) | Resolved | SR-013 | Removal plan lists all five readers with replacements |

- New or remaining finding IDs: AR-014 (Medium, category 11: no feed retainer while an app is shown, MP-003); AR-015 (Low, category 7: `applicationSetupFixPlace` input and `readReadiness` shape)
- Material classification changes: none (Large / High)
- Score change: 8.9 → 9.8; categories 1, 3, 5, 6, 9 and 10 back to 10; category 7 = 9.5 (AR-015), category 11 = 8 (AR-014)
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: WebKit user-activation propagation from the app frame (AC-007 must run in the real iOS app); real phone WebViews.

### ARCH-REV-003 — Feed retention and readiness shape resolved; Pass with two Lows

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-781-applications-on-phone/tickets/in-progress/autobyteus-781-applications-on-phone/design-review-report.md`
- Review round and trigger: round 3, Solution Designer SR-014
- Triggering role, report path, and finding IDs: Solution Designer, `design-spec.md` "Review Resolution"; AR-014, AR-015
- Relevant solution revision IDs: SR-014
- Prior authoritative decision: Fail (ARCH-REV-002)
- Current authoritative decision: Pass
- What changed: DS-005 now names the phone's feed retainer and its span. The readiness read has one shape, and the fix place reads the secret state. The phone host wraps `ApplicationKeptPage`. Walking DS-005 and the readiness interface against the code found two writing gaps, both Low.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-014 | Open (M) | Resolved | SR-014 | DS-005 and the ownership map: `MobileApplicationHost` (shell level, whole paired session) retains `getRunningApplicationsFeed()` while Applications or an app is shown, or a page is kept. The store keeps the last `nodeInstanceId` across a release. Checked against `nodeChangeFeed.ts:36-50` (refcount) and `MobileRemoteAccessShell.vue:3-14`. |
| AR-015 | Open (L) | Resolved | SR-014 | One plain `readApplicationLaunchReadiness(appId)` with `requiredSecretMissing`; `applicationSetupFixPlace(readiness)`; per-instance `readReadiness` removed |

- New or remaining finding IDs:
  - AR-016 (Low, category 7): the new type's name collides with the contracts' `ApplicationLaunchReadiness`; the translator and app name are missing from the signature; the composable should use a pure core on the views it already loaded, with no second fetch and its draft-aware gate unchanged.
  - AR-017 (Low, category 9): `parseRunningApplicationsMessage` (`runningApplicationsFeed.ts:11-24`) drops `nodeInstanceId` and is not mapped. Also: `reset()` clears the last ID, and the first frame is not a restart.
- Material classification changes: none (Large / High)
- Score change: 9.8 → 9.9. Category 11 rises 8 → 10 (AR-014 resolved). Category 7 stays 9.5 (AR-015 resolved, AR-016 new). Category 9 goes 10 → 9.5 (AR-017).
- Recommended recipient: Implementation Engineer
- Remaining risks or uncertainty: WebKit user-activation propagation (AC-007 in the real iOS app); real phone WebViews; a component test for the feed retention across screens.
