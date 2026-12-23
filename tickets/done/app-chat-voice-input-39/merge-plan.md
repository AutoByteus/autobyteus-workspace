# Merge Plan: autobyteus-39 (app chat voice), for `/project_task_manager`

**Nothing is pushed or merged. Delivery waits for your explicit clearance.**

## The Merge

- Branch `feat/autobyteus-39-app-chat-voice-input` into `origin/personal`, `--no-ff`, from the ticket worktree (RELEASE.md, Finalization Target).
- The branch already contains `origin/personal` @ `6303ae9239`, so the merged tree equals the branch tip's tree.
- Before the push: fetch; if `personal` has moved, integrate and rerun where the two sides meet; run the Secret Gate on the merged state.
- After the push: fast-forward the main checkout, then remove this ticket's worktree, branch and temporary folders.
- No tag, release, version change, SDK publication or app rollout.

## What Users And App Developers Get (release-note lines, for a later release)

- The chat with an agent inside an application now has a microphone when Voice Input is on. Speak, click Stop, edit the words and send them yourself; nothing is sent by dictation. It works on the computer and in the AutoByteus phone app.
- While it records, AutoByteus shows "Microphone on for <app>" with **Cancel**. The application itself never gets the microphone or the audio, only your words.
- An application gets the microphone once it has been rebuilt with the new application SDK and installed again.
- Each conversation in an application's chat keeps its own unsent text.

New visible text: "Microphone on for <app>" / "Cancel" (zh-CN "麦克风正在使用：<app>" / "取消") in AutoByteus; in the SDK chat panel (English) the voice button names and AutoByteus's recording and transcribing status lines.

## Task Constraints Checked

- Microphone permission and voice settings: no change to Electron, the native phone apps, the capture code or the voice store; dictation uses the existing device choice, permission and messages.
- Application isolation: the page's sandbox and `allow` list and contract version "4" are unchanged; the page receives only availability, busy, its dictation's state and the words; its own `getUserMedia` still fails (`API-05` R-01, R-07).
- Provider keys: none used (scripted agent runtime, local transcription). Secret Gate passes on the branch.
- No release, SDK publication or app rollout: none done.

## Checked And Not Checked

- Merged tree: cheap gates, targeted web specs, 12 phone cases pass; one server architecture test fails there and on the base (`NAS-86`, FU-902-05).
- Before the merge, not repeated because the base changed nothing they exercise: browser probe `VI-01` to `VI-15`, packaged Linux desktop journeys.
- **Not checked anywhere: packaged macOS (including its microphone permission prompt), packaged Windows, a real phone, a physical microphone.** If your Mac coordination should cover any of these, say so.

## Effect On Other Work

- The iframe contract grows by two events, and `GLOSSARY.md`, `autobyteus-web/docs/applications.md` and `remote_access.md` change. A branch that edits them merges against this.

## Files Outside `tickets/`

- M `GLOSSARY.md`
- M `autobyteus-application-frontend-sdk/README.md`
- M `autobyteus-application-frontend-sdk/package.json`
- M `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat-styles.ts`
- M `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat-view.ts`
- A `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat-voice.ts`
- M `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat.ts`
- M `autobyteus-application-frontend-sdk/src/application-external-links.ts`
- M `autobyteus-application-frontend-sdk/src/application-startup/application-bootstrap-provider.ts`
- M `autobyteus-application-frontend-sdk/src/application-startup/application-startup-coordinator.ts`
- M `autobyteus-application-frontend-sdk/src/application-startup/standalone-same-origin-bootstrap-provider.ts`
- M `autobyteus-application-frontend-sdk/src/application-startup/studio-iframe-bootstrap-provider.ts`
- A `autobyteus-application-frontend-sdk/src/application-voice-input.ts`
- M `autobyteus-application-frontend-sdk/tests/agent-chat-controller.test.mjs`
- A `autobyteus-application-frontend-sdk/tests/agent-chat-voice.test.mjs`
- M `autobyteus-application-frontend-sdk/tests/application-startup.test.mjs`
- A `autobyteus-application-frontend-sdk/tests/application-voice-input.test.mjs`
- M `autobyteus-application-sdk-contracts/README.md`
- M `autobyteus-application-sdk-contracts/src/application-iframe-contract.ts`
- M `autobyteus-application-sdk-contracts/tests/application-iframe-contract.test.mjs`
- M `autobyteus-server-ts/tests/architecture/others/application-framework-boundaries.test.ts`
- M `autobyteus-web/components/applications/ApplicationIframeHost.vue`
- A `autobyteus-web/components/applications/ApplicationMicrophoneNotice.vue`
- M `autobyteus-web/components/applications/ApplicationSurface.vue`
- M `autobyteus-web/components/applications/__tests__/ApplicationIframeHost.spec.ts`
- A `autobyteus-web/components/applications/__tests__/ApplicationMicrophoneNotice.spec.ts`
- M `autobyteus-web/components/applications/__tests__/ApplicationSurface.spec.ts`
- M `autobyteus-web/components/applications/fullMode/ApplicationFullModeHost.vue`
- M `autobyteus-web/components/applications/fullMode/ApplicationFullScreenEscNote.vue`
- M `autobyteus-web/components/applications/fullMode/__tests__/ApplicationFullModeHost.spec.ts`
- M `autobyteus-web/components/mobile/applications/MobileApplicationHost.vue`
- M `autobyteus-web/components/mobile/applications/__tests__/MobileApplicationHost.spec.ts`
- A `autobyteus-web/composables/applications/__tests__/useApplicationDictation.spec.ts`
- A `autobyteus-web/composables/applications/useApplicationDictation.ts`
- M `autobyteus-web/docs/application-bundle-iframe-contract.md`
- M `autobyteus-web/docs/applications.md`
- M `autobyteus-web/docs/electron_packaging.md`
- M `autobyteus-web/docs/remote_access.md`
- M `autobyteus-web/localization/messages/en/applications.ts`
- M `autobyteus-web/localization/messages/zh-CN/applications.ts`
- M `autobyteus-web/package.json`
- M `autobyteus-web/stores/__tests__/app-pages/applicationHostStore.spec.ts`
- M `autobyteus-web/stores/__tests__/app-pages/runningApplicationsStore.spec.ts`
- M `autobyteus-web/stores/applicationHostStore.ts`
- M `autobyteus-web/stores/applicationLinksStore.ts`
- M `autobyteus-web/stores/runningApplicationsStore.ts`
- A `autobyteus-web/tests/e2e/app-pages/application-voice-input-probe.mjs`
- A `autobyteus-web/tests/e2e/phone/mobile-applications-39-cases.mjs`
- M `autobyteus-web/tests/e2e/phone/mobile-applications-781-cases.mjs`
- M `autobyteus-web/tests/e2e/phone/mobile-shell-probe.mjs`
- M `autobyteus-web/types/voiceInput.ts`
- A `autobyteus-web/utils/userActivation.ts`
- M `docs/custom-application-development.md`
