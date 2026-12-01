# Application bundle iframe contract v4

This document describes the current iframe/bootstrap contract used by bundled applications.

The authoritative runtime contract lives in:

- `../../autobyteus-application-sdk-contracts/src/application-iframe-contract.ts`

## Key contract points

- the browser host owns launch readiness and iframe bootstrap
- each route entry/reload gets one ephemeral `iframeLaunchId` for iframe bootstrap correlation only
- the iframe app sends `autobyteus.application.ui.ready`
- the host replies with `autobyteus.application.host.bootstrap`; the page has an opaque origin, so the host accepts the ready message by the iframe's window (origin `"null"`) only while it waits for that launch, and posts the bootstrap once per launch with target origin `*` (the bootstrap carries no secret beyond the page's own URLs)
- bundle-side startup ownership belongs to `startApplication(...)` in `@autobyteus/application-frontend-sdk`
- the bootstrap payload carries exact fixed desktop bases for backend request/response, notifications, optional custom backend WebSockets, and standard agent communication
- app business APIs derive GraphQL, route, query, and command endpoints from `backendBaseUrl`
- `applicationClient.agentCommunication.connect(address)` derives its canonical target URL from `agentCommunicationWebSocketBaseUrl`
- `applicationClient.backend.connectWebSocket(path, options)` derives optional custom business sessions from `backendWebSocketBaseUrl`
- the bootstrap and client expose no application authentication field
- normal app backend request context contains only the durable `applicationId`

## Isolation of the application page

Since autobyteus-39 an application's page runs isolated from the node it is installed on:

- **Opaque origin.** Studio loads the page in an iframe with `sandbox="allow-scripts allow-forms allow-modals"`
  (and `allow="clipboard-write"`), and the node serves every page file, every response of the application's own backend
  routes, and the icon with `Content-Security-Policy: sandbox allow-scripts allow-forms allow-modals`. So the page runs
  with origin `null` also when its URL is opened any other way. Scripts, form submit handlers, `alert`/`confirm`/`prompt`
  and copying to the clipboard on a user action work; popups, top-level navigation and `allow-same-origin` are not granted.
- **No browser storage or cookies.** `localStorage`, `sessionStorage`, IndexedDB and `document.cookie` are unavailable in
  an opaque origin (they throw). Keep state in the application backend (its storage) and read it through the transport.
- **No access to node APIs.** The node refuses the page's requests (`Origin: null`) everywhere except the page's own
  sanctioned endpoints, and those check an unguessable token in the page path. A page cannot call node GraphQL, Studio
  REST or WebSocket routes, owner actions, or another application's backend.
- **Traffic only through the SDK's transport.** The bootstrap `transport` URLs (`backendBaseUrl` and the three WebSocket
  bases) are the page's only node endpoints. They live under the application's page path
  `/application-pages/<applicationId>/<pageToken>`, which changes when the node restarts; never build or store them
  yourself. Relative URLs of the page's own files (`./app.js`, `./styles.css`) keep working.
- **HTML the application renders itself acts as its page.** HTML your backend routes return and `srcdoc` frames your page
  creates inherit the page's URL, and with it its access. Treat untrusted HTML you show as you would in any web page.

Already-built applications need no change: the wire contract (v4 hints, ready/bootstrap, payload shape) is unchanged.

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

The payload intentionally does **not** contain a platform-owned execution id, app session id, or prelaunched runtime summary. `iframeLaunchId` is not a durable app instance, run, or business identity.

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

## Related docs

- [`../../docs/custom-application-development.md`](../../docs/custom-application-development.md)
