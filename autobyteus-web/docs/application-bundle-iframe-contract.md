# Application bundle iframe contract v4

This document describes the current iframe/bootstrap contract used by bundled applications.

The authoritative runtime contract lives in:

- `../../autobyteus-application-sdk-contracts/src/application-iframe-contract.ts`

## Key contract points

- the browser host owns launch readiness and iframe bootstrap
- each page the host starts gets one ephemeral `iframeLaunchId` to identify the launch in messages: Enter on an application with no kept page, attaching to an application the node already runs, and Reload page each start a new page. Leaving an application keeps its page, so entering it again shows the same page with the same `iframeLaunchId` and sends no new bootstrap
- the iframe app sends `autobyteus.application.ui.ready`
- the host replies with the [language message](#language-message), then `autobyteus.application.host.bootstrap`; the page has an opaque origin, so the host accepts the ready message by the iframe's window (origin `"null"`) only while it waits for that launch, and posts the bootstrap once per launch with target origin `*` (the bootstrap carries no secret beyond the page's own URLs)
- bundle-side startup ownership belongs to `startApplication(...)` in `@autobyteus/application-frontend-sdk`
- the bootstrap payload carries exact fixed desktop bases for backend request/response, notifications, optional custom backend WebSockets, and standard agent communication
- app business APIs derive GraphQL, route, query, and command endpoints from `backendBaseUrl`
- `applicationClient.agentCommunication.connect(address)` derives its canonical target URL from `agentCommunicationWebSocketBaseUrl`
- `applicationClient.backend.connectWebSocket(path, options)` derives optional custom business sessions from `backendWebSocketBaseUrl`
- the bootstrap and client expose no application authentication field
- normal app backend request context contains only the durable `applicationId`

## Isolation of the application page

Since autobyteus-39 the host loads the application's page in an iframe with
`sandbox="allow-scripts allow-forms allow-modals"` and the node serves it under the same sandbox policy, so the page
runs in an opaque origin (`"null"`). That is why the ready message is accepted by the iframe's window, and why the
bootstrap `transport` URLs, which live under the application's own page path, are the page's only node endpoints.

What the isolation means for application authors (no browser storage or cookies, no access to node APIs, traffic only
through the SDK's transport, a page path that changes when the node restarts) is written once, in
[Application page isolation](../../docs/custom-application-development.md#application-page-isolation).

The wire contract (v4 hints, ready/bootstrap, payload shape) is unchanged by the isolation, so already-built
applications need no change.

## Language message

`ApplicationIframeHost.vue` posts this to the frame immediately before the bootstrap, then whenever the window's
resolved language changes, including while the page is hidden. It sends nothing before the launch is ready.
There is no request or reply.

```ts
{
  channel: 'autobyteus.application.host',
  contractVersion: '4',
  eventName: 'autobyteus.application.host.language',
  payload: { applicationId: string, iframeLaunchId: string, language: string }  // exactly these keys
}
```

The three fields are non-empty strings. `language` is a language tag, currently `en` or `zh-CN`. The SDK listens
before sending ready and accepts the message only from its parent window at the expected host origin for this
application and launch. Earlier SDKs ignore this event. The bootstrap payload stays unchanged: a new key there
would cause already-built pages to reject it.

See [Your page in the user's language](../../docs/custom-application-development.md#your-page-in-the-users-language)
for the SDK interface and standalone behavior.

## Open-link request

Since autobyteus-749 the page can ask the host to open an outside web page in the user's browser; the contract version
stays `4` (an older page never sends it, an older host ignores it):

```ts
{
  channel: 'autobyteus.application.host',
  contractVersion: '4',
  eventName: 'autobyteus.application.ui.open-link',
  payload: { applicationId: string, iframeLaunchId: string, url: string }  // exactly these keys
}
```

- The SDK sends it for a click on an outside `http(s)` link (one not under the page's own path) and for
  `context.openExternalLink(url)`, to the host origin from the launch hints (`*` for the packaged desktop's `file://`).
  There is no reply.
- `ApplicationIframeHost.vue` accepts it only from its own iframe's window, origin `"null"`, for its own
  `applicationId` and `iframeLaunchId`, and logs the application and launch but never the URL. The surface passes it on
  only after the page is bootstrapped.
- The host decides with the Link Opening Rules (`applications.md`, Outside links): the user's recent click in
  AutoByteus's window, `http`/`https` only, never AutoByteus's or the node's address, one request at a time, a quiet
  period after a Cancel, and AutoByteus's own "Open link?" box unless the user trusts the application. The desktop app
  opens the link through main (`application-page:open-url`), which checks the scheme again.
- What application authors need to know is written once, in
  [Links to outside sites](../../docs/custom-application-development.md#links-to-outside-sites).

## Voice input request and update

Since autobyteus-39 the page can ask AutoByteus to dictate, so that an application's agent chat has a microphone. The
page never gets the microphone: its sandbox is unchanged and AutoByteus records with its own voice store. The contract
version stays `4` (an older page never sends the request; an older host ignores it and the page shows no microphone).

```ts
// page → host
{
  channel: 'autobyteus.application.host',
  contractVersion: '4',
  eventName: 'autobyteus.application.ui.voice-input',
  payload: { applicationId: string, iframeLaunchId: string, request:            // exactly these keys
    | { kind: 'watch' }                                                        // tell me about availability
    | { kind: 'start' | 'stop' | 'cancel', dictationId: string } }
}
// host → page
{
  channel: 'autobyteus.application.host',
  contractVersion: '4',
  eventName: 'autobyteus.application.host.voice-input',
  payload: { applicationId: string, iframeLaunchId: string, update:            // exactly these keys
    | { kind: 'status', available: boolean, busy: boolean }
    | { kind: 'phase', dictationId: string, phase: 'starting' | 'recording' | 'transcribing' }
    | { kind: 'ended', dictationId: string, text: string | null } }             // null: no words
}
```

- The page receives nothing else: no audio, device names, voice settings, error details or node address. Each dictation
  it asks for ends with exactly one `ended`, also when AutoByteus refuses it.
- `ApplicationIframeHost.vue` accepts a request only from its own iframe's window, origin `"null"`, for its own
  `applicationId` and `iframeLaunchId`, and logs the kind and those IDs only. `ApplicationSurface.vue` gives it to
  `composables/applications/useApplicationDictation.ts`, which decides.
- The host's rules are written in `applications.md`, App chat dictation.
- What application authors need to know is written once, in
  [Dictating a message](../../docs/custom-application-development.md#dictating-a-message).

## URL launch hints

The host appends these query hints to the bundle entry HTML URL:

- `autobyteusContractVersion=4`
- `autobyteusApplicationId=<application id>`
- `autobyteusIframeLaunchId=<ephemeral iframe bootstrap id>`
- `autobyteusHostOrigin=<normalized host origin>`

## Bootstrap payload shape

```ts
export type ApplicationBootstrapPayload = {
  host: {
    origin: string
  }
  application: {
    applicationId: string
    localApplicationId: string
    packageId: string
    name: string
  }
  iframeLaunchId: string
  requestContext: {
    applicationId: string
  }
  transport: {
    backendBaseUrl: string | null
    backendNotificationsUrl: string | null
    backendWebSocketBaseUrl: string | null
    agentCommunicationWebSocketBaseUrl: string | null
  }
}
```

## Computer viewer request and update

Since autobyteus-986 the page can ask the host to show one of its application's computers in the host's own screen
viewer. Only the phone's application host has one. The contract version stays `4` (an older page never sends the
request; an older host, the desktop and a standalone host never answer it, and the page keeps the picture in itself).

```ts
// page → host
{
  channel: 'autobyteus.application.host',
  contractVersion: '4',
  eventName: 'autobyteus.application.ui.computer-viewer',
  payload: { applicationId: string, iframeLaunchId: string, request:            // exactly these keys
    | { kind: 'watch' }                                                        // is there a viewer?
    | { kind: 'open', viewId: string, computerId: string, mode: 'view' | 'control' }
    | { kind: 'close', viewId: string } }
}
// host → page
{
  channel: 'autobyteus.application.host',
  contractVersion: '4',
  eventName: 'autobyteus.application.host.computer-viewer',
  payload: { applicationId: string, iframeLaunchId: string, update:             // exactly these keys
    | { kind: 'available' }                                                    // the answer to `watch`
    | { kind: 'closed', viewId: string } }                                     // that view is over, or was refused
}
```

- `computerId` is an ID from the page's computer list, never an address. The host builds the stream's address from its
  own page path, so a page cannot point the viewer elsewhere, and the node's ownership check decides whether the
  computer is the application's. The viewer gives the page nothing but `closed`.
- `ApplicationIframeHost.vue` accepts a request only from its own iframe's window, origin `"null"`, for its own
  `applicationId` and `iframeLaunchId`, and logs the kind and those IDs only. `ApplicationSurface.vue` passes it up only
  for the current bootstrapped page, to the phone's `composables/mobile/useMobileApplicationComputer.ts`, which opens
  the viewer only for the application on screen, with nothing over it, one at a time.
- The SDK sends these for `showComputerScreen` and its computer viewer (`mountComputerViewer`); what application authors
  need to know is written once, in [Computers](../../docs/custom-application-development.md#computers).

The payload intentionally does **not** contain a platform-owned execution id, app session id, or prelaunched runtime summary. `iframeLaunchId` is not a durable app instance, run, or business identity.

### One page base (autobyteus-752)

Both hosts build every transport URL of a page as `<page base>/<name>`: Studio under
`/rest/application-pages/<applicationId>/<pageToken>/` and `/ws/application-pages/<applicationId>/<pageToken>/`, the
standalone host under `/_autobyteus/`. This is part of the contract: a host keeps every transport URL under one page
base, so the frontend SDK can derive the page's other URLs without a new bootstrap key
(`autobyteus-application-frontend-sdk/src/application-page-base-urls.ts`):

- HTTP page base = `backendBaseUrl` without its last path segment. The page's computer list is
  `GET <HTTP page base>/computers` → `200 { computers }`; the standalone host answers
  `409 { code: "COMPUTERS_NEED_STUDIO", message: "Computers need AutoByteus Studio." }`.
- WebSocket page base = `agentCommunicationWebSocketBaseUrl` without its last path segment. A computer's desktop
  stream is `<WS page base>/computers/<computerId>/desktop?mode=view|control` (Studio only; like the list, for the
  owner and, on a paired phone, with the phone's page pass).
  Its closes: 4400 an invalid request or viewer protocol, 4404 a computer that is unknown, not ready, removed or not this
  application's, 4429 too many streams on the node, 4502 the computer's desktop went away. With a `null`
  agent-communication base the SDK's screen ends with `connection-failed`.

## Studio development

External app authors can use the real Studio import/reload path through
`@autobyteus/application-devkit`:

```bash
autobyteus-app dev --host studio
```

Studio retains the v4 query hints and bootstrap exchange. The frontend SDK keeps
that wire behavior inside its Studio provider and normalizes it before business
application code runs.

## Frontend usage pattern

```ts
import {
  startApplication,
} from '@autobyteus/application-frontend-sdk'

startApplication({
  rootElement: document.getElementById('app-root'),
  onBootstrapped: ({ runtimeBootstrap, applicationClient, rootElement }) => {
    rootElement.textContent = `Started ${runtimeBootstrap.application.name}`
    void applicationClient.backend.graphql({
      query: 'query HealthQuery { __typename }',
      operationName: 'HealthQuery',
    })
  },
})
```

## Teaching samples

- `applications/brief-studio/`
- `applications/socratic-math-teacher/`
- `applications/computer-desk/` (computers: the list, a screen, the computer events)

## Related docs

- [`../../docs/custom-application-development.md`](../../docs/custom-application-development.md)
