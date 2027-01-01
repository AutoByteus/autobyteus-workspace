# Implementation Handoff — phone-fold-composer-836 (autobyteus-836): folding the phone's message box

(Draft: the Test Impact Plan is written before the code; the other sections follow at the handoff.)

## Test Impact Plan

From `TEST-CATALOG.md` (TESTING.md "Using the test catalog"), before any code change.

Picked groups:

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `composer` | `agentPrimaryAction.ts` (`resolveRunStopAction`, `hasUnsentInput`), the new `usePhoneComposerFold.ts` (`composables/agentInput/`) and `PhoneFoldedComposer.vue` (`components/agentInput/`); the composer form is preserved (DEC-004) | — |
| `phone` | The fold on the phone run screen (`AgentEventMonitor` phone tests live in `components/workspace/agent/__tests__/phone/`), `MobileSettingRowShell` and its five users, the mobile build's viewport (every `/mobile` screen) | — |
| `conversation-view` | `AgentEventMonitor` hosts the feed; its desktop conversation must be unchanged (UC-008); `phone-conversation.css` styles the feed and the failed card's picker | — |
| `run-settings` | The failed card's Switch model picker is widened on the phone (UC-006 card-wide form) | — |
| `web-shell` | Two localization keys (`localization/messages/{en,zh-CN}/agents.ts`); the localization checks | — |
| `others` | Always | — |

Unaffected areas:
- Server, runtimes and every server-side group: no server, runtime, schema or store change.
- `ios-app`, `android-app`: no change to `autobyteus-ios/` or `autobyteus-android/`; their device and UI tests drive the demo and connect flows, not the composer. The viewport's effect in the apps' web views is proved by the design's step 7 walks (AC-007), not by these suites.
- `build-release`: `nuxt.config.ts` changes only the mobile build's head; no build script or packaging change. The build itself is run (`build:mobile-web`, `--demo`).
- All other web groups (definitions, projects, applications engine, files, memory…): not reached.

Search: every name the change removes or renames, and every owner it changes.

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `resolveAgentPrimaryAction` (its Running branch delegates) | `git grep -l resolveAgentPrimaryAction -- '*.spec.ts'` | `services/runSubmission/__tests__/agentPrimaryAction.spec.ts`, `services/runInterrupt/__tests__/runInterrupt.spec.ts`, `services/agentStreaming/handlers/__tests__/agentInputStateHandler.spec.ts` |
| `hasSendableDraft` (unchanged; `hasUnsentInput` added beside it) | `git grep -l hasSendableDraft -- '*.spec.ts'` | `agentPrimaryAction.spec.ts` |
| `AgentEventMonitor` (template: `hasComposer`, region id/ref/`v-show`, feed handlers, folded class) | `git grep -l AgentEventMonitor -- '*.spec.ts'` | `components/workspace/agent/__tests__/{agent-runs,phone,conversation-view,agent-definitions,compaction,workspaces}/…`, `components/mobile/runScreen/__tests__/MobileRunScreen.spec.ts`, `components/layout/__tests__/WorkspaceToolShell.spec.ts`, `components/workspace/__tests__/TargetConversationReadOnly.spec.ts` |
| `agent-event-monitor` test id | `git grep -l agent-event-monitor` | the monitor specs above, `components/workspace/team/__tests__/{AgentTeamEventMonitor,TeamFocusSendWorkflow,TeamWorkspaceView}.spec.ts`, `tests/e2e/agent-runs/turn-failure-desktop-probe.mjs` |
| `MobileSettingRowShell` (layout: the 55% value cap removed) | `git grep -l -E "MobileSettingRowShell\|max-w-\[55%\]"` in tests; row users' specs by test id | none by name or class; users' specs: `components/mobile/newRun/__tests__/{MobileSettingRows,MobileNewRun,MobileRuntimeModelRows.refresh}.spec.ts`, `components/mobile/applications/__tests__/MobileApplicationConfigure.spec.ts` |
| `turn-failure-picker` (phone CSS widens it) | `git grep -l turn-failure-picker` | `components/conversation/__tests__/runtime-switch/TurnFailureSwitchPicker.spec.ts`, `components/conversation/segments/__tests__/TurnFailureSegment.spec.ts`, probes `tests/e2e/phone/mobile-turn-failure-cases.mjs`, `tests/e2e/settings/switch-settings-cases.mjs`, `tests/e2e/agent-runs/turn-failure-*-probe.mjs` |
| The viewport (`interactive-widget`, `viewport`) | `git grep -l -E "interactive-widget\|viewport"` in tests | none on the page head (the hits are about scroll viewports and `MobileNodeDesktop`'s picture) |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `services/runSubmission/__tests__/agentPrimaryAction.spec.ts` | composer | `Needs Update` (add cases) | UC-004, UC-005; AC-004, AC-005 | `resolveRunStopAction` and `hasUnsentInput` cases; the existing cases stay green (the Running branch's results are unchanged) |
| `composables/agentInput/__tests__/usePhoneComposerFold.spec.ts` | composer | `Add` | UC-001, UC-003, UC-008, UC-009; AC-001, AC-003, AC-009 (TR-001…004, 008, 010) | The tap rule, long press, selection, the keyboard detector (stubbed `visualViewport`), phone size, resets, synchronous unfold focus |
| `components/agentInput/__tests__/PhoneFoldedComposer.spec.ts` | composer | `Add` | UC-004, UC-005; AC-004, AC-005 | The dot, spoken names, `aria-controls`/`aria-expanded`, Stop states, `target.interrupt()` |
| `components/workspace/agent/__tests__/phone/AgentEventMonitor.phoneFold.spec.ts` | phone | `Add` | UC-001, UC-002, UC-007, UC-008, UC-009; AC-001, AC-002, AC-009 | Phone fold and unfold through the monitor; desktop and iPad no fold; read-only and app-owned no button; TR-008/010; the region holds exactly one textarea and `unfold` focuses it (the guard of the recorded DOM deviation) |
| `components/mobile/__tests__/MobileSettingRowShell.spec.ts` | phone | `Add` | UC-006, UC-010; AC-008 | Whole-word label class, value takes the rest and truncates; each kind |
| `components/workspace/agent/__tests__/**` (existing monitor specs), `MobileRunScreen.spec.ts`, `WorkspaceToolShell.spec.ts`, `TargetConversationReadOnly.spec.ts`, team specs | conversation-view, phone, agent-runs… | `Still Valid` | UC-008, UC-009 | They mount the monitor off the phone runtime (no fold) or stub it; rerun to confirm |
| `components/workspace/agent/__tests__/phone/AgentEventMonitor.mobileFileOpen.spec.ts`, `__tests__/agent-runs/AgentEventMonitor.remoteRunFiles.spec.ts` | phone, agent-runs | `Needs Update` (found by the run, IMP-01) | — | Their hand-made active targets lacked `browse` (and `access`), which every real target has; the monitor now reads the composer target (`useComposerTarget` resolves the draft owner from `browse`). Fixtures given the real shape; assertions unchanged |
| `runInterrupt.spec.ts`, `agentInputStateHandler.spec.ts` | composer, streaming | `Still Valid` | — | `resolveAgentPrimaryAction`'s results are unchanged |
| `components/agentInput/__tests__/*` (form, text area, Stop e2e specs) | composer | `Still Valid` | UC-007 (DEC-004) | The form is unchanged; rerun |
| Row users' specs (`MobileSettingRows`, `MobileNewRun`, `MobileRuntimeModelRows.refresh`, `MobileApplicationConfigure`) | phone | `Still Valid` | UC-010 | They assert text and events, not the layout classes; rerun |
| `TurnFailureSwitchPicker.spec.ts`, `TurnFailureSegment.spec.ts` | run-settings, conversation-view | `Still Valid` | UC-006 | The phone CSS is a stylesheet rule; the component is unchanged; rerun |
| Phone probe cases (`tests/e2e/phone/*`, `test:e2e:mobile-shell`) | phone | `Still Valid` (API/E2E's to run) | AC-001…008 | Real-node phone probe; the design's own proof is step 7 (sweep, emulator walks, Simulator) below |
| Localization checks (`web-shell`) | web-shell | `Still Valid` | — | Two keys added in both languages; rerun the localization checks |

- Selected to run: see Checks Run (IMP-*).
