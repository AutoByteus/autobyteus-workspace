# API/E2E Coverage Investigation

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (this ticket folder)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md` (SR-001)
- Design Spec: `design-spec.md`
- Supplemental Task Artifacts: `follow-ups.md`
- Design Review Report: `N/A — not applicable`
- Architecture Review Revision Record: `N/A — not applicable`
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (IR-001)
- Code Review Report: `N/A — not applicable`
- Code Review Revision Record: `N/A — not applicable`
- Delivery Revision Record: `N/A`
- Relevant Delivery Revision IDs: `N/A`
- API/E2E Revision Record: `api-e2e-revision-record.md` (created after the first completed result)
- Current API/E2E Revision ID: `N/A`
- Current Investigation Round: 1
- Trigger: `/implementation_engineer` handoff of IR-001 (Small / Low, direct route)
- Prior Investigation Reviewed: none
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

On the phone (`/mobile`), Settings > Team settings: a tap on a member opens that member's runtime, model and model settings under its row; Save stores the change for that member only (REQ-001 to 003). A member is changeable exactly when the existing rule allows it (REQ-004). Save is off while any changed member has no model (REQ-005). Team-wide editing is unchanged (REQ-006). Scope: started Teams and delegated Team copies. Store, lock rule, node, desktop, Org members, wording: unchanged. Design: view-only change (`MobileRunSettings.vue`, new `MobileTeamMemberRow.vue`, `idPrefix` on `MobileRuntimeModelRows.vue`).

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-006.
- Real-use scenarios added from investigating the implemented behavior:
  - UC-001/002, the point of a saved member setting: the next message to that member starts it on the saved runtime and model. Trigger: the user sends from the phone after Save. Also back to the first runtime (TESTING.md Rule 10), with a node restart between that Save and its message.
  - UC-002: a member is started by a message (a teammate agent or another window) while the user has an unsaved edit for it open on the phone. Trigger: a message to the member over the Team's stream.
  - UC-001 refusal: the member is started while the Save request is in flight (slow phone network), so the node refuses. Trigger: the Save request is held in the browser, the member is messaged, the request is released.
  - UC-001 on a delegated Team copy: the PTM delegates a Team, the user opens one of its members and its Team settings, and changes another member.
  - On the founder's own kind of device: the Android app (WebView shell) paired with a node, real touch.
- Scenarios that fit no listed use case: `None`.
- Scenarios the designer rejected as unsupported or contrived: `None` recorded.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 stopped Team, one member | New | requirements UC-001, AC-001, AC-002 | Prove on the real surface, with the node read |
| UC-002 member stopped while the Team runs | New | UC-002, AC-003, AC-004 | Real surface for lock, save, and start-while-editing |
| UC-003 running or idle member | New | UC-003, AC-003 | Real surface: locked with the sentence |
| UC-004 Team and member in one edit | New | UC-004, AC-006 | Real store unit; one real-surface pass with the node read |
| UC-005 Team-only edit | Passing through | UC-005, REQ-006 | Existing MSP-729-1 and MSP-61 to 72 unchanged |
| UC-006 This agent, agent run, Org member, other node | Passing through | UC-006 | Existing MSP-61 to 72 |
| `MobileRuntimeModelRows` `idPrefix` (New run shares it) | Refactored | design spec | New run phone cases still find the default ids |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | No | unchanged | — | — | — |
| API / transport / contract | No (new caller only) | the phone now sends member patches through the existing Team save | MSP-896-1 reads the node before and after | The node accepting a phone credential's member save, and starting the member on it | Phone probe |
| Frontend component / state | Yes | phone view and member row | component specs on the real store | mocked catalog, live state and node | Phone probe |
| Browser integration / user journey | Yes | touch journey on the production phone bundle | MSP-896-1 | delegated copy; start-while-editing; refusal; Android engine | Phone probe, Android emulator |
| Authentication / session / permissions | No | phone pairing unchanged | probe pairs a phone | — | — |
| Desktop renderer / web-equivalent UI | No | desktop files unchanged | diff | — | — |
| Desktop shell | No | — | — | — | — |
| Process / lifecycle | Yes (consumption) | live member state drives the lock; saved config drives the next start | unit specs mock the live state | start-while-editing and next start on the real stack | Phone probe |
| Persisted-data transition | No | same stored fields | — | — | — |
| Worker / queue / distributed | No | — | — | — | — |
| External integration | No | runtimes unchanged | — | A scripted runtime proves transport, not a provider's answer; the runtime start code is unchanged | — |

## Project Execution Discovery

- Assigned task worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/phone-team-member-edit-896`, branch `codex/autobyteus-896-phone-team-member-edit`, base `4f85e08da4`, code commit `90a1a027b9`, HEAD at start `3b05939d9b`.
- Project type: Nuxt web app (phone bundle), Node server, Android WebView shell.
- Testing guideline: `TESTING.md` (worktree root); catalog `TEST-CATALOG.md`.
- Conflicting or unclear instructions: none.
- Changed build-input paths: `None` (no manifest, lockfile, workflow or build configuration changed). No fresh-start build case.
- Secrets needed: `N/A` (scripted runtimes only).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | layers, environments, rules | phone behavior is proven on the phone bundle (`test:e2e:mobile-shell`); new phone cases take `MSP-896-<n>`; probes under `env -i`; one heavy run at a time; own emulator, `-no-window`, own `-port`; Rule 10 there and back |
| `autobyteus-web/tests/e2e/phone/mobile-shell-probe.mjs` header | probe | `--cases`, fresh `--output-dir`, `--hold` keeps the stack and prints an emulator pairing link; needs server build and `build:mobile-web` |
| `autobyteus-android/README.md`, `docs/android_mobile_access.md` | Android app | `./gradlew :app:assembleDebug`; pair by sharing the link text into the app |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Server build | worktree | `pnpm -C autobyteus-server-ts build` (done by implementation from this tree; server source unchanged) | Node 22 | probe's own check | — |
| Phone bundle | worktree | `pnpm -C autobyteus-web build:mobile-web` | rebuilt here from the committed tree | exit 0 | build output |
| Probe stack (2 nodes, browser) | worktree | `env -i … pnpm -C autobyteus-web test:e2e:mobile-shell --cases=… --output-dir=…` | free ports, temp root | node health | probe removes it; check its cleanup receipt |
| Android debug app | `autobyteus-android` | `ANDROID_HOME=… ./gradlew :app:assembleDebug --no-daemon` | installed SDK | APK exists | build output |
| Own emulator | — | `avdmanager create avd` from `system-images;android-35;google_apis;arm64-v8a`; `emulator -avd … -port … -no-window` | own serial only | `sys.boot_completed` | `adb emu kill`, delete own AVD |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Teams, delegated copies, scripted runtimes | probe stack (`Phone Pair`, PTM delegating `docs_review_team`; scripted Antigravity and Grok Build) | temp data roots; never the user's node, team or screenshots | removed by the probe |
| Paired phone | probe pairing; emulator link from `--hold` | link held in a temp file, never printed or committed | removed with the temp root |

## Independent Group Pick

Recorded with one limit: the implementation handoff (with its Test Impact Plan) had already been read at intake before this table was written, so this pick is not blind. It is derived from the catalog and the diff.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `phone` | phone view, new member row, model rows, phone probe cases | — |
| `run-settings` | the phone now edits a saved member's run settings through `existingRunConfigStore` | — |
| `others` | every ticket | — |

Not picked as groups, but driven as real-use journeys by the phone cases: a delegated Team copy (`collaboration`) and the next start after a runtime change (`runtime-switch`); neither group's code changes.

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `phone` | Both | reuse IMP-04, IMP-08; add MSP-896-2, MSP-896-3; rerun New run and settings cases with the probe changes |
| `run-settings` | Both | reuse IMP-03, IMP-08 |
| `others` | Both | reuse IMP-06, IMP-07; rerun the catalog and typecheck gates after my probe edits |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / AC | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `components/mobile/views/__tests__/MobileRunSettings.teamMember.spec.ts` | AC-003 to 006 and the refusal, real store, mocked node, catalog and live state | AC-003 to 006 | Still Valid | IMP-08 98/98 | Reuse |
| `components/mobile/views/__tests__/MobileRunSettings.spec.ts` | existing phone settings behavior, updated for member buttons | AC-001, REQ-006 | Still Valid | IMP-08 | Reuse |
| `tests/e2e/phone/mobile-every-run-settings-cases.mjs` MSP-896-1 | stopped Team tap, save one member; running Team lock and save | AC-001 to 003 | Still Valid | IMP-04 | Reuse |
| same file, MSP-67 to 72, MSP-729-1 | settings for every run kind; delegated copy member via This agent; Team-wide edit | UC-005, UC-006 | Still Valid; delegated copy's Team settings members not covered | IMP-04 | Reuse; add MSP-896-2 |
| `tests/e2e/phone/mobile-run-settings-cases.mjs` MSP-61 to 66 | phone run settings (autobyteus-458) | UC-006 | Still Valid (MSP-61 needs MSP-66, FU-896-04) | IMP-04 | Reuse |
| New run cases in `mobile-shell-probe.mjs` using `mobile-run-*-select` | default ids of the shared rows | design: `idPrefix` default | Still Valid; not in IMP-04 | diff | Run once |
| `tests/e2e/phone/mobile-turn-failure-cases.mjs` `assertFailedCard` (found in execution) | slept 1 s, then read the card's reset line once | none (MSP-83, outside this ticket) | Needs Update | run4, run5: MSP-83-1 Fail; autobyteus-816 FU-009 | Baseline fix in its own commit |
| Server runtime-switch and Team save tests | node save and next start | unchanged node | Out Of Scope | no server diff | — |

## Planned Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | AC-001 to 006, REQ-001 to 006 | components and store | Reused | IMP-08 (98/98), IMP-03 (picked groups), IMP-02 (mutations) | ran on `90a1a027b9`; only documents added since |
| API-02 | AC-001 to 003, UC-005, UC-006 | phone bundle, node | Reused | IMP-04 (MSP-896-1, 729-1, 61 to 72) | same code; rerun inside API-05 only where my probe edits touch the same module |
| API-03 | rendered 412/360, en and zh | phone rendering | Reused | IMP-05 | same code |
| API-04 | gates and typecheck | repository | Reused | IMP-06 (before my probe edits) | same code |
| MSP-896-2 | AC-002, UC-001, UC-002, REQ-003; delegated copy; there and back | phone, node, next start | Durable | delegated copy and started Team: change one member by touch, send, change back, restart node, send | delegated copy not driven; no proof yet that a phone-saved member starts on it |
| MSP-896-3 | AC-004, AC-005, AC-006, UC-001 refusal | phone, node, live state | Durable | start-while-editing, refused save, no-model Save off, Team plus member save | these rest only on mocked unit tests |
| API-05 | UC-005/006, New run default ids | phone bundle | Existing Test | probe with the settings cases and the New run cases, MSP-66 included | rerun by impact: the settings module changes and the shared rows changed |
| API-06 | AC-001, AC-002 on Android | Android app WebView, real touch | Temporary Probe | debug APK on an own emulator paired with a `--hold` stack; node read before and after | requirement "Verification intent"; not durable: needs an emulator and no device suite drives phone pages |
| API-07 | catalog, case IDs and boundary after edits | repository | Existing Test | case-ID spec, `check:test-catalog`, `guard:web-boundary`, `node --check` | my edits (`.mjs` only, so no typecheck reads them) |
| API-08 (added in execution) | UC-001 refusal | node Save during a member start | Temporary Probe | first MSP-896-3 version | found a node race; kept as evidence, follow-up FU-896-05 |
| API-09 (added) | AC-007 | documentation | Temporary Probe | diff and search of the two docs | a document criterion |

- Test progress log needed: `Yes`

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| MSP-896-2 | `autobyteus-web/tests/e2e/phone/mobile-every-run-settings-cases.mjs` | guards the delegated copy entry and that a phone-saved member really starts on the choice |
| MSP-896-3 | same file | guards the lock, refusal and Save rules against the real node's live state |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| MSP-83-1 to 6 | `mobile-turn-failure-cases.mjs` | wait for the reset line instead of a fixed second | baseline fix (TESTING.md Rule 9), commit `f26f36a595` |
| MSP-896-1 | `mobile-every-run-settings-cases.mjs` | its helpers moved up so MSP-896-2 and 3 share them | assertions unchanged |

## Durable Coverage To Remove

None.

## Live Environment And Fixture Plan

- Startup order: server build present; `build:mobile-web`; probe runs; then the debug APK; then `--hold` stack and own emulator.
- Environment choices: probe under `env -i PATH HOME=<temp> TMPDIR`; scripted Antigravity and Grok Build only.
- Health checks: node `/rest/health`; emulator `sys.boot_completed`; the guest reaches `10.0.2.2:<port>`.
- Seed data: probe stack.
- Sessions: a paired phone (browser), a paired Android app.
- Evidence: node reads before and after, probe results JSON, screenshots, emulator screen captures, scripted Grok request record.
- Cleanup: probe's own cleanup receipt; own emulator stopped and AVD deleted; temp folders removed by exact name.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| The founder's own Android device and Product Team | isolated data only | low: same WebView engine family on the emulator | Yes | delivery |
| A live provider answering after a phone-made change | runtime start code unchanged; scripted runtimes prove the start and transport | low | No | — |
| iOS app | no native change; the same web page | low | No | — |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| None | — | — | — |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes`
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: —
- Notes: direct Small / Low route.
