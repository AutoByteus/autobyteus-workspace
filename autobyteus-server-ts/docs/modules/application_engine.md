# Application Engine

## Scope

Owns the platform-run worker lifecycle for one installed application: prepare storage, apply migrations, spawn the worker, load the backend definition, surface engine status, forward backend invocations, bridge worker context-capability requests back to the host, and stop the worker cleanly.

## TS Source

- `src/application-engine`
- `src/application-platform/runtime`
- `src/compositions/build-studio-server.ts`
- `src/compositions/build-standalone-application-server.ts`

## Main Service And Supporting Owners

- `src/application-engine/services/application-engine-controller.ts`
- `src/application-engine/services/application-engine-launcher.ts`
- `src/application-engine/services/application-engine-control-request.ts`
- `src/application-engine/services/application-engine-state-registry.ts`
- `src/application-engine/services/application-engine-context-capability-handler.ts`
- `src/application-engine/runtime/application-worker-supervisor.ts`
- `src/application-engine/runtime/application-engine-client.ts`
- `src/application-engine/runtime/protocol.ts`
- `src/application-engine/worker/application-backend-host.ts`
- `src/application-storage/services/application-storage-lifecycle-service.ts`
- `src/application-orchestration/services/application-orchestration-host-service.ts`

## Lifecycle States

`ApplicationEngineStatus.state` is one of:

- `stopped`
- `preparing_storage`
- `starting_worker`
- `ready`
- `failed`
- `stopping`

`ready` means storage is prepared, the worker is loaded, and the backend definition exposures have been validated against the bundle manifest.

## Startup Contract

For a given `applicationId`, `ApplicationEngineLauncher`:

1. validates the bundle exists,
2. prepares per-app storage through `ApplicationStorageLifecycleService.ensureStoragePrepared(...)`,
3. starts one worker subprocess rooted at the application bundle,
4. loads the backend entry module declared by the bundle manifest,
5. validates that the loaded definition matches the declared supported exposures,
6. writes `engine-status.json`, and
7. exposes the ready status plus exposure summary to callers.

Startup is de-duplicated per application so concurrent callers share one in-flight startup promise. Definition loading is a lifecycle-control request rather than application work: `ApplicationEngineControlRequest` owns its bounded response/close state, and a timeout is observable only after the worker has been terminated and its close has been awaited.

## Worker Contract

- The worker loads a self-contained ESM backend module.
- The backend definition contract version must be `"7"`; unsupported definitions are rejected before any handler or lifecycle hook runs.
- Exposed handlers must not exceed the bundle manifest’s `supportedExposures` flags.
- Custom `webSocketRoutes` run in the worker-owned `ApplicationBackendHost`; standard application-agent communication never traverses the engine or worker.
- Lifecycle hooks (`onStart`, `onStop`) run inside the worker with the same storage context shape used by query/command/route/event handlers.
- `context.configuration` (`read`, `resolveSecret`) is a context capability like the others: the worker sends only the key,
  the host answers for its own application ID (`ApplicationConfigurationService`), and a resolved value comes back on the host-to-worker
  channel (stdin; no message of either direction is logged, see [Worker Streams](#worker-streams)). Failures cross the bridge as typed errors (`code`: `NOT_DECLARED`, `NOT_SET`,
  `VAULT_UNAVAILABLE`) and become `ApplicationConfigurationError` in the worker.
- Worker notifications flow back to the host over the engine protocol and are re-published by the backend API gateway.
- Worker-side `context.agentExecution`, `context.agentResources`, and `context.publishedArtifacts` calls are bridged back to `ApplicationOrchestrationHostService` through one discriminated engine protocol; application backends do not launch agent/team runs directly inside the worker process.
- `context.computers` (`list`, `remove`) is a further capability on the same protocol, answered by `ApplicationComputerService`
  for its own application ID ([Computers for applications](computers.md#computers-for-applications)); its refusals cross the
  bridge as `ApplicationComputersError` with their `code`.
- Accepted application work is completion-coupled in both JSON-line RPC directions. Host-to-worker queries, commands, routes, GraphQL, WebSocket callbacks, lifecycle/event/artifact handlers, and worker-to-host context-capability calls remain pending until the remote handler returns its actual result or domain error, or until transport/worker close makes completion impossible. There is no independent live-work deadline that may report failure while the remote operation continues.
- Bounded deadlines remain lifecycle controls only. Startup definition loading and stop/close may time out, but those paths abort the worker and await closure before exposing the timeout.

## Worker Streams

`ApplicationWorkerSupervisor` spawns the worker with four pipes:

- **stdin**: the host's messages to the worker, one JSON frame a line.
- **stdout** and **stderr**: what the application, its libraries and its child processes print. The supervisor appends them
  to `logs/worker.stdout.log` and `logs/worker.stderr.log`.
- **descriptor 3** (`APPLICATION_ENGINE_WORKER_FRAME_FD`, `runtime/protocol.ts`): the worker's messages to the host, one JSON
  frame a line, read by `ApplicationEngineClient`.

No message of either direction is written anywhere: what an application answers, publishes, sends over a WebSocket or passes
to AutoByteus is in no log unless the application prints it. Printing cannot break a message either. A process the
application starts gets no descriptor 3, also when it inherits the worker's output.

## Worker Output Redaction

`WorkerOutputRedactor` (`src/application-engine/worker/application-worker-output-redactor.ts`) is created first by the worker
entry and is the choke point for everything the worker writes: its messages, stdout and stderr. It remembers every secret value
the worker resolves (`context.configuration.resolveSecret` records it before returning the `ApplicationSecret`) and redacts exact
occurrences, and their JSON-escaped form, with `<redacted-secret>`:

- **Protocol frames** are written through `redactor.writeFrame(frame, appDataMembers)`. The frame builder names the members that
  carry application data and only those are redacted, at the value level (every string value and object key, after `toJSON`;
  numbers, booleans and `null` are untouched), then the frame goes to `JsonLineFrameWriter` (its queue, limits and drain handling
  unchanged) on the message stream. Protocol members are never redacted, so a frame stays valid JSON and
  routable whatever the secret. App data members: `result`; `error.message`; notification `params.topic` and `params.payload`;
  context-capability request `params.input`; WebSocket action `params.frame` and `params.reason`. A new frame shape names its app-data
  member when it is added.
- **Everything else** (console, the application's own writes, stderr, crash output) goes through the patched `process.stdout.write` and
  `process.stderr.write`, which apply the text replacement. Both streams have an `error` listener that ignores the error: when the
  host is gone, what is printed is dropped and `onStop` still runs to its end.
- **Crash handlers**: Node's default uncaught-exception printing bypasses the patched `write`, so the worker installs an
  `uncaughtException` handler that prints through the redactor and exits with code 1.

Exact values only. A very short or numeric secret over-redacts matching text in application data and output; transformed copies are not
recognised.

## Invocation Boundary

Once ready, `ApplicationEngineController` is the only owner used to invoke:

- application queries,
- application commands,
- application routes,
- application GraphQL execution,
- custom application WebSocket session open/message/close handling,
- application event handlers, and
- optional backend agent-event observer callbacks, and
- worker-originated context-capability requests.

The gateway and orchestration owners both depend on this boundary instead of reaching into worker details directly.

Because the public backend surface is synchronous, `ApplicationEngineClient` and `ApplicationWorkerHostBridgeClient` retain each correlation entry until the corresponding result/error or connection close. Callers must not add a local work timeout unless the same path first cancels or terminates the remote owner and proves the operation can no longer commit.

## Operational Artifacts

Per application storage keeps:

- `runtime/engine-status.json`
- `logs/worker.stdout.log`
- `logs/worker.stderr.log`

Both logs hold printed output only ([Worker Streams](#worker-streams)).

A request that fails in the backend (a handler, an event or artifact handler, an agent tool, a route) is answered with
its message only, as before. The worker also writes `Application backend request <method> failed:` and the error's
stack to its stderr, through the redactor's text pass, so the stack lands in `worker.stderr.log` (autobyteus-810). The
worker enables Node's source maps at start, so a bundle built with inline maps (`autobyteus-app dev`,
`pack --source-maps`) shows the `.ts` files and lines. The supervisor also writes the worker's stderr to the echo its
host composition gives (`workerStderrEcho`): the standalone host passes its own `process.stderr`, which is the
developer's `dev` or `start` terminal; Studio passes `null`, so there the stack is in the worker log only.

Unexpected worker exit clears the in-memory runtime handle and moves engine status to `failed`.

## Startup Resume Hook

After the HTTP/WebSocket stack is listening, each server assembly root runs
application-orchestration startup recovery:

- `ApplicationOrchestrationRecoveryService.resumeBindings()` rebuilds durable lookups and reattaches observers,
- `ApplicationExecutionEventDispatchService.resumePendingEvents()` reschedules pending event journals,
- none of that eagerly starts every application worker, but pending event dispatch or live backend traffic may lazily start a worker when needed.

## Application Platform Runtime Shutdown

The Studio and standalone servers place each application engine inside one
`ApplicationPlatformRuntime`. Building that runtime prepares its services and
managers but starts no new run. Business launch requests create new runs;
post-listen recovery may restore recorded runs. Runtime shutdown is ordered so
no new work can enter while owned capabilities are being dismantled:

1. block new application Agent Tools run-session activation;
2. stop execution-event dispatch and close application communication, backend
   gateway/socket, and notification ingress;
3. stop artifact-delivery intake and drain every accepted command through
   launcher ensure plus controller invoke;
4. dispose remaining run observers and stop application workers;
5. quiesce the runtime's `ApplicationExecutionScope`, then use
   `ApplicationExecutionShutdownCoordinator` to stop runtime-owned team runs
   before remaining runtime-owned agent runs; exact run removal also revokes
   run sessions and detaches file/artifact/memory observers;
6. close the scope's `ScopedAgentToolMcpSessionAuthority`; and
7. stop remaining streaming surfaces.

The process-level `AgentToolsMcpHost` closes only after the application runtime
and the `ProcessRunSupervisor` have stopped. There is no deferred
publisher or handler state.
This ordering prevents a stopped application from retaining a publication
capability, accepting new runtime-scoped work, or abandoning accepted artifact
delivery after a worker exit.

## Related Docs

- [`applications.md`](./applications.md)
- [`application_orchestration.md`](./application_orchestration.md)
- [`application_backend_api_gateway.md`](./application_backend_api_gateway.md)
- [`application_storage.md`](./application_storage.md)
- `../../../autobyteus-application-sdk-contracts/README.md`
- `../../../autobyteus-application-backend-sdk/README.md`
