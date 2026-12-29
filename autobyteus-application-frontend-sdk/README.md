# @autobyteus/application-frontend-sdk

Frontend helper package for application UIs running in AutoByteus Studio or the standalone host.

## What it owns

- `startApplication(...)`
- `language` (`ApplicationLanguage`) in the `onBootstrapped` context. Read `language.current()` for the first screen and
  call `language.onChange(listener)` for switches in AutoByteus. Standalone, the tag is the browser's language at startup.
  The startup screen uses English or Simplified Chinese. The page supplies its own translations. See "Your page in the user's language" in `docs/custom-application-development.md`.
- `createApplicationClient(...)`
- `createApplicationBackendMountTransport(...)`
- provider-neutral startup states for bootstrap acquisition, application handoff, failure, and disposal
- schema-agnostic `applicationClient.backend` helpers for GraphQL, routes, queries, commands, and optional custom WebSockets; `query` and `command` are typed from the backend when the page passes its type (`startApplication<typeof backend>`, `ApplicationClient<D>`, `ApplicationBackendClient<D>`)
- sibling `applicationClient.notifications.subscribe(listener)` for backend notifications
- standard `applicationClient.agentCommunication.connect(address)` connections for application-bound agents and teams, and
  `readConversation(address, { before })`, `reopen(address)` and `interrupt(address)` for a binding's stored conversation
  plus `switchOptions(address, turnId)`, `switchModel(address, { from, to, turnId })` and `continueTurn(address, turnId)`
- the separate entry `@autobyteus/application-frontend-sdk/agent-chat` with `mountAgentChat({ client, agentName, conversation })`,
  a ready-made chat panel for one agent conversation (autobyteus-789). Inside an AutoByteus that can dictate, it has a
  microphone (autobyteus-39): AutoByteus records and the words go into the box; pass the client from startup itself.
  The panel follows the page in English or Simplified Chinese unless you pass your own `language`; update your texts with `chat.setTexts(…)`.
  See "Dictating a message" in `docs/custom-application-development.md`
- re-exported request/notification/context types from `@autobyteus/application-sdk-contracts`
- `applicationClient.computers.list()` for the application's computers (autobyteus-752), and two separate entries that
  show one; only they load noVNC. See "Computers" in `docs/custom-application-development.md`
  - `@autobyteus/application-frontend-sdk/computer-viewer` with `mountComputerViewer({ client, element, computerId })`,
    the ready-made viewer: the screen with its state, Take over / Give back, Maximize and what it says at its end
    (autobyteus-995). The handle has `giveBack()` and `dispose()`.
    The viewer follows the page in English or Simplified Chinese unless you pass your own `language`.
  - `@autobyteus/application-frontend-sdk/computer-screen` with
    `showComputerScreen(applicationClient, element, computerId, { mode })`, the bare screen for controls of your own. On a
    paired phone in AutoByteus, `setMode("control")` and a tap on the picture open AutoByteus's viewer of the computer;
    follow `screen.onModeChanged` for your own View/Control switch
- `applicationClient.requiredExtensions.list()` for what the node has of each extension the application's
  `requiredExtensions` declare (autobyteus-72): `ApplicationRequiredExtension[]` with one `state` each. Read it when the
  part that needs one is used. See "Required extensions" in `docs/custom-application-development.md`


## Conversation reads from 0.5.0

`readConversation` now resolves to `ApplicationAgentConversationPage | ApplicationAgentConversationPageV2`.
Check `"version" in page && page.version === 2` before using `model`, structured failure facts or `NOTICE`
entries. The unversioned page is still returned by older nodes. The chat panel offers a model change while idle,
and Continue or Switch model on the current failure. With a custom `conversation.send`, supply
`conversation.continueTurn` as well to enable them: handle the optional switch, reopen, follow and continue
through your app, returning `{ switched, continued }`. Never resend the question as a continuation.

## External custom application guide

For new external applications, use `@autobyteus/application-devkit` and the guide in `../docs/custom-application-development.md`. The starter template keeps app-authored startup on `startApplication(...)` in both production and dev bootstrap modes.

## Usage

```ts
import {
  startApplication,
} from '@autobyteus/application-frontend-sdk'

startApplication({
  rootElement: document.getElementById('app-root'),
  onBootstrapped: async ({ runtimeBootstrap, applicationClient, rootElement }) => {
    rootElement.textContent = `Started ${runtimeBootstrap.application.name}`

    const result = await applicationClient.backend.graphql({
      query: 'query BriefsQuery { briefs { briefId title } }',
      operationName: 'BriefsQuery',
    })

    console.log(result)
  },
})
```

### Typed backend calls

Import the backend definition's type (only its type: `import type`, so nothing of the backend is bundled into the page) and pass it to `startApplication`. `query` and `command` then take only the backend's handler names and each handler's declared input, and give its result as JSON brings it: a `Date` becomes a `string`, functions and `undefined` members are dropped (`JsonSerialized`).

```ts
import { startApplication } from '@autobyteus/application-frontend-sdk'
import type backend from '../backend/index.js'

startApplication<typeof backend>({
  rootElement: document.getElementById('app-root'),
  onBootstrapped: async ({ applicationClient }) => {
    const leads = await applicationClient.backend.query('listLeads', { limit: 5 })
    console.log(leads.length)
  },
})
```

Without the type argument, every name and input is accepted and results are `unknown`, as before. The types check the page's code, not the request: the backend still receives whatever arrives. A typed client is accepted wherever a client is taken (`showComputerScreen`, an app's own helpers).

## Notes

- `startApplication(...)` resolves either the Studio iframe provider or the top-level same-origin standalone provider, then owns bootstrap acquisition, startup-failure containment, and business UI handoff.
- Business app code should begin inside `onBootstrapped(...)` and should not own pre-bootstrap waiting/failure/direct-open UX.
- `applicationClient` is the generic backend-mount client created after bootstrap validation succeeds.
- `runtimeBootstrap.transport` supplies absolute browser-visible bases for backend request/response, notifications, optional custom backend WebSockets, and standard agent communication.
- GraphQL, routes, query, and command URLs derive from that base instead of becoming parallel sources of truth.
- `applicationClient.agentCommunication.connect(address)` is the standard provider-neutral bidirectional path for a bound agent, whole team, or static team member. It does not require an application backend proxy route.
- The public target address is exactly `{ bindingId, memberAddress }`: use `memberAddress: null` for the bound Agent or Team root and a canonical rooted value such as `/reviewer` or `/research/reviewer` for one configured Team member. Physical run IDs are not public selectors; Application Orchestration authorizes the binding and performs the sole logical-to-physical translation.
- The live agent connection reports one turn at a time per producer. Between `TURN_STARTED` and the turn end, expect text deltas (`TEXT_DELTA`) and tool activity (`TOOL_STARTED`, `TOOL_FINISHED`), not tool results. Each turn ends with exactly one of `TURN_COMPLETED`, `TURN_INTERRUPTED` or `ERROR` (failed). Use published artifacts for durable structured output.
- `applicationClient.backend.connectWebSocket(path, options)` is a separate optional escape hatch for custom realtime business protocols.
- The client exposes no raw browser socket, runtime-id API, or application authentication surface.
- Studio iframe correlation remains provider-internal; application code receives only the normalized runtime identity and endpoints.
- `applicationClient.notifications.subscribe(listener)` is optional; omit the notification transport if the app UI does not use backend notifications.
- The SDK does not own app business schemas or generated clients. Those stay inside each application workspace.
- The computer list and a computer's screen use two more URLs that the SDK derives from the bootstrap (no bootstrap key): `<page base>/computers` and `<page base>/computers/<computerId>/desktop`, where a page base is a transport base URL without its last segment (`autobyteus-web/docs/application-bundle-iframe-contract.md`). `list()` throws `ApplicationComputersError` with `COMPUTERS_NEED_STUDIO` (standalone host) or `COMPUTERS_UNAVAILABLE`; a screen ends with `removed`, `not-available`, `too-many-screens` or `connection-failed`. See "Computers" in `docs/custom-application-development.md`.

## Teaching samples

- `../applications/brief-studio/README.md`
- `../applications/socratic-math-teacher/README.md`
- `../applications/computer-desk/README.md` (computers; AGPL-3.0-only, unlike the two samples above)
