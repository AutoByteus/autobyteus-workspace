# API/E2E Coverage Investigation: autobyteus-39 (app chat voice)

## Investigation Meta

All ticket documents are in `tickets/in-progress/app-chat-voice-input-39/`.

- Requirements Doc: `requirements-doc.md` (SR-002, Approved)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md` (SR-001, SR-002)
- Design Spec: `design-spec.md`
- Supplemental Task Artifacts: `handoff.md`, `follow-ups.md`, `evidence/design-probe/`, `evidence/architecture-review/`
- Design Review Report: `design-review-report.md`
- Architecture Review Revision Record: `architecture-review-revision-record.md` (ARCH-REV-002)
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (IR-002)
- Code Review Report: `code-review-report.md`
- Code Review Revision Record: `code-review-revision-record.md` (CRR-002, Pass)
- Delivery Revision Record: N/A
- API/E2E Revision Record: `api-e2e-revision-record.md` (created after the result)
- Current API/E2E Revision ID: N/A
- Current Investigation Round: 1
- Trigger: `/code_reviewer`, implementation review Pass (CRR-002), 2026-12-22
- Prior Investigation Reviewed: N/A
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

The shared app agent chat (`mountAgentChat`) has a microphone when Voice Input can dictate in the window (REQ-001). The
sandboxed app page asks AutoByteus over two additive iframe events; AutoByteus records and transcribes with its voice
store and returns only availability, the state of the page's dictation and the words (REQ-005). The words join that
conversation's draft and are never sent by themselves (REQ-002, REQ-009). A dictation starts only for the shown running
app, on a recent click or key press, with nothing of AutoByteus over the page and no other dictation (REQ-006); it is
discarded on cancel, conversation change, close, reduce, leave, reload, stop, node change, or when a menu, panel or
question opens while the microphone is on (REQ-008). AutoByteus's own notice with Cancel shows while the microphone is on
(REQ-007). Older apps, older hosts and standalone apps work without a microphone (REQ-011).

Size `Medium`, architectural risk `High`. No persisted data (`Not Affected`), no server product source.

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-010.
- Real-use scenarios added from the implemented behavior:
  - UC-004: the user cancels, changes conversation or closes the chat while the microphone is still opening (the first
    permission prompt, or a slow device). Trigger: the same click or control while the button shows "Starting microphone...".
  - UC-004 / AC-005: the user changes conversation while the words are still being made (long first transcription).
  - UC-001 on the packaged desktop: a `file:` host window, Electron's own permission handling and user-activation rule,
    the microphone chosen in AutoByteus's voice settings.
  - UC-008 on the Android app's WebView (native recording shell) as a user holds it.
- Scenarios that fit no listed use case: None.
- Rejected scenarios not tested: an app recording audio itself or receiving audio (only the refusal of the page's own
  request is checked, AC-009); two dictations at once by design (only the refusal is checked, AC-008).

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 click, speak, Stop, edit, Send | New | requirements, DS-001 to DS-003 | Browser, packaged desktop, real transcription |
| UC-002 no microphone when unavailable | New | REQ-001 | Browser; desktop with the real extension off and on |
| UC-003 denial, no speech, failure | New | REQ-004 | Browser (stood-in routes); real no-speech on desktop |
| UC-004 discard paths | New | REQ-008, DEC-005 | Browser surfaces, unit, desktop: OS-level release of the microphone |
| UC-005 draft per conversation | Changed | REQ-009 | SDK tests, browser, real Lead Radar |
| UC-006 AutoByteus's notice | New | REQ-007 | Browser, desktop, phone |
| UC-007 refusals | New | REQ-006 | Host specs, browser, packaged Electron's own activation rule |
| UC-008 phone | New | AC-012 | Production phone bundle (recorded), Android app if reachable |
| UC-009 older app / host / standalone | Passing through | REQ-011 | SDK tests, released-SDK app in a browser |
| UC-010 own dictation, chat send, outside links | Passing through | AC-014 | Existing suites, links probe |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | No | none (server: one architecture test count) | server architecture tests | none | - |
| API / transport / contract | Yes | two iframe events in contract "4" | contract, SDK and host specs; browser probe | `file:` host origin (`*` / `null`) in the packaged desktop | Packaged desktop |
| Frontend component / state | Yes | chat panel, host composable, notice | unit and component specs | none material | - |
| Browser integration / user journey | Yes | app page to host to voice store | browser probe with fake capture and stood-in routes | real transcription | Real Voice Input on an isolated node |
| Authentication / session / permissions | Yes | user activation, microphone permission | browser probe | Electron's activation and permission handling; a real capture device | Packaged desktop |
| Desktop renderer / web-equivalent UI | Yes | notice placement, narrow window | browser probe | desktop window | Packaged desktop |
| Desktop shell / Electron-specific integration | Yes (consumed, not changed) | `file:` window messaging, media permission | none | the whole feature in the packaged app | Packaged desktop |
| Process / lifecycle | Yes | release of the microphone on leave, reload, stop | browser track state | OS-level release in the app | Packaged desktop, OS audio server |
| Persisted-data transition | No | memory only | - | - | - |
| Worker / queue / distributed coordination | No | - | - | - | - |
| External integration | Yes (unchanged owner) | Voice Input extension transcription | stood in | real words | Real extension |

## Project Execution Discovery

- Assigned worktree: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-39-app-chat-voice-input`,
  branch `feat/autobyteus-39-app-chat-voice-input`, HEAD `a33b82c655` (product code last changed at `583e0a3717`).
- Project type: pnpm monorepo; Node server, Nuxt web, Electron desktop, application SDK packages.
- Testing guideline: `TESTING.md` at the root; `TEST-CATALOG.md`.
- Conflicting or unclear instructions: none.
- Changed build inputs: `autobyteus-application-*/**` (SDK packages) and `test`/`test:*` script lines of two
  `package.json`. The SDK workflow's `verify` job was run from a fresh clone (IMP-01); a fresh-clone Linux desktop build is
  made anyway for the desktop journey (API-00).
- Required secrets: N/A. No provider is called; Voice Input transcribes locally. No test vault is used or needed.

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | layers, probes, isolation | `env -i` for probes; fresh output dirs; one heavy run at a time; never the user's app, data or nodes |
| `docs/isolated-app-instances.md` | desktop instance | owned `Xvnc` display; `CHROME_DEVEL_SANDBOX` recipe; no `--no-sandbox` |
| `.github/workflows/release-desktop.yml` | Linux build job | frozen install, build trust, `build:electron:linux:x64` |
| test headers of `application-voice-input-probe.mjs`, `mobile-shell-probe.mjs` | probes | built server and SDK packages first |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Desktop build | disposable `ubuntu:22.04` container on a fresh clone in `/home/ryan-ai/hdd_drive/ab39-e2e` | `scripts/build-desktop.sh` | host has no C toolchain | exit 0, `linux-unpacked` | container `--rm`; remove the pulled image by name |
| Private audio server | `ab39-e2e/rt` | `pipewire`, `wireplumber -p policy`, `pipewire-pulse`, `pw-loopback` | no hardware monitors | nodes `ab39mic`, `ab39sink` | kill the owned processes |
| Display | - | owned `Xvnc` on an unused display number | never `:0` | X socket | kill the owned process |
| Isolated desktop instance | ticket clone | `isolated-app start --app <unpacked>` | throwaway HOME, data root, ports | `ready` JSON | `isolated-app stop` |

| Data / Fixture / Identity Need | Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Voice Input with built-in transcription | the published signed catalog, installed through the instance's own extension actions | download into the throwaway data root and HOME | removed with the data root |
| Speech | a sentence synthesized with `libespeak-ng`, played into the virtual microphone | no real microphone | evidence keeps the script |
| Lead Radar | built from unchanged source with this SDK's packed tarballs, imported as a local package | made-up API key; fake agent runtime CLI | removed with the data root |

## Independent Group Pick

Deviation, stated plainly: I read the implementation handoff, its Test Impact Plan included, before writing this pick. The
pick below is derived from the diff and `TEST-CATALOG.md`, but it is not blind to the implementation's.

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `app-sdks` | contract events, SDK chat panel and startup | - |
| `app-pages` | host frame, surface, stores, notice | - |
| `composer` | the voice store gets a new caller and source | - |
| `extensions` | holds the voice store specs and Voice Input | - |
| `phone` | notice in the phone bar, microphone on the phone | - |
| `web-shell` | new localized strings | - |
| `others` | every ticket | - |

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `app-sdks`, `app-pages`, `composer`, `phone`, `web-shell`, `others` | Both | Reuse recorded results (product code unchanged since), add browser cases, run the desktop journey |
| `extensions` | API/E2E only (implementation ran its voice store specs as search hits) | No gap: the specs that name `voiceInputStore` ran in IMP-02, and no extension source changed. The catalog's `composer` and `extensions` split is as intended |

## Existing Durable Coverage Inventory

| Path / Test | Intent | Related | Validity | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| contracts `application-iframe-contract.test.mjs` | exact keys of both events, host origin rule | AC-009 | Still Valid | IMP-01 | reuse |
| SDK `application-voice-input`, `agent-chat-voice`, `agent-chat-controller`, `application-startup` tests | page side, drafts, startup | AC-001, 003 to 005, 010, 011 | Still Valid | IMP-01 | reuse |
| `useApplicationDictation.spec.ts` | eligibility, discard, one `ended` | AC-004 to 008 | Still Valid | IMP-02 | reuse |
| host component and store specs (`ApplicationIframeHost`, `ApplicationSurface`, both hosts, notice, stores) | wiring, placement | AC-006 to 009, 012 | Still Valid | IMP-02 | reuse |
| `application-voice-input-probe.mjs` | 14 browser cases | AC-001, 003 to 011 | Needs Update: AC-005 asks for a change while transcribing in the browser too; no case cancels while the microphone is still opening (the probe has an unused `slow` microphone mode) | probe source | update |
| `mobile-applications-39-cases.mjs` | phone notice and words | AC-012 | Still Valid | IMP-07, IMP-08 | reuse |
| `application-header-and-links-probe.mjs` | outside links | AC-014 | Still Valid except HL-13 and the closing count with a pinned ref (FU-004) | IMP-06 | run on the base to find whether the count is this change's |
| `application-framework-boundaries.test.ts` | Vue file count | gates | Still Valid | IMP-03 | reuse |

## Planned Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-R1 | UC-001 to 009; AC-005, 009, 010, 011 | SDK packages | Reused | IMP-01 (`583e0a3717`) | no product file changed since |
| API-R2 | AC-005 to 010, 014 | web and Electron specs | Reused | IMP-02 | same |
| API-R3 | gates | server unit and architecture | Reused | IMP-03 | same; its one failure is NAS-83 to 89, not this change |
| API-R4 | AC-007, 012, 014 | phone bundle | Reused | IMP-07, IMP-08 | same |
| API-R5 | gates | typecheck, guards, catalog, licensing, hygiene, module cycles; fresh-clone web/server | Reused | IMP-10, IMP-04 | no code changed since; added test lines are checked again by the cheap gates in API-07 |
| API-R6 | AC-011 | published-SDK Lead Radar | Reused | IMP-11 | published SDK, unchanged host behavior since `9ccae8f4fb` |
| API-00 | fresh start | Linux x64 desktop build from a fresh clone | Temporary Probe | `scripts/build-desktop.sh` in a container | needed for the desktop journey |
| API-01 | UC-004, 005; AC-005 | browser: change conversation while transcribing | Durable | probe VI-06 extended | criterion asks for the browser |
| API-02 | UC-004; AC-005, 006 | browser: Cancel, close, change while the microphone is still opening | Durable | new probe case VI-15 | a late stream must not stay live unseen |
| API-03 | AC-001, 003 to 011 | browser probe, all cases on the updated file | Durable | `test:e2e:application-voice-input` | the probe changed |
| API-04 | UC-001, 002, 003; AC-001, 002, 003, 004 | packaged desktop, real Voice Input, real capture from a virtual device, real Lead Radar | Journey | isolated instance | real transcription, shell, AC-002 |
| API-05 | UC-004, 006, 007; AC-005 to 009; QR-001 | packaged desktop: discard paths, notice, full screen, activation refusals, isolation, logs, OS-level release | Journey | isolated instance | shell-specific rules |
| API-06 | AC-014 | outside-links probe at the base `e19bc82c07` | Temporary Probe | `test:e2e:application-header-and-links --released-sdk-ref=application-sdk-v0.1.1` | settle the unexplained closing count |
| API-07 | gates | cheap gates on the changed test file | Existing Test | `check:test-catalog`, licensing, hygiene, `git diff --check` | test file changed |
| API-08 | UC-008; AC-012 | released Android app in an owned emulator against an isolated node, if it can be set up without host changes | Journey | emulator | a real WebView and native recording; an addition beyond AC-012's stated verification |

- Test progress log needed: Yes

## Durable Coverage To Add

| Case ID | Planned Test Path | Why |
| --- | --- | --- |
| API-02 | `autobyteus-web/tests/e2e/app-pages/application-voice-input-probe.mjs` (VI-15) | privacy: the microphone must not stay on after a cancel that lands before it opened |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| API-01 | the same probe, VI-06 | add the change while transcribing and wait past the transcription | AC-005 |

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Shell: Electron (Linux x64 unpacked build of HEAD).
- Instructions: `TESTING.md`, `docs/isolated-app-instances.md`.
- Web-equivalent behavior: the chat, drafts, discard surfaces (also in the browser probe).
- Shell-specific: `file:` window messaging, Electron's media permission and user activation, device choice, release of
  the capture stream at the OS audio server.
- Approach: an isolated instance of the built app, driven over CDP on an owned `Xvnc` display, its audio bound to the
  private PipeWire server by `XDG_RUNTIME_DIR`.
- How it avoids disturbing the running desktop: own display, own audio server, own HOME, data root and ports; the user's
  `:0` display, sound server, app and `~/.autobyteus` are not used.

## Changes To The Plan During Execution

- Added API-09: document review for AC-013 (no planned case covered it).
- API-05 also covers AC-003 (Voice Input off/on with the chat open, in the packaged app) and switching to another running
  application while recording.
- API-08 (Android emulator) is not run. It was optional and beyond AC-012's stated verification. The phone's native capture
  code (`shellVoiceCapture.ts`, `phoneDictationHome.ts`) is unchanged by this ticket, the phone cases ran on the current
  product code, and an emulator would still not be a real phone. The residual risk is listed below and in the report.

## Round 2: Rerun Plan After The Base Merge (`API-REV-002`)

Trigger: `/code_reviewer`, CRR-004 (Pass, IR-003): confirm the result on the merged tree. Merged commit `0f4ddbb108`
(`origin/personal` `6303ae9239` into the branch); validated before it: `a33b82c655` (product code; my probe edit is in
`cbff7dac68`); head at this round: `7ea7ebb971`. After the merge only `mobile-applications-39-cases.mjs` changed outside
`tickets/`. Each of the ticket's 53 files has the same added and removed lines before and after the merge, except
`remote_access.md` (the resolved conflict; the dictation clause is kept) and that case file. Delivery's plan
(`release-deployment-report.md`) is used as input; this adds the one test it did not list.

| Group | What is in it | What ran on the merged tree | Result |
| --- | --- | --- | --- |
| 1. Cheap whole-tree checks | typecheck, codegen, contract dist, licensing, hygiene, catalog, module cycles | Delivery, `DEL-01` | Pass |
| 2. Files resolved by hand or changed on both sides | `remote_access.md`, `applications.md`, `GLOSSARY.md`, `custom-application-development.md` (documents); `package.json` (base: version only); phone probe runner and `781` cases | Delivery, `DEL-03` (11 phone cases) | Pass |
| 3. This ticket's tests whose code, fixtures or data the base changed | `MSP-39-1` (phone navigation); `components/mobile/applications` specs; `application-framework-boundaries.test.ts` (reads the whole tree) | Implementation `IMP-08-r3` (`ff7a9bb2e5`); delivery `DEL-02`; **added here:** the server architecture folder (`API-R3`) | Pass; the one failure in the folder is outside this change |
| 4. Incoming tests that exercise this ticket's files | `mobile-applications-781-cases.mjs`, `MobileApplicationsScreen.spec.ts` | Delivery, `DEL-02`, `DEL-03` | Pass |

What stands, and why:

- Browser probe `VI-01` to `VI-15`: its two fixtures (`probe-node-access.mjs`, `application-configuration/build-package.mjs`)
  did not come in from the base; no lockfile, dependency, test setup, `tsconfig` or Nuxt configuration changed.
- Desktop `API-04`, `API-05`: the base changed no Electron, voice, application-page, SDK or contract source. Near that
  path it changed a version number, desktop settings font sizes, new phone message files, the MCP gateway's addresses in
  the server composition, and a read-only network query (admission is unchanged).
- Phone "leave the app": the base added an Accounts screen. An app counts as shown only on its own screen
  (`MobileApplicationHost.vue`, `screen === 'app'`), so Accounts leaves it by the same rule as `←`, which `MSP-39-1` runs.
  No separate case.
- `API-00`, `API-06`, `API-09` and the other reused implementation checks: not reached.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| iOS app on a real iPhone | needs macOS and a device | WKWebView activation or capture differs | No: AC-012 is proven by the bundle probe; ASM-001 is accepted | listed as residual risk |
| Packaged macOS and Windows apps | other operating systems | OS permission prompts differ | No: no platform-specific code changed | residual risk |
| Window changes node while dictating, in a live window | no user-reachable change of a desktop window's node during an app page | low | No | composable spec |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: Yes
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: Yes (the browser probe)
- Reroute Required Before Validation Execution: No
- Recommended Owner If Reroute Required: N/A
