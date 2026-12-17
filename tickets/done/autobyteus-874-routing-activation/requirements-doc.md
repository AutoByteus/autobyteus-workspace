# Requirements: autobyteus-874, Model Routing activation check and stable v1.5.19

- **Status:** Approved by the founder (D-2, 2026-12-17; SR-002). No code change; stable release only.
- **Task:** autobyteus-874 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`. Requested by `/project_task_manager` for the founder.
- **Authorities read:** requirements-engineering.md; the 771 decisions DEC-001/004/007/012; `docs/model-routing-contract.md` § 3. Evidence: [investigation-notes.md](investigation-notes.md).

## Request

- **First:** investigation only, a follow-up to 314 and to 771 DEC-007. "Founder wants routing off until explicitly enabled." Reconcile the UI, the stored setting and the real router calls on v1.5.19-beta.3 against v1.5.17, in isolated instances.
- **Scope update (PM, 2026-12-17):** "proceed with stable v1.5.19 after verification … Inactive without a configured model is acceptable … No change to routing defaults requested … Stop and report before tagging for unexpected activation, a credible critical token/cost regression, competing release, unexpected scope or failed gate. Otherwise have delivery follow RELEASE.md for stable … curated notes since v1.5.17 including permanent log removal and backup warning, routing behavior and native quota/live test limitations … Add to formal requirements."

## Use cases

| ID | Use case | Current behaviour on beta.3 (evidence) | Status |
| --- | --- | --- | --- |
| UC-1 | Fresh install; the router model is not chosen | Effectively off; switch off and disabled; nothing is called (L9) | Accepted ("inactive without a configured model is acceptable") |
| UC-2 | Fresh install; the person chooses the router model and does not touch the switch | **On** (L11) | Needs the founder (D-2) |
| UC-3 | Upgrade from v1.5.17 with a router model chosen and the switch never touched | **On** after the upgrade (L3) | Needs the founder (D-2); this is the stop condition "unexpected activation" |
| UC-4 | Upgrade, or restart, with the switch explicitly off | Stays off (L6, L12) | Works |
| UC-5 | Explicitly on; auto-approve separate | On; auto-approve off by default; a usage limit shows the router's proposal on the card (F-5) | Works as 771 designed |
| UC-6 | Stable v1.5.19 published from the verified candidate | Not started | Held for D-2 |

## Requirements

| ID | Requirement |
| --- | --- |
| REQ-1 | Report how Model Routing turns on, as stored, as shown and as actually used, for UC-1…5 on v1.5.19-beta.3 against v1.5.17, with evidence from isolated instances. **Done:** investigation-notes.md. |
| REQ-2 | Publish **stable v1.5.19** under RELEASE.md from an exact verified candidate, with every release gate passing. No separate deployment, no App Store submission, no change to founder nodes. If another release is running, do not tag. |
| REQ-3 | The curated notes cover everything since v1.5.17, including: the permanent removal of the legacy Model Routing logs at startup, with the backup warning and no rollback; how Model Routing turns on and what it does (per D-2); the change at a usage limit from an automatic switch to a card unless auto-approve is on (F-5); the native-quota and live-test limitations (AC-021/D-25). Missing features (autobyteus-687's unfinished work) are named as not included, not as regressions. |

## Acceptance criteria

| ID | Criterion | REQ / UC |
| --- | --- | --- |
| AC-1 | The investigation report states, with evidence, the result of each live check L1…L12 and the router's call points. | REQ-1, UC-1…5 |
| AC-2 | Before tagging, the activation behaviour of UC-2 and UC-3 matches the founder's decision D-2: unchanged from beta.3, and disclosed in the notes. | REQ-2, UC-2, UC-3 |
| AC-3 | The stable tag's commit is the verified candidate. Every RELEASE.md workflow succeeds and its run URL is reported. The published assets are listed. Stable becomes "latest". There is no duplicate tag. | REQ-2, UC-6 |
| AC-4 | The published notes contain the REQ-3 items. | REQ-3 |
| AC-5 | The ticket completes only when AC-3 and AC-4 are verified on the published release. | REQ-2, REQ-3 |

## Scope Guardrail

- **In scope:** the investigation, D-2 and the stable release. If D-2 needs a code change, that change only (with its tests and docs).
- **Out of scope:** other routing redesigns; autobyteus-687's unfinished features; founder or product nodes; paid provider calls during the investigation.
- **Preserved:** an explicit off stays off; auto-approve stays separate and off by default; with no router model, nothing is called.

## Decisions

| ID | Decision | Owner | Status |
| --- | --- | --- | --- |
| D-1 | Use the released macOS apps as isolated instances, and reuse the recorded fake-runtime e2e results for the call points (load 23–39). | Solution Designer | Decided |
| D-2 | **What turns Model Routing on in stable.** The founder's stated want ("off until explicitly enabled") conflicts with 771 DEC-007, also his ("on by default … the auto approve is by default not enabled"). The PM says "no change to routing defaults requested". With DEC-007, choosing a model turns routing on (UC-2). An upgraded v1.5.17 node with a model chosen and the switch never touched turns on without anyone enabling it (UC-3), and starts spending router tokens. Options: (a) **recommended:** absent = off again, as in v1.5.17. Routing runs only after the person turns the switch on; choosing a model does not turn it on. It is a small server change (one rule, its tests, the contract and page texts), and it fixes UC-2 and UC-3 together. (b) Keep DEC-007 for fresh installs, and protect upgrades with a one-time startup step that stores `false` where a router model is set and the switch was never stored. (c) Keep beta.3 as it is and only disclose it in the notes. | The founder | **Decided by the founder (2026-12-17): (c), release as is.** "If user doesn't configure the router, it's still off, so no worries … Please release a stable version … if people do not configure then it's off by default." DEC-007 stays. The notes must state plainly that choosing the router's model turns Model Routing on, and that an upgraded node that already has a router model chosen is on after the upgrade until its switch is turned off (REQ-3) |
