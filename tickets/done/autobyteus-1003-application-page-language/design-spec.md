# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-001`; requirements approved by the Solution Designer within the direction, user informed (requirements-doc.md)
- Supplements: the probes (evidence)
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: `investigation-notes.md`
- Authorities read (2026-12-29): `references/design-principles.md`, `DESIGN.md`
- Conflicts between principles: none

## Current-State Read

AutoByteus loads an application's page in a sandboxed frame. The page says it is ready; `ApplicationSurface.handleReady` builds the start message, and `ApplicationIframeHost` posts it once per launch. In the page, the SDK's `startApplication` waits for it and calls `onBootstrapped(context)`. Desktop and phone use the same two components, and a page the user leaves stays mounted. Nothing on this path carries a language. A built page refuses a start message with a key it does not know (P1), and ignores a message whose event it does not know (P2).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`: contracts package, frontend SDK, one web component, documents.
- Architectural risk: `High`: a new message in the public contract between AutoByteus and separately built pages, and a new member of the SDK's start context. Nothing is stored; no server code changes.
- Escalation trigger: any need to change the start message, or to give the language to the server or a backend.

## Architecture Investigation Evidence

| Source | Observation | Decision Supported |
| --- | --- | --- |
| `application-iframe-contract.ts` `isApplicationBootstrapPayload`; P1 | Exact keys, checked in built pages | Its own message, not a key |
| P2 | Unknown events are ignored | No new contract version |
| P3; host probe | Two messages posted one after the other arrive in that order | The language goes right before the start message, so no waiting and no flash |
| `ApplicationIframeHost.vue` `postBootstrapEnvelope`, `deliveredBootstrapKey` | Owns the frame's messages and knows when the page was started | It sends the language |
| `ApplicationKeptPage.vue` | A kept page stays mounted | One watch reaches hidden pages too |

## Intended Change

AutoByteus tells each page its language right before the start message and at each switch. The SDK gives it to the application as `language` in the start context.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-004; the files in the mapping below.
- Derived consumers: `N/A`.
- Deliberately left alone: the start message, the launch hints in the page's address and the standalone start data; the SDK's ready-made parts (FU-001); samples and the starter template; the server; `ApplicationSurface.vue`; the extension page bridge, a different contract; `DESIGN.md`, `TESTING.md`, `RELEASE.md`; SDK version numbers and the version table.
- Follow-ups: FU-001.

## Terminology

- **Language** (of an application's page): the tag of the language AutoByteus is shown in (`resolvedLocale` in the web), or the browser's when AutoByteus has not told the page.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Path | Target Path | Spine |
| --- | --- | --- | --- | --- |
| UC-001, UC-003 | New | Ready → start message → `onBootstrapped` | Ready → language message → start message → `onBootstrapped({ language })` → `language.current()` | DS-001 |
| UC-002 | New | — | Settings → `resolvedLocale` → `ApplicationIframeHost` → page → `onChange` listeners | DS-002 |
| UC-004 | New | Standalone provider | `navigator.language` → `language.current()` | DS-001 |
| UC-005 | Passing through | Whole start path | Same; the message is ignored | — |
| UC-006 | Passing through | `handleReady` | Unchanged | — |

## Relevant Supplemental Task Artifacts

`probes/page-language-prototype.diff.txt` (what was tried), the two probes and their evidence.

## Task Design Health Assessment (Mandatory)

- Change posture: `Feature`
- Current design issue found: `No`. The frame's messages have one owner, and three events were added the same way.
- Structural triggers: data contract (below). Empty indirection: the new SDK file holds state, listeners and the message check, so it does not only forward.
- Deliberate deviations: `None`. Root cause classification: `No Design Issue Found`. Refactor needed now: `No`.
- Residual risk: none.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: this section, then `autobyteus-web/docs/application-bundle-iframe-contract.md`.
- Shown to the user: in the conversation, 2026-12-29.

| Message | Boundary | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| `autobyteus.application.host.language` | AutoByteus → page | `applicationId`, `iframeLaunchId` | Which launch it is for, as in every message | `ApplicationIframeHost` | SDK `createStudioIframeLanguage` |
| 〃 | 〃 | `language` | The language AutoByteus is shown in now, a language tag: `en` or `zh-CN` today | 〃 | 〃 |

```json
{ "channel": "autobyteus.application.host", "contractVersion": "4",
  "eventName": "autobyteus.application.host.language",
  "payload": { "applicationId": "garden__pkg__garden", "iframeLaunchId": "…", "language": "zh-CN" } }
```

- Lifecycle: sent once right before the start message, then at each change while the page is mounted. The page does not answer and does not ask.
- The reader checks exactly these keys, as for the other events; any non-empty `language` is accepted.
- Contract version stays `4`, the frontend SDK contract version stays `7`.
- Not in the contract, because nothing reads it: whether the user chose the language or follows the system; the list of languages; a translated name (DEC-003).

What the application gets:

```ts
startApplication({
  rootElement,
  onBootstrapped: ({ rootElement, language }) => {
    const show = (tag: string) => {
      document.documentElement.lang = tag
      render(rootElement, texts[tag] ?? texts.en)
    }
    show(language.current())
    language.onChange(show)
  },
})
```

### Data Contract Validation

| UC ID | Flow Step | Reads | Served By The Contract? |
| --- | --- | --- | --- |
| UC-001 | First screen | `language` before the start | Yes (P3) |
| UC-002 | Switch, open or hidden page | `language` again | Yes (P3, host probe) |
| UC-004 | Standalone | No message | Yes: the browser's language (P5) |
| UC-005 | Page of an earlier SDK | Ignores it | Yes (P2) |

- Change the validation caused: a `language` key in the start message was the first idea and stops every built page (P1).

## Persisted Data / State Transition Decision

- `Not Affected`.

## Data-Flow Spine Inventory

| Spine | Scope | Use Case(s) | Attached At | Start | End | Governing Owner |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001, UC-003, UC-004 | - | The page is ready | Its first screen in the language | `startApplicationWithDependencies` in the page, `ApplicationIframeHost` in AutoByteus |
| DS-002 | Primary | UC-002 | - | Switch in Settings | The page's texts change | `ApplicationIframeHost` |

## Primary Execution Spine(s)

- DS-001: `startApplication → provider.createLanguage (listens) → provider.acquire (ready) → ApplicationSurface.handleReady → ApplicationIframeHost: language, then start message → onBootstrapped({ language })`
- DS-002: `LanguageSettingsManager → localizationRuntime.resolvedLocale → ApplicationIframeHost → language message → createStudioIframeLanguage → the application's listener`

## Spine Narratives (Mandatory)

- **DS-001.** The coordinator asks the provider for the language source before `acquire`, so it listens before the page says it is ready. `ApplicationIframeHost` posts the language and then the start message in the same step; the browser delivers them in order, so `current()` is right when `onBootstrapped` runs. Without a message `current()` is `navigator.language`. The standalone provider's source is that value and never changes.
- **DS-002.** One watch on `resolvedLocale` posts the new language when this frame's start message was delivered (`deliveredBootstrapKey`). Before that nothing is sent: the start sends the language of that moment. A kept page is mounted, so it hears the switch while the user is in Settings. In the page the source updates its value and calls the listeners. `dispose()` of the startup removes the message listener and the listeners.

## Ownership Map

```text
ApplicationIframeHost (autobyteus-web/components/applications/ApplicationIframeHost.vue; existing, modified)
- Decides: now which messages reach the frame and when the start message was delivered; after also when the language is sent
- Does not own: the language (localizationRuntime)

createStudioIframeLanguage, createStandaloneLanguage (autobyteus-application-frontend-sdk/src/application-language.ts; planned)
- Holds: the page's current language and its listeners
- Decides: which messages count (parent window, host origin, this launch), as application-voice-input.ts does
- Does not own: the page's texts; which languages exist

startApplicationWithDependencies (…/application-startup/application-startup-coordinator.ts; existing, modified)
- After: creates the language source before acquire, hands it over, disposes it
```

## Off-Spine Concerns Around The Spine

None.

## Existing Capability / Subsystem Reuse Check

| Need | Places Searched | Found | Decision |
| --- | --- | --- | --- |
| Messages to the page | `git grep postMessage`, contracts | `ApplicationIframeHost`, the contract's envelopes | Extend |
| A language in the SDK | `git grep -i "locale\|language"` | None | New file |
| AutoByteus's language | Web `localization/` | `useLocalization().resolvedLocale` | Use |

## Main Domain Subject Naming Check

`language`, as `translations`' "language tag" and Settings → Language; not `locale`, since no number or date format is meant.

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Reason | Change |
| --- | --- | --- | --- | --- | --- |
| 1 | The language now | `localizationRuntime`; the page's source | One owner | The page holds what it was told | — |
| 1 | Check that a message is for this page | `application-voice-input.ts`, `host-computer-viewer.ts`, new source | Separate, existing shape | Three lines with the shared `doesApplicationHostOriginMatch`; each reads its own event | — |
| 1 | The system language rule | Web `systemLocaleResolver`; page's `navigator.language` | Separate owners | The web picks among its own languages; a standalone page has others (an application may offer French) | — |

## Ownership Boundaries

Applications read `context.language`; they never listen for the message themselves. `dispose` belongs to the startup and is not in the public type.

## Dependency Rules

| From | To | Rule |
| --- | --- | --- |
| `application-startup/*` | `application-language.ts` | Allowed |
| `application-language.ts` | `@autobyteus/application-sdk-contracts` | Allowed |
| `ApplicationIframeHost.vue` | `useLocalization`, contracts | Allowed (exists) |
| `ApplicationSurface.vue` | The language | Forbidden: one sender |

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity |
| --- | --- | --- | --- |
| `ApplicationLanguage { current(): string; onChange(listener: (language: string) => void): () => void }` (public) | The page's language | Now, and each change; returns how to stop | — |
| `ApplicationLanguageSource = ApplicationLanguage & { dispose(): void }` (internal) | 〃 | Its end | — |
| `ApplicationBootstrapProvider.createLanguage(): ApplicationLanguageSource` | 〃 | Called before `acquire`, unlike the other `create…` | — |
| `createApplicationLanguageEnvelope`, `isApplicationLanguageEnvelope` | The message | As the other events' pairs | Application and launch |

## Subsystem / Capability-Area Allocation

Contracts (message), frontend SDK (source, start context), web applications (sender). All extended; none new.

## Reusable Owned Structures Check

None needed.

## Target Subsystem / Folder / File Mapping

| Path | Change | Responsibility |
| --- | --- | --- |
| `autobyteus-application-sdk-contracts/src/application-iframe-contract.ts`; `tests/application-iframe-contract.test.mjs` | Modify | Event, payload, envelope, its check and maker |
| `autobyteus-application-frontend-sdk/src/application-language.ts` | Add | The two sources and the types |
| `autobyteus-application-frontend-sdk/src/application-startup/{application-bootstrap-provider,standalone-same-origin-bootstrap-provider,studio-iframe-bootstrap-provider,application-startup-types,application-startup-coordinator}.ts` | Modify | `createLanguage`; `navigator` in the startup window; `language` in the context; dispose |
| `autobyteus-application-frontend-sdk/src/index.ts` | Modify | Export the type `ApplicationLanguage` |
| `autobyteus-application-frontend-sdk/tests/application-language.test.mjs` (named in the `test` script of `package.json`), `tests/application-startup.test.mjs`, `tests/application-startup.type-test.ts` | Add; Modify | The sources; the providers' doubles get `createLanguage`; the context's type |
| `autobyteus-web/components/applications/ApplicationIframeHost.vue`; `__tests__/ApplicationIframeHost.spec.ts` | Modify | Send before the start message and at each switch; the spec's `useLocalization` double gets `resolvedLocale` |
| `docs/custom-application-development.md` | Modify | New section "Your page in the user's language" after "Name and description in other languages": the example above; the values (`en`, `zh-CN`; another tag later, so fall back to your own default); the open page is told, not reloaded; standalone gives the browser's tag, such as `en-US`; the backend is not told, pass the language with the call that needs it; the ready-made parts are still English; **Versions**. "Your page is not translated by this" points to it |
| `autobyteus-web/docs/application-bundle-iframe-contract.md` | Modify | Section "Language message" |
| `autobyteus-web/docs/applications.md` | Modify | One line under "Names in AutoByteus's language" and one under "Iframe Bootstrap v4" |
| `autobyteus-application-frontend-sdk/README.md`, `GLOSSARY.md` | Modify | `language` in the context; the term beside **Shown name** |
| `ApplicationSurface.vue`, `ApplicationKeptPage.vue`, `ApplicationFullModeHost.vue`, `MobileApplicationHost.vue`, `localizationRuntime.ts` | Keep | On the spines, unchanged |

Folder boundary check: clear.

## Legacy Removal Policy (Mandatory)

- Compatibility wrappers, dual paths or fallbacks: `None`. `navigator.language` is the value of a page nobody told anything, needed for standalone.

## Removal / Decommission Plan (Mandatory)

Nothing becomes unnecessary; no dead code found in the touched files.

## Backward-Compatibility Rejection Log (Mandatory)

| Mechanism | Why Considered | Decision |
| --- | --- | --- |
| A page tells AutoByteus whether it knows a `language` key in the start message | One message instead of two | Rejected: a negotiation for one value |
| A new contract version | The start message could grow | Rejected: every built application would have to be rebuilt (UC-005) |

## Concrete Examples / Shape Guidance

| Topic | Chosen | Avoided | Why |
| --- | --- | --- | --- |
| First value | Pushed right before the start message | The page asks after the start, as for dictation | The answer comes after the first screen: a flash |
| First value | One message for start and switch | A hint in the page's address, and a message for switches | Two ways for one fact; the address would hold an old language |
| Application's side | `current()` and `onChange` | A `language` string in `runtimeBootstrap` | It would be wrong after the first switch |

## Change / Refactor Sequence

1. Take in `origin/personal` (SDK 0.10.0 may have landed). 2. Contracts. 3. Frontend SDK. 4. Web. 5. Documents.

## Key Tradeoffs

- An application must do something for its open page to follow a switch (`onChange`). One that reads `current()` only is right at its next start.

## Risks

- None known. A page's own code that listens to all messages of its window would see one more; the platform's documents never offered that.

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001, UC-003: start in Chinese and in English | Pass | P3 |
| UC-001: the language is switched while the page is loading | Pass | Nothing is sent; the start sends the new one (host probe) |
| UC-001: Reload page, or Retry after a failed start | Pass | A new launch mounts a new `ApplicationIframeHost` (`iframeMountKey`), which starts again |
| UC-002: page open, or kept while the user is in Settings | Pass | Mounted; one message per switch |
| UC-002: "System" chosen, same result | Pass | `resolvedLocale` does not change: no message |
| UC-002: a page without a listener | Pass | It stays as it is |
| UC-001, UC-002 on the phone | Pass | Same components |
| UC-004 | Pass | P5 |
| UC-005: start and switch | Pass | P2 |
| UC-005, first idea | Fixed | A key in the start message stopped the page (P1): its own message |
| UC-006 | Pass | `handleReady` unchanged |
| Dependencies, overlap, inventory | Pass | — |

## Guidance For Implementation

- `probes/page-language-prototype.diff.txt` is the code as tried; it type-checked in both SDK packages. The web typecheck was not run with it: run it in a clean checkout, and tell the Solution Designer if it aborts at its memory limit (autobyteus-1018).
- Keep the host probe's case as a test in `ApplicationIframeHost.spec.ts`.
- For the rendered check, `application-name-language-probe.mjs` already switches the language in Settings with an application's page open (NL-03, NL-10, and `MSP-1001-1` on the phone); its page source can read `language`.
- Invented applications only; name no private application.
