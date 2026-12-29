# Investigation Notes

## Investigation Meta

- Package identifier: autobyteus-1003. Repository mode: `Git`
- Worktree / branch: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1003-application-page-language`, `codex/autobyteus-1003-application-page-language`
- Base: `origin/personal` at `ae0a702392`. Finalization target: `origin/personal`
- Bootstrap result: done; no blocker
- Current solution revision ID: `SR-001`
- Authorities read (2026-12-29): `references/requirements-engineering.md`, `references/design-principles.md`, `DESIGN.md`
- Investigation status: complete

## Initial Request And Clarifications

- Request: Project Task autobyteus-1003 (user's words in the requirements). Comment of 2026-12-29: languages "English and Chinese"; take in `origin/personal` before touching the SDK (SDK 0.10.0 is being released by autobyteus-1020); report if the web typecheck runs into its memory limit (autobyteus-1018).
- Lead "no locale in the SDK packages": confirmed for the start path (`git grep -i locale`; the hits are date formatting, extension names and `translations`).

## Source Log

| Date | Source | Finding | Established |
| --- | --- | --- | --- |
| 2026-12-29 | `autobyteus-application-sdk-contracts/src/application-iframe-contract.ts` (`hasOnlyKeys`, `isApplicationBootstrapPayload`) | The start message must have exactly its known keys; the check is compiled into every built page | Reproduced (P1) |
| 〃 | 〃, events open-link (749), voice-input (39), computer-viewer (986) | Three messages were added within contract 4: a side without them ignores them | Read; P2 |
| 〃 | `autobyteus-application-frontend-sdk/src/application-startup/*` | `startApplication` picks a provider (inside AutoByteus, or standalone), acquires the start data, then calls `onBootstrapped(context)`. The Studio provider ignores events it does not know | Read; P2 |
| 〃 | `autobyteus-web/components/applications/ApplicationIframeHost.vue` | Posts the start message once per launch (`deliveredBootstrapKey`) and owns all messages to the frame. It already uses `useLocalization` | Read |
| 〃 | `ApplicationKeptPage.vue`, `ApplicationSurface.vue`, `MobileApplicationHost.vue` | Desktop and phone use the same component; a page left by the user stays mounted | Read |
| 〃 | `autobyteus-web/localization/runtime/*`, `components/app/AppLocalizationGate.vue` | `resolvedLocale` is `en` or `zh-CN`; the UI waits until it is known; a switch sets it at once | Read; host probe |
| 〃 | `autobyteus-server-ts/src/standalone-application-host/` | The standalone host has no language setting | Read |
| 〃 | `autobyteus-application-frontend-sdk/src/{agent-chat,computer-viewer}`, `default-application-startup-screen.ts` | About sixty English texts of the SDK's own | Read (`grep`), FU-001 |
| 〃 | Open worktrees against `origin/personal` | Only autobyteus-930 touches the frontend SDK (`agent-chat-styles.ts`), no shared file | `git diff --name-only` |

## Runtime, Probe, Or Reproduction Findings

`probes/page-language-probe.mjs`: a host page and a frame with AutoByteus's sandbox; pages bundled with the published SDK 0.9.1 (npm) and with the prototype. Chromium 145 and WebKit 26: 5 of 5 each (`evidence/`).

| Case | Observation |
| --- | --- |
| P1 | SDK 0.9.1, `language` added to the start message: "Application failed to start … invalid bootstrap payload" |
| P2 | SDK 0.9.1, language as its own message, also after the start: starts and works |
| P3 | Prototype: the first own screen is Chinese, no English one before it; after the switch the texts are English, the typed text and the page's load ID are the same; messages for another launch are ignored |
| P4 | Prototype on a host that says nothing: the browser's language |
| P5 | Prototype standalone: the browser's language |

`probes/page-language-host-probe.spec.ts.txt`: the real `ApplicationIframeHost` and language runtime. A switch before the start sends nothing; the start sends language, then start message; each switch sends one message; the same language again sends none; none after unmount. Pass.

With the prototype applied, these existing tests fail only because their doubles lack the new member: 7 in `application-startup.test.mjs` (`createLanguage`) and 2 in `ApplicationIframeHost.spec.ts` (mocked `useLocalization` without `resolvedLocale`). The other 18 files in `components/applications/__tests__` pass.

- Not run: a built node with the desktop or phone app (API/E2E), and the web typecheck.
- Temporary diagnostics: the prototype was applied in this worktree and removed; its diff is in `probes/`.
- Run the browser probe: `node page-language-probe.mjs <node_modules with SDK 0.9.1 from npm> <frontend SDK dist> <checkout with installed packages> [chromium|webkit]`

## Persisted Data And State Facts

Nothing is stored.

## Product Design Request Context

`Not stated`. No AutoByteus screen changes.

## Supplemental Artifact Inventory

The probes and evidence above; owner Solution Designer; no approval applies.

## Assumptions, Unknowns, And Risks

None open.
