# @autobyteus/application-backend-sdk

Backend helper package for application bundle backends executed by the AutoByteus application worker runtime.

## What it owns

- `defineApplication(...)`
- the `ApplicationDeclarations` interface the devkit's generated declarations augment (typed tool inputs and configuration)
- `createTestHandlerContext(...)` for handler tests, from `@autobyteus/application-backend-sdk/testing`
- pure target-address builders for bound agents, whole teams, and static team members
- re-exported backend definition, handler, request, storage, notification, named context-capability, resource-slot, and execution-event types from `@autobyteus/application-sdk-contracts`


## External custom application guide

For new external applications, use `@autobyteus/application-devkit` and the guide in `../docs/custom-application-development.md`. The starter template writes backend source under `src/backend` and packages the generated runtime backend under `dist/importable-package/applications/<app-id>/backend`.

## Usage

```ts
import { defineApplication } from '@autobyteus/application-backend-sdk'

export default defineApplication({
  definitionContractVersion: '7',
  graphql: {
    execute: async (request, context) => {
      if (request.operationName === 'StatusQuery') {
        return {
          data: {
            status: {
              applicationId: context.requestContext?.applicationId ?? null,
            },
          },
        }
      }
      return {
        data: null,
        errors: [{ message: `Unsupported operation ${request.operationName}` }],
      }
    },
  },
  artifactHandlers: {
    persisted: async (artifact, appContext) => {
      const published = await appContext.publishedArtifacts.list(artifact.runId)
      await appContext.publishNotification('artifact-observed', {
        artifactId: artifact.artifactId,
        revisionId: artifact.revisionId,
        publishedCount: published.length,
      })
    },
  },
  agentToolHandlers: {
    get_application_status: async (_args, context) => {
      const applicationId = context.caller.applicationId
      return {
        content: [{ type: 'text', text: `Application ${applicationId} is ready.` }],
        structuredContent: { applicationId, ready: true },
      }
    },
  },
})
```

## Typed inputs, declarations and tests

A query or command may declare its input type, and `defineApplication` keeps it, so a page that names the backend
(`startApplication<typeof backend>`, see the frontend SDK) gets typed calls:

```ts
export default defineApplication({
  definitionContractVersion: '7',
  queries: {
    listLeads: async (input: { limit: number }, context) => readLeads(context, input.limit),
  },
})
```

**A declared input type is not validated.** The host passes on whatever the caller sent; the type is a promise about
your own page, not a check. Validate what you rely on (a schema library, or your own checks) in a handler whose
callers you do not control. A handler that declares no input type receives `unknown`, as before.

**Application declarations.** The devkit writes `.autobyteus/types/application-declarations.d.ts` from
`application.json` (its `agentTools` and `configurationFields`); it augments this package's
`ApplicationDeclarations` interface. With it:

- an agent tool handler's input is typed from the tool's `inputSchema` (required and optional properties, string
  `enum` as a union, arrays), and a handler for a tool `application.json` does not declare is a type error;
- `context.configuration.read()` types `values` by field key (a `choice` as the union of its option values). Every
  value is `| null`, also for a field with a `default`: a saved value that no longer satisfies the declaration (after
  an update changed its options or limits) is read as `null`. `resolveSecret` takes only declared secret keys.

Without the file (or with an empty `ApplicationDeclarations`) the same code compiles with the untyped types. The file
is generated: do not edit or commit it.

**Tests.** `createTestHandlerContext` (from `@autobyteus/application-backend-sdk/testing`, which a backend bundle
never includes) returns a handler context made of the parts a test gives, plus
`requestContext: { applicationId: 'test-application' }`. Using a part the test did not give throws
`context.<part> is not part of this test context: pass it to createTestHandlerContext({ <part>: … }).`

```ts
import { createTestHandlerContext } from '@autobyteus/application-backend-sdk/testing'
import backend from './index.js'

const context = createTestHandlerContext({ storage })
await expect(backend.queries.listLeads({ limit: 1 }, context)).resolves.toHaveLength(1)
```

## Application-owned agent tools

Declare each application-owned tool statically in the v5 `application.json`
`agentTools[]` array, then implement the exact same name in the v7 backend
definition's `agentToolHandlers` map. Missing, extra, or non-function handlers
make the application definition unready; declarations do not automatically
grant a tool to every run. The Agent or Team member definition must select the
tool name in its normal `toolNames` list.

Each handler receives the validated JSON-object arguments and the normal
`ApplicationHandlerContext` extended with immutable `context.caller` identity:
`applicationId`, `bindingId`, `agentRunId`, and an optional canonical
`memberAddress`. Those values come from the host-authorized application binding;
do not add routing identity to a tool's input schema or trust model-provided
identity fields.

Handlers return `ApplicationAgentToolResult`: MCP-safe `content`, optional
object `structuredContent`, and optional `isError`. The platform enforces the
declared portable schema and bounded JSON/result contract around the worker
call. A handler throw or worker transport failure becomes a sanitized tool
failure; the host does not automatically retry a possibly mutating call.

## Application agent target addresses

When backend business code already owns a precise binding and needs a reusable or projected address, prefer the matching typed builder:

```ts
import {
  createApplicationAgentTargetAddress,
  createApplicationAgentTeamMemberTargetAddress,
} from '@autobyteus/application-backend-sdk'

const agentAddress = createApplicationAgentTargetAddress(agentBinding)
const wholeTeamAddress = createApplicationAgentTargetAddress(teamBinding)
const reviewer = teamBinding.runtime.members.find(
  (member) => member.memberAddress === '/reviewer',
)
if (!reviewer) throw new Error('Reviewer is not part of this binding')

const reviewerAddress = createApplicationAgentTeamMemberTargetAddress(
  teamBinding,
  reviewer.memberAddress,
)
```

The builders return fresh canonical `ApplicationAgentTargetAddress` values and validate only local binding/target structure. The root builder accepts either an Agent or Team binding. The team-member builder accepts an exact canonical rooted `memberAddress` that is present in the Team binding. The builders do not expose or accept physical run IDs and do not decide application activity, binding liveness, runtime availability, or authorization. Application Orchestration performs those authoritative checks and is the sole logical-to-physical translator whenever an address is connected, observed, or sent to.

A Team binding follows the Team's definition. `members` lists the current members, and only they are targets.
`formerMembers` lists those the definition removed, each with the address it had: a member that is removed or replaced
while it works still finishes its turn, so a file it publishes or a computer it created can reach the application after
it left. To find whose run that is, use `applicationMemberOfRun`, which looks in both lists and returns `null` for a
single Agent's binding or an unknown run:

```ts
import { applicationMemberOfRun } from '@autobyteus/application-backend-sdk'

const member = applicationMemberOfRun(teamBinding, artifact.runId)
```

`formerMembers` is absent when there are none, and on an older AutoByteus. A former member's address may have a new
holder, so match on the run, not on the address.

The shared address DTO remains directly constructible. Code that owns only a `bindingId` and immediately performs a one-shot send should not fetch a binding solely to use a builder:

```ts
await context.agentExecution.sendInput({
  address: {
    bindingId,
    memberAddress: null,
  },
  input: { text: 'Continue the team task.' },
})
```

## Bundle expectations

- The worker loads a self-contained ESM backend module.
- The exported definition contract version must be `"7"`; unsupported definitions are rejected before handler invocation.
- `agentToolHandlers` must exactly match the v5 manifest's declared
  `agentTools[]` names. Agent tools are not an eighth backend exposure flag;
  they are invoked only through the application-scoped execution capability.
- `application.json` may declare `configurationFields[]`; every handler and hook reads them with `context.configuration.read()` and resolves a secret at the moment of use with `await context.configuration.resolveSecret("key")` (an `ApplicationSecret`: `reveal()` gives the value; it renders as `<redacted-secret>` otherwise). Secrets are stored only in the platform vault, and the worker redacts exact occurrences of a resolved value in everything it writes. Agents use secrets only through application-owned agent tools. See `docs/custom-application-development.md`. `ApplicationConfigurationError` (with `code`) is exported for catching `NOT_DECLARED`, `NOT_SET` and `VAULT_UNAVAILABLE`.
- Exposed handlers must not exceed the bundle manifest’s `supportedExposures` flags.
- Optional `webSocketRoutes` require the bundle manifest's `webSockets` exposure flag and remain separate from standard agent communication.
- `backend/bundle.json` declares the backend entry module plus optional migrations/assets directories.
- `application.json` may declare `executionResourceSlots[]` (`{ slotKey, defaultExecutionResourceRef }`, the default naming the application's own agent or team); app backends should resolve launch resources through `context.agentResources.getConfigured(slotKey)` instead of hardcoded runtime targets. The configured resource is always that own agent or team, with the run settings the user saved.
- App code and manifests use `executionResourceRef` / `source` together with the `agentResources` capability.
- Launch-profile helpers carry no skill setting. The selected agent or team member always uses the skills of its agent definition (`skillScope` / `skillNames`); configure skills there.
- `buildConfiguredTeamRunLaunch(...)` accepts optional transport-neutral `llmConfig`, clones it independently into the produced preset or member configs, and leaves host-saved runtime/model selection precedence unchanged.
- `artifactHandlers.persisted` is the live published-artifact callback. It is separate from the journal `eventHandlers`: `runStarted`, `runTerminated`, `runFailed`, `runOrphaned`, and, since autobyteus-752, `computerReady` and `computerRemoved` (`COMPUTER_READY` / `COMPUTER_REMOVED`; payload `{ computerId, kind }`, plus `reason` when removed).
- `context.computers.list()` gives the application's computers (the ones its agents created) and `context.computers.remove(computerId)` removes one. They throw `ApplicationComputersError` (exported, with `code`): `COMPUTER_NOT_FOUND` for an unknown or another application's computer, `COMPUTERS_NEED_STUDIO` on a standalone host. See "Computers" in `docs/custom-application-development.md`.
- Applications that need guaranteed artifact catch-up should use `agentExecution.list(...)`, `publishedArtifacts.list(...)`, and `publishedArtifacts.readRevision(...)`, then apply their own idempotency keyed by `revisionId`.
- On supporting nodes, `agentExecution.switchModel({ address, from, to, turnId })` changes one quiet conversation (name the member for a Team). Use `turnId: null` for a choice for the next input. Check this optional method exists and inspect the result: only `SWITCHED` commits a change.
- To continue a failure, use the optional `agentExecution.continueTurn({ address, turnId })`, not `sendInput`. Run it through your app's work queue; reopen and follow the conversation first to observe events. Stop if a requested switch did not succeed. Only `ACCEPTED` starts a turn. A refused continuation does not undo a successful switch.
- Application backends may observe a bound agent target through `agentExecution.subscribeEventStream(address, observer, options)` and send input through the same `ApplicationAgentTargetAddress` using `agentExecution.sendInput({ address, input })`.
- Backend observers receive the same live events as frontend connections. Between `TURN_STARTED` and the turn end, expect text deltas (`TEXT_DELTA`) and tool activity (`TOOL_STARTED`, `TOOL_FINISHED`), not tool results. Each turn ends with exactly one of `TURN_COMPLETED`, `TURN_INTERRUPTED` or `ERROR` (failed). Use published artifacts for durable structured output.
- App-authored migrations run only against `app.sqlite`; platform-owned `platform.sqlite` remains reserved.

## Teaching samples

- `../applications/brief-studio/README.md`
- `../applications/socratic-math-teacher/README.md`
- `../applications/computer-desk/README.md` (computers; AGPL-3.0-only, unlike the two samples above)
