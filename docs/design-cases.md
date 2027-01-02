# AutoByteus Design Cases

Real design mistakes from this project's reviews: what the design said, the fix that was adopted, and how to notice the shape next time. Each case names its tickets and findings; the ticket folders (`tickets/done/<name>/`) hold the full story. A retired app-data migration that a case names, and its frozen shapes, are read at the v1.5.21 tag. The general lesson of each case is in the software engineering team's design case studies; this file keeps our provenance.

When the Solution Designer fixes a design mistake that the design principles describe, it adds a case here in the same shape: ticket and finding, what the design said, the fix, why it mattered, and how to notice it. When a new mistake repeats an existing case, add its ticket to that case instead of a new entry.

A case takes the next free number when its ticket merges, not when it is written: tickets written in parallel may have picked the same one. If two cases share a number, renumber the later-merged one to the next free number and name its old number under the heading ("Cited as Case N in …'s records"), so the ticket records that cite it can still be followed.

### Case 1: One Sequence, Two Owners (autobyteus-191, AR-005; autobyteus-464)

Principles 2 and 13.

- **The design said:** to message a run on another node, the root gets the endpoint from `RemoteRunLinks`, then calls `engine.sendToRemote(input, transmit)`. The engine checks the message, assigns its ID, calls `transmit`, which goes back into `RemoteRunLinks` and the channel, and then commits. The spine's owner read "root + `RemoteRunLinks`". Every dependency pointed the right way, and the second review passed it.

  ```text
  ❌ root → RemoteRunLinks.endpointFor → engine.sendToRemote(input, transmit)
                                            └─ transmit() → RemoteRunLinks → channel
                                         → engine commits the sender's log
  ```

- **The fix:** the root's message delivery owns the order and calls each mechanism itself.

  ```text
  ✅ root: endpoint.allowsSender → engine.prepareRemoteSend → RemoteRunLinks.deliver → engine.commitSentToRemote
  ```

- **Why it mattered:** with the callback, refusal, timeout and partial failure had no single owner, and the next retry or queueing rule would have landed on whichever side someone touched first.
- **Again in autobyteus-464 (FU-005 of autobyteus-447):** a root's lifecycle queue was the stated sole owner of a copy's runtime transitions (activate, wake, shutdown, Stop, the reopen step). The DONE-triggered release of the copy, and the commits of an existing-copy assignment and of a reactivation, ran beside it. Under load the copy was seen open by the assignment's step; then DONE's release began stopping it; then the assignment committed, and its wake met a copy still stopping, so it refused ("Task TeamRun … is already active or reserved"). Fix: the hosted closure release runs as a queue step and re-checks the copy is still closed; each reopening commit runs inside its reopen step. Lesson: when a queue owns a lifecycle, every step that changes that lifecycle goes through it, including fire-and-forget side effects of another subsystem.
- **Notice it by:** a function passed to one mechanism so it can reach another collaborator; an owner written "A + B". A chain of many coordinators with no main owner is a different mistake (Common Bad-Practice Pattern 2).

### Case 2: One Entry Form Traced, Another Left Open (autobyteus-191, AR-003; autobyteus-278, AR-401; autobyteus-280, AR-002; autobyteus-303, AR-003, CR-003; autobyteus-427; autobyteus-437; autobyteus-732, SR-007, SR-010)

Principle 1.

- **The design said:** remote delegation was designed for `delegate_task` with `node`. The tool's other entry form, giving a saved Task (`task_id`) to an existing copy by its run ID, was not traced; given a remote run, it would have tried to assign a saved Task across nodes.
- **The fix:** each entry form of `delegate_task` traced; the existing-copy form refuses a remote run (`REMOTE_SAVED_TASK_NOT_SUPPORTED`) before it resolves the Task.
- **Why it mattered:** a path traced for one form says nothing about another; the untraced form is the one that fails in use.
- **Again in autobyteus-278 (AR-401):** following a remote run's live output read "the run's root publisher" for both kinds of peer-started run. That holds for a Team root. A remote Agent's output, commands and readiness live on its host AgentRun: the standalone root's publisher carries only its children, and idle shutdown replaces the host while the root stays registered. The fix gave each root kind its own `observePairedAgents` / `executeOwnerCommand` behind one interface (Agent: the host via `onHostReady`; Team: the publisher and the directory listener).
- **Again in autobyteus-280 (AR-002):** the design narrowed a startup block to "custom providers unavailable" and traced only provider listing; run start and model resolution, runtime sync, Settings CRUD and token-usage display lookups also read the store, and the owner was written "the store and its callers". The fix: one gate in the store and a table giving each entry form's outcome while pending.
- **Again in agent-input-delivery-simplification (C-1, Project Task `project_task_17bfe0fe`):** the design gave the shared delivery engine one "not accepting messages" rejection per root and used it for every entry form. The Team returns `TEAM_RUN_NOT_ACCEPTING_MESSAGES` only for same-root `deliver`, through its service's pre-check. `acceptFromRemote` and `prepareRemoteSend` skip the service and return the generic `COLLABORATION_ROOT_NOT_ACCEPTING_MESSAGES`. The designer's self-validation found it before review. Fix: a `deliverNotAccepting` rejection used by `deliver` only, and an entry-form table in the design with each form's checks, publish and present rules.
- **Again in autobyteus-303 (AR-003):** the design reused `RuntimeAvailabilityService` for "installed" across four agent runtimes. It checks something different for each: `which`/`--version` via `spawnSync` for Codex and Claude, `agy --help` + `agy models` for Antigravity (so a signed-out Antigravity was left out and the "sign-in could not be checked" rule could never apply), a version + help probe for Grok. Fix: one rule for all, the Agent Runtimes page's `strategy.readVersion(...) !== null`.
- **Again in autobyteus-303 (CR-003, found by API/E2E):** AutoByteus models were taken from the factory's loaded list, traced for static providers only. Discovered providers (Ollama, LM Studio, custom endpoints) are loaded once per configuration by another path and not retried, so a local server serving 4 models was missing. Fix: the read reloads discovered providers through the catalog's own refresh, with a rule per provider kind.
- **Again in backend-port-conflict-20261024 (AR-001):** D1 described backend SIGTERM → app.close as the desktop shutdown path, but Windows used taskkill and had no graceful application request. D2 adds a child-associated IPC request into the same backend close owner, with startup cancellation, result/exit confirmation and bounded forced fallback; the application request and fallback are implemented and independently reviewed. macOS packaged transport and deterministic Windows sequencing are verified; actual Windows/WSL execution remains untested. Merely waiting longer for taskkill would not invoke WSL/native cleanup.
- **Again in autobyteus-416 (ARCH-REV-001, AR-001/AR-002):** the design kept requests from `file://` pages in the in-app browser away from nodes. The rule keyed on the requesting frame's URL, and only the top-level document was measured. An `about:blank` or `srcdoc` iframe of the page (URL `about:…`, origin still `file://`) kept the desktop app's look. The rule also matched GET navigations away from the page, so a node URL opened in that tab got 403. Fix: decide on the frame's origin. Leave GET/HEAD navigations alone. Cover requests without a frame (unload beacons) by "a non-GET request without Origin". Measure every form: top-level, `about:blank`, `srcdoc` and `blob:` iframes, popup, worker, beacon, form POST, plus a control page.
- **Again in autobyteus-427:** a file link in a conversation opens on the desktop and on the phone through one opener, created lazily after a tap. The desktop path received its context-bound capability (`revealTool`) from the component's setup; the phone path took its own (`useMobileNavigation()`, vue-router `inject`) inside the opener, where no injection context exists, so every phone tap threw. Every test doubled `useMobileNavigation`, and no browser case tapped a conversation file on the phone. Fix: the component captures the phone navigation in setup and passes it to the opener, as it does `revealTool`. Lesson: code that runs after setup takes each context-bound capability as a value from the mounted component, for every form of the action.
- **Again in autobyteus-437 (found by autobyteus-436 API-05, fixed by autobyteus-447):** the node gate made every request to a node need a credential, and the gate's test support was traced through the shared start helpers it touched: they attached the owner credential to the test's requests. Test files also reach their node through a `fetch` kept before the attachment existed (it installed itself on the first attach), a node composed directly, `fastify.inject`, a fixture child process and the MCP gateway (its own token, not the owner credential). 15 server E2E files failed for several betas. Fix: the server test setup installs the attachment before any test code; one path per form (`startStudioE2eRuntimeServer`, an explicit owner header on `inject`, `builtServerLaunchEnvironment()` for a spawned node, `connectMcpGatewayClient`); a guard test fails a directly composed node or a bare gateway client.
- **Again in autobyteus-732 (SR-004, found in implementation; fixed in SR-007):** to record that an app's agent was stopped while working, the design emitted a `STOPPING` phase at the entry of `AgentRunService.terminateAgentRun` / `TeamRunService.terminateTeamRun` and wrote "that covers the run view's stop". There are two instances of each service: the studio's, which the GraphQL stop uses, and the application scope's own, which holds the app's runs (`application-execution-scope-kernel-builder.ts`, removed in autobyteus-80, which runs every run on one machinery). The studio's never held an app run, so the phase never reached the app's observer; two architecture reviews accepted it. Fix: the studio's terminate asks `applicationRunOf(runId)`, like its `peerRunOf` check, and stops an app's run through the host's binding end (`endRunBinding`, which shares its sequence with `terminateRunBinding`), the one path every stop of an app run now takes. Lesson: "the service" can be several instances with different contents; trace the call to the instance that holds the subject. The same ticket did it again (SR-010, API/E2E AF-001): Agent activity's "what it was asked" read the run-history title, which only Studio input paths write. An app's input never wrote it, so the value was empty for every app run. Fix: the app execution scope records the first accepted input as the run's title. Trace who writes a value for each kind of run before reading it.
- **Notice it by:** one example standing for every entry form of a tool or API, or one kind ("a run") standing for several; a lazily created helper that calls an `inject`-based composable itself.

- **Again in autobyteus-628 (ARCH-REV-001 AR-001):** the design put a server time on "every agent presentation message, carried by three streams". Only the Org stream carries that message. `/ws/agent` has its own mapper and parser, and the Team stream its own member DTOs. The founder's run was a Team member, so its frames would still have had no time. Fix (SR-005): a table of the three boundaries, each with its writer, reader and an example frame, and one field definition on the shared payload schemas that all three build on. Lesson: when a value must reach every client, list each wire shape the client receives, not the one you read first.

- **Again in autobyteus-27 (ARCH-REV-004 AR27-004):** the Linux host check always said “Install again”. That action exists after a failed Install, not after losing KVM access on an installed engine. The same part hook serves Install and Update and is not told which one called it. Fix: keep the one host check but let status, start and setup supply truthful next steps; on retained setup do not guess a button. Walk the failure through the installed reader and card actions before naming the next click.

### Case 3: A Reader Of Derived Data Left Out (autobyteus-191, F-002; autobyteus-275, CR-002; autobyteus-269, F-001; autobyteus-278, F-005; autobyteus-280, AR-003; autobyteus-732, SR-011)

Principle 11.

- **The design said:** Team and Org stores compose delegator ↔ remote messages into their stored view. Its table of code reading the changed structure left out the package validators, which still required both message endpoints to be local agents.
- **What happened:** after a restart the validators dropped the stored package, and replies were refused. API/E2E found it; design and architecture review had not.
- **The fix:** a table row "Package-state validation: include as message endpoints"; both validators check endpoints against the store's endpoint set, the one owner of that set.
- **Why it mattered:** code that reads what is derived from a structure (views, endpoint sets, validators, streams) breaks as surely as code that reads it directly.
- **Again in autobyteus-275 (CR-002):** the design let a task agent hold several open Tasks and changed the server rule and texts. It left "the web app" out of scope, though the app's "Assigned to" help line said "When the Task is Done, this agent or team stops." That sentence derived from the old one-Task rule, and it turned false for the first of two Tasks closed. Found by API/E2E in the desktop app. Fix: a derived-consumers table in the design with a decision per consumer, and one always-true sentence ("This agent or team stops when its last open Task is Done or Cancelled.").
- **Again in autobyteus-269 (API F-001, CRR-001):** the server stored a peer-started run's title, and the design said "the window path is unchanged". The window replaced the stored title with the live conversation's first user message for every active run, which showed the task wrapper. Fix: a non-empty stored title wins, in the sidebar merge and the conversation header.
- **Again in autobyteus-278 (API F-004, CRR-003 F-005):** an owner's message to a remote run was to be "marked as from the peer's owner", and the design put the mark in input metadata that no stored conversation, projection, window or agent read. Fix: the mark is a content heading composed by the message's one owner, the metadata is removed, and a consumer table names every reader.
- **Again in autobyteus-280 (AR-003):** the design renamed a token-usage error code that the web matches to show its friendly message (`TokenUsageAnalyticsView.vue`, `TokenUsageRunDetailsView.vue`). The fix: keep the codes, and list both views as derived consumers.
- **Again in autobyteus-732 (SR-011, API/E2E AF-002):** short application folders replaced the folder scan with "the known apps are the folder records". But install writes a folder record before the app has any platform database, and package removal keeps it. Four recovery and reconciliation readers still meant "has persisted platform state", so a never-opened app whose package was removed stopped the node from starting. Fix: two lists under their own names (`listApplicationIdsWithPlatformState`), and the ambiguous `listKnownApplicationIds` removed.
- **Notice it by:** an inventory that lists only the direct readers of a changed structure, or only the server side of a changed rule: user-visible text that states the rule is a consumer too; a new field or mark with no named reader.

- **Again in autobyteus-628 (delivery DR-001 Finding 2):** to make stored times equal live ones, the design had the memory recorder store each trace at its event's own time. The reload orders traces by that time. A trace built from several events (reasoning that continues after a tool card, a tool call whose arguments arrive at its result) then took another event's time, and post-card reasoning sorted before its card. Fix (SR-007): traces keep their write time, and only the user trace takes its admission time. Lesson: when a design changes a stored value, list what is derived from it; here the reload's order was derived from `ts`.

- **Again in autobyteus-574 (ARCH-REV-001 AR-001):** the design added `ETag` and `Last-Modified` to every user-file reply so the phone's video cache could validate. It named no freshness rule. Browsers and the desktop's Electron window cache such a reply heuristically, so after an agent rewrote a file, a reopen could show the old copy without a request. Fix (SR-002): `Cache-Control: no-cache` (revalidate on every use), `Last-Modified` dropped, and the HTTP caches listed as readers. Lesson: a header that lets one client cache is read by every client's cache; list them.

- **Again in autobyteus-642 (ARCH-REV-001 AR-001):** the design kept Ogg/Opus audio on the in-page player "on iOS", decided in the web page, while the page could not tell iOS from Android: the app's `hello` said only "has a player". Fix (SR-002): each app, which owns the fact, lists the file types its player plays (`mediaPlayer: { video, audio }`), and the page reads the list. Lesson: a rule that depends on a fact must be decided where the fact is known, or the fact must be sent there.

- **Again in autobyteus-642 (CRR-001 CR-001):** to stop message-reference videos downloading whole, the design made the server's reference route serve ranges and validated it at the route. Its only client, the reference viewer, still read every file whole into a blob, so the user's problem stayed. Fix (SR-003): the viewer hands video and audio to the players, which already stream on each surface. Lesson: a requirement stated as a route's behavior is not the user's outcome; trace to the screen.

### Case 4: Behavior By Absence (autobyteus-191, AR-007; autobyteus-349, AR-002)

Principle 13.

- **The design said:** closing a Task fences off its run on another node because the release lookup finds no authority for it (`NO_AUTHORITY`), which then counts as "stopped".
- **The fix:** an explicit `fenced_remote` result where Task executions are released: no release is invoked, the message says what happened, and it is the hook for a later "stop on the peer".
- **Why it mattered:** a behavior reached through a failed lookup works by accident and breaks silently when the lookup changes.
- **Again in autobyteus-349 (AR-002):** the startup cleanup removed a never-started run when a walk of its folder "found no file besides the record". The removal is a recursive `fs.rm`, so a walk that failed, or did not look at a symlink, would have read as "empty" and deleted the very content the rule protects. Fix: the walk does not follow links, every entry other than directories and the record counts as content, and any walk error keeps the run and logs it.
- **Notice it by:** "finds no X, so …", "counts as"; a destructive step gated on not finding something.

### Case 5: Claims About The Code Taken On Trust (autobyteus-245, AR-202; autobyteus-247, AR-301; autobyteus-280, DI-001; autobyteus-278, AR-404; autobyteus-282, D-1; autobyteus-303, AR-001, SR-007; autobyteus-311, M-3; autobyteus-339, CRR-002 F-API-001; autobyteus-285, AR-001; autobyteus-277, CRR-003 F-01; autobyteus-426, SR-005, SR-008; autobyteus-910, CRR-002 CR-002)

Principle 1.

- **The designs said:**
  - autobyteus-245 counted "14 readers" of `rootLaunchConfiguration`; the port method had exactly one. The inflated count kept a second method beside the new one and a dead `rootKind`.
  - autobyteus-247 said the idle shutdown of a Team started by a peer "mirrors `StandaloneHostIdleShutdown`", but it used the user's Stop, which interrupts work in progress.
- **The fixes:** `launchBase()` replaces `rootLaunchConfiguration()` on the port, its one reader, and `rootKind` is removed; the peer-started Team shuts down only when every started member prepares a quiet termination, reusing the Team copy's quiet rule.
- **Why it mattered:** a count and a "mirrors" are claims; checked against the cited code, rule by rule, both fell apart.
- **Again in autobyteus-280 (DI-001):** the design moved a file-name pattern "to its current production owner" because a production-looking module used it. Its importers were never listed: the module (`context-file-record-locators.ts`) was imported only by migrations, and its header said "Migration-only module". The implementation engineer found it; the whole module moved to the migrations' frozen layer.
- **Again in autobyteus-278 (AR-404):** three window copies of a remote run's Retry were merged into one owner, and the design said "behavior is unchanged". Opened side by side, the copies were not one rule: the Team copy skipped the re-read after a successful refresh and picked the first unloaded member, while the other two picked the selected agent or `agents[0]`. Fix: one stated rule (the selected agent, else the first not-loaded one, via an `isLoaded` query) with each family's change against today written down as intended.
- **Again in autobyteus-282 (D-1):** the design restored 9 missing frozen files "whole, no trimming" on two unchecked premises: the trimmed versions were unrecoverable, and the frozen layer held whole copies. Both were false. Following the files' imports pulled in 68 library files, the secret vault among them. `tsc` still failed, because tracked siblings had been pruned in 280. 280's pruner was deterministic and still on disk. Fix (SR-002): restore whole, run the same pruner, prove each file a line subset of its source and every tracked file byte-identical, and commit the pruner.
- **Again in agent-input-delivery-simplification (ARCH-REV-003 AR3-NB-002; prerequisite ticket DI-001):**
  - The design said package creation on the first message happens in the "standalone/Org" coordinators; only the standalone coordinator does it. Fix: the claim was corrected against `standalone-root-persistence-coordinator.ts`.
  - Earlier, in `delegated-team-member-lazy-activation`, an event was declared to have "no consumer" from a string search. Its consumer was an un-named fall-through branch that turned it into the member's error card. Fix: check consumers by type and exhaustiveness, and give the branch a name with an exhaustive check.
- **Again in autobyteus-244 (MCP secrets):** the Solution Designer told the user that each run's MCP server gets its own workspace folder (`AUTOBYTEUS_AGENT_WORKSPACE`), because `McpServerInstanceManager` had `setWorkspacePathProvider` and `applyWorkspaceEnv`. Nothing called `setWorkspacePathProvider`, so the claim was false. Fix: the claim was corrected, and the dead workspace code was removed in this change. Lesson: before stating what the product does, find the caller, not only the function.
- **Again in autobyteus-303 (AR-001):** the design reused Claude's model-discovery control query "unchanged" for a zero-token usage read. The SDK writes a string prompt to the CLI as a user turn and drops `maxTurns: 0` (only truthy values are passed), so the "zero-token" query actually sent "Enumerate supported models only." on every catalog read. The probe had used an idle input stream; the design copied the production call instead. Fix: one control query with an input that never yields, used by model discovery and usage alike.
- **Again in autobyteus-303 (SR-007, code reviewer):** the design dropped the `models(modelIds)` limit scope because "no parser can fill it", while the Codex parser fills it from `normalModelSlug` (`codex-usage-limits.ts:49`), covered by a test. Without it, a Codex id would have been matched as a display-name family. Fix: keep the variant; check every producer of a type before removing a variant.
- **Again in backend-port-conflict-20261024 (D4 reviewer lookup question, SR-008):** the design called AgentRunManager.getActiveRun a read-only lookup without following its registry delegate. Inactive discovery actually retires the entry, releases MCP/resources and notifies lifecycle owners. A visibility poll could therefore trigger cleanup. D4.1 specifies a map-only peekPublishedRun boundary plus exact-instance/activity observations before and after the read, leaving existing lifecycle pruning callers unchanged. Notice getter names taken as proof of observational semantics; trace the complete inactive path. The map-only lookup and exact-instance fences are implemented and independently reviewed, with deterministic noninterference and actual query/panel validation.
- **Again in autobyteus-311 (credential proxy, M-3):** autobyteus-244's V1b probe "validated git through the proxy" against a local stand-in git service that accepted `Bearer`. Real GitHub rejects `Bearer` on git (401) and needs `Basic x-access-token:<token>`. Fix: the git route sends GitHub's Basic format, and the test's local `git http-backend` accepts only that format; a gated live check clones from real GitHub. Lesson: a probe's stand-in for an outside service proves our side only; measure the real service's contract once before designing on it.
- **Again in autobyteus-339 (CRR-002, F-API-001):**
  - What happened: to stop a client connection from holding the server's shutdown, the design cut every connection at close (`forceCloseConnections`). It called a cut request harmless because "run admission is already closed". Nobody traced a state-changing handler. `createAgentRun` persists the prepared run before activation checks admission, so cut creates left prepared-only runs, and completed runs whose client never got the ID (a retry duplicates them). The base build had completed those requests.
  - Fix (SR-004): close only what caused the stall (connections that never sent a request), let requests in progress finish within 2 s, then close the rest.
  - Lesson: when a mechanism change drops a guarantee the old path gave ("a request in progress gets its answer"), trace one state-changing caller through it before calling the loss acceptable.
- **Again in autobyteus-285 (AR-001):** the restart-resume design woke every busy run through `root.executeAgentCommand(post_message)`, because all three root kinds have that method. For a standalone root it serves only children: the host's commands go through its own stream, and `executeAgentCommand` rejects them (`AGENT_ROOT_HOST_COMMAND_REJECTED`). So every busy standalone chat would have failed to resume. Fix: dispatch by place; the host goes through `postUserMessage`, children and members through `executeAgentCommand`. Lesson: a method that exists on every kind is not proof that it serves every member of each kind; read its guard.
- **Again in autobyteus-572 (implementation DI-001):** the requirements and design said a relative video path in chat opens on the workspace route. No relative path in chat is a file link at all (`resolveEventMonitorMarkdownFileDestination` returns `not-file` for it; `openMobileFilePath` takes absolute paths), so the claim described a path that does not exist. Fix: REQ-002 means absolute paths; tappable relative paths became their own follow-up. Lesson: a requirement about a path form names the code that turns that form into a link before it promises an outcome for it.
- **Again in autobyteus-540 (ARCH-REV-001 AR-001):** the design decided a message lost in flight from the conversation after the reconnect's snapshot and said that snapshot "includes queued input". It does not: the snapshot is the stored part plus turn frames (`agent-stream-snapshot.ts:13-37`), a user message is stored only once a turn takes it, and nothing sends the input state on a new connection. Native, AGY and ACP runs queue a message sent while a turn runs, so such a message would have been reported "not sent" although the node would run it. Fix: the active run's snapshot carries its input state; where the node cannot tell (a stopped or peer run) the page says it cannot tell. Lesson: before deciding from "what the reconnect brings", list its parts from the code that builds it.
- **Again in autobyteus-533 (ARCH-REV-001 AR-001):** the design ended the composer's "Stopping…" state when a Stop's connection was lost and the spine re-walk said "a rebind drains pending commands". The code drains them at the drop (`AgentStreamingService.handleDisconnect` → `rejectInFlight`), and the same service rebinds at least 1 s later, so for that second the page showed the stale Running and a double tap gave a false "Stop was not sent". Fix: each streaming service holds a waiting Stop across a retryable loss and settles it after the rebind's status, or at once on a final close. Lesson: a re-walk row about *when* something happens (drain, rebind, settle) cites the line that does it.
- **Again in autobyteus-492 (ARCH-REV-004, AR-008):** while implementation was in progress in the same worktree, the Solution Designer's validation walkthrough cited `CollaborationRootResolver.resolveActive` at `collaboration-root-resolver.ts:32,82` as existing code. It was in the implementation engineer's uncommitted diff; at HEAD and the base the resolver had only `resolveOrRestore`. Fix: the design names it as a target and lists the file. Lesson: in a worktree others are editing, read the code a design relies on at the committed state (`git show HEAD:<path>`), not the working copy.
- **Again in autobyteus-609 (ARCH-REV-001 AR-001):** to correct a phone task list after a run stops, the design re-read the node's task view and marked the assumption "the view lists ended tasks after a stop" validated, because the runtimes' `list()` keeps ended tasks. The read it actually used, the GraphQL `agentBackgroundTaskView`, answers `inactive` for any run that is not active (`agent-background-task-view.ts:94-101`). Fix (SR-002): the web ends running rows as `run_ended` when it sees the run stop, a fact every streaming runtime guarantees. Lesson: validate an assumption at the exact call the design makes, not at the layer below it.
- **Again in autobyteus-642 (ARCH-REV-003 AR-002):** SR-003 handed message-reference media to the native-playback owner, which read the file's type and title from the URL. A reference URL ends in `…/content` and names no file, so a phone app would still have downloaded it whole. Fix (SR-004): the caller that knows the file name passes it. Lesson: before reusing a mechanism for a new input, check the new input has what the mechanism reads.
- **Again in autobyteus-642 (API/E2E, SR-006):** the design gave the language table a second reader, "chat file previews" (`FileDisplay.vue`), and designed a vocabulary for it. The component was mounted nowhere, so that reader was dead and its acceptance criterion could not be observed. Fix: remove it; the chat leg is message code blocks, the real Prism path. Lesson: before designing for a reader, check that the product reaches it.
- **Again in autobyteus-752 (ARCH-REV-001 AR-001):** the design said removing a computer while it starts "follows 739's existing behavior". In 739 only the creating agent removed its computer, while its own `create` was still running, so removal during start never happened. The design added three removers that can reach a `starting` computer (Stop, package removal, the backend's remove): the record could be written back as `ready` after its removal, or a `removed` event sent for a computer never announced. Fix (SR-003): `ComputerManager` owns one lifecycle rule (ready only by compare-and-set from `starting`, one removal claim, `removed` announced iff claimed from `ready`). Lesson: when a design gives an existing mechanism new callers, list each state the target can be in when each new caller arrives; "as today" is not a rule for a state today's callers never reached.
- **Again in autobyteus-910 (CRR-002, CR-002):** agents got a stop for the user's computers, designed as "the existing Stop, which keeps logins". A login made seconds before was lost: Chromium writes logins about every 30 s and the stop kills it. The existing live test waited 35 s between login and stop, and its comment said why. Fix: the stop closes the browser first. Lesson: when a new caller uses an existing step at another moment (an agent stops right after it signs in, a person does not), measure the promise at that moment; a wait in a test is a limit of the product, written down.
- **Notice it by:** "mirrors", "as today", "the compiler enforces", a count with no source; a probe's stand-in for an outside service taken as the service; a module called "production" without listing its importers; "unchanged" for a merge of copies that were never compared line by line. "unrecoverable" or "the layout matches" without opening the existing files or asking how they were made. A product behavior stated from a function, without a caller.
- **Again in autobyteus-277 (CRR-003 F-01):** the design said an Org run opens its first member "as the desktop's target resolver does"; the desktop opens no member. Lesson: a claim about what another surface does is a claim about code — cite the line.
- **Again in autobyteus-426 (SR-005, SR-008; IMP-02, CRR-003):** twice the phone design traced a value but not the code that decides with it. The refusal code was traced into the read's `cause` — first through the shape its own spec built, then through Apollo — but not through the `ok` decision that skips the cause while runs are listed, nor the poll that replaces the store's error; and the Android restore assumed the `/mobile` URL names the open page, which holds for views but not for run screens. Lesson: trace a value to the decision that consumes it, through the real library and every store and poll that can replace it; and a check should read the outcome of its own request.

### Case 6: One Rule Applied By Several Callers (autobyteus-280, AR-004; autobyteus-260)

Principle 13.

- **The design said:** after migrations run, each startup host and the manual-retry resolver read the runner's capability answer and set each capability themselves, three copies of one sequence. The initial "pending" state before the runner answers was left to defaults.
- **The fix:** one owner, `applyCapabilityReadiness(readiness)` with `markCapabilitiesPending()`, called by all three paths, the pending state set explicitly right after the schema check.
- **Why it mattered:** three copies drift. The next capability added would land in one host and not the other, and the state before the answer depended on which default each consumer had.
- **Notice it by:** "the same shape in each host" or "each caller configures …", and a state that exists only because nothing set it yet.
- **Again in autobyteus-260 (design, 2026-10-25):** agent tool results were turned into text by each tool family on each route (about ten owners): pretty JSON in some, compact in others; empty fields kept in some, dropped by hand in others, and required as `null` by `send_message_to`. The fix: one rule (`autobyteus-ts/src/tools/tool-result-json.ts`) that every platform adapter calls on both routes, the family serializers removed, and an architecture test that fails on a tool result serialized another way. Notice it by: a helper per family that wraps the same library call with different options.


### Case 7: One Word, Two Meanings (autobyteus-191, autobyteus-261; autobyteus-290)

Principle 15.

- **The designs said:** each ticket named its things locally, and each name looked natural on its own:
  - autobyteus-191 (`e15408025f`) stored the peer's `serverInstanceId` as `nodeId`, while `nodeId` already meant the desktop's node-profile ID (`autobyteus-web/types/node.ts`, `types/remoteAccess.ts:50-56`); and `collaboration_model.md` § 2.2 said "a delegated run is a peer, not a part" while "peer" meant a registered node;
  - autobyteus-261 (`3024a61dce`) added `AvailableNode` with `status: "unavailable"` and a tool `list_available_nodes` that lists unavailable nodes too.
- **What happened:** `nodeId` came to mean two IDs in one window, a node's ID got two names (`nodeId`, `serverInstanceId`), and "peer" got three more meanings (a client address, a sibling task agent, a run's standing). No review caught it, because no rule asked for one meaning per word.
- **The fix:** autobyteus-290 (merged `522bc2e825`), under Principle 15 (autobyteus-agents-57):
  - `GLOSSARY.md` at the root, named from `DESIGN.md`: node, node ID, remote, peer, embedded local, entry, client address, sibling, Memory Sync source ID;
  - `nodeId` means only the node's ID (`srv_…`), in code and on the wire (`/rest/remote-access/status`, the iOS app); `serverInstanceId` is gone;
  - a client's own record of a node is an **entry** with an `entryId`: `NodeEntry` on the desktop, `SavedNodeEntry` on iOS and Android, the mobile session;
  - registered peers say peer: `list_peer_nodes`, `PeerNodeDiscovery`, `PeerNodeStatus`, `PeerNodeRef`, `PeerStartedRunViews`;
  - "peer" for other things became "client address" and "sibling"; "a delegated run is a peer" became "a run of its own";
  - Memory Sync's typed identity became `memorySyncSourceId`;
  - stored names were migrated by sealed migrations SM-1 … SM-10 on the server, desktop, browser and phone apps, with backups (`DESIGN.md` rule 10). A failed identity migration holds remote features back (`NODE_IDENTITY_NOT_MIGRATED`) and never mints a new node ID.
- **Again in autobyteus-290 itself (CRR-001 F-001):** the design renamed Memory Sync's "source node id" to `sourceId`, judging the name only against Memory Sync's files. `sourceId` already named three other IDs (a skill source, an update notification's source, a package source; 145 uses). The code review caught it; the fix took the feature's full prefix, which the user chose, matching the feature's other types (`MemorySyncConfig`, `MemorySyncManifest`).
- **Again in autobyteus-260 (design, 2026-10-25):** "summary" named a Task's one-liner derived from its description (`search_project_tasks` `summary`, the app's `taskSummary` helpers) and a reduced view (`listProjectSummaries`, `TaskWorkerTaskSummary`). With a stored title, the one-liner is **title** everywhere and "summary" keeps only the reduced-view meaning, both in `GLOSSARY.md`.
- **Why it mattered:** a word with two meanings makes readers and agents mix up IDs, which is a correctness risk, not only a readability one.
- **Notice it by:** an identifier whose meaning depends on the file it is in; "X, also called Y"; a qualifier that repeats or contradicts the noun; a new name checked only against its own feature's files, especially a common word ("source", "status", "config") without the feature's prefix.


### Case 8: A Whole-Run Prerequisite Widens A Narrow Failure (autobyteus-260, CR-001)

Principle 5; Data Migration Guideline § 1 ("Gate narrowly").

- **The design said:** the new `project-task-titles` migration runs after `project-task-keys-v1` (`prerequisiteMigrationIds`), and reads sources with the keyed frozen reader. The current reader requires both `taskKey` and `title`.
- **What happened:** keys-v1 fails per Project by design (an unkeyable Project is preserved and hidden; the others are listed; a restart retries). The runner runs a migration only when its prerequisites succeeded, so one unkeyable Project left titles `NOT_RUN`, and then no Project listed any Task, on every start, until the data was fixed by hand. The API/E2E startup test caught it; design, architecture review and the first code review had not.
- **The fix:** titles depends only on what it needs: the per-folder files (`projects-per-folder-v1`, whose failure already holds all Projects), and accepts Task files with or without a key, because a title comes only from the description. keys-v1 keeps the title when it keys a Task later.
- **Why it mattered:** a whole-run prerequisite turns a predecessor's narrow, contained failure into a global one.
- **Notice it by:** a prerequisite on a migration that can fail for one item while others succeed; a source validator that requires a field the migration does not use.

### Case 9: Process Exit Is Not Resource-Lifetime Completion (backend-port-conflict-20261024, E-003/E-008/E-009, P-003/P-005)

Principles 1, 2 and 13.

- **The existing design did:** native background command managers lived on agent contexts, but background commands outlived those agents. Shutdown omitted those managers. The stop mechanism escalated only while the original process lived, and desktop quit started asynchronous cleanup without awaiting it.
- **The designed correction:** one application-owned native command scope, retained independently of agent contexts; verified process-group drain even after the leader exits; an awaited application quit boundary. The scope and awaited quit boundary are implemented and independently reviewed; current standalone and Studio/macOS journeys verify ended-run and retained-run cleanup, including resistant adopted children and unrelated sentinels.
- **Why it mattered:** isolated probes left an HTTP listener alive after both successful native shutdown and a stopAll result reporting success. Signal delivery and parent exit are not proof that owned resources have gone.
- **Notice it by:** a resource that outlives its registry owner, an asynchronous teardown invoked without an exit barrier, or a completion predicate that checks a parent rather than the resource set. Port-owner inspection is diagnostic evidence, never authority to kill unrelated processes.


### Case 10: Lifetime Continuity Assumed Between Snapshots (backend-port-conflict-20261024, IMP-DI-001; autobyteus-285, CRR-002 F-API-001; autobyteus-412, ARCH-REV-001 AR-002)

Principles 1, 2 and 13.

- **The design said:** capture the command shell identity at launch, retain live anchors as it exits, then adopt remaining group members; never signal an unanchored numeric group.
- **What happened:** implementation's real resolver/executor probe captured shell-before-child, then child-after-shell-exit in10/10 cases. The ordinary supported `sleep &` command had no overlapping observed live identity. The safety rule and cleanup requirement could not both be met by the unspecified handoff.
- **The designed correction:** D3 creates a gated internal group/session leader before user code and retains it beyond command-result/agent lifetime until the group is verified empty. It separates command RESULT from anchor exit; WSL explicitly creates a new session. The retained anchor is implemented and independently reviewed; real native scope and composed host tests verify quick shell exit and TERM-resistant cleanup on macOS. WSL session mechanics have deterministic coverage, not live-platform certification.
- **Why it mattered:** faster polling is not an ownership mechanism, and fail-closed is not a successful implementation of a normal supported path.
- **Again in autobyteus-285 (CRR-002, F-API-001):** restart resume checked a run's eligibility ("not live, not archived") and then restored and posted to it, which took 0.3–0.5 s. An archive or a user's message in that window still got a paid notice turn, and "live" was the wrong test, because a user's message is admitted before its run is visible as live. Fix: restore first; re-check after it (final, because archiving refuses an active run); post with a first-input-only rule decided inside the run's own dispatch queue.
- **Again in autobyteus-412 (ARCH-REV-001 AR-002):**
  - What happened: a card-triggered recheck of a node's automatic-update failure read the record entry, checked that no pass was checking the node, waited up to 10 s for the node, and then removed the entry unconditionally. It did not hold the per-node `checking` guard that passes hold. A pass in that window could write a new `PENDING` entry, which the recheck then deleted; the follow stopped and the outcome was lost.
  - Fix (SR-002): the recheck holds the same `checking` guard for the whole sequence. After the await it reads the entry again and removes it only if it is still the `AUTO_FAILED` entry for the version it asked about.
- **Again in autobyteus-752 (ARCH-REV-003 AR-006):** run deletion and Stop end the run, then list its computers and remove them. A `create_computer` call already running prepares (platform check, packages, ports) and writes its record only afterwards; ending a run does not stop a tool call in flight. Such a computer appeared after the listing, owned by nobody. Fix (SR-005): the manager checks that the calling run is still active in the same serialized step that writes the record, and the listing reads through that serialized tail, so a `create` is either recorded before the listing or refused (`COMPUTER_RUN_ENDED`). Lesson: "the run is terminated" says nothing about calls it already started; find their abort, or its absence, before writing "cannot".
- **Notice it by:** a promised live identity handoff with no overlap guarantee, or resource completion tied to the exit of a short-lived launcher rather than an explicitly retained owner; a check made before an `await` and acted on after it; a second writer to state that the first writer guards per item, without the same guard.


### Case 11: A New Kind Of Run Classified By A Rule It Never Met (autobyteus-32, ARCH-REV-001 AR-001, AR-002)

Principles 2 and 13 (trace the real path; one owner decides).

- **The design said:** the Model Router agent's run has "exactly its listed tools", is confined to its workspace on Codex and Claude, and the server creates it through `AgentRunService`. On Claude, the write check sits in our `canUseTool` coordinator.
- **What happened:** two shared rules decided for the new run without the design naming them. Any standalone run that is not application-owned is collaboration-eligible (`standalone-agent-run-eligibility.ts`), so it would get a member context and with it `delegate_task` and `send_message_to` automatically: an auto-approved, web-reading router could delegate to an unconfined agent, or wait on its own turn. On Claude, allow rules from the user, project and local settings are evaluated before `canUseTool`, so a user's "allow Write" rule would bypass the check. The project and local settings sit in the router's own workspace, which it can write. The architecture review caught both; the design had traced only the new code.
- **The fix (SR-015):** a run-metadata marker `systemRunOwner`, set only by the owning service (`ModelRouterAgent`), kept on restore and read by the eligibility rule. A confined Claude run loads only the user's settings, removes the shell tools, and checks writes in a `PreToolUse` hook, which runs before every other permission step.
- **Why it mattered:** a safety property of a new kind of run is decided by shared rules that run before, or instead of, the new code.
- **Later in autobyteus-32 (CRR-003, SR-018):** the live checks then found the confinement leaking through the runtimes' own configuration (a Codex config file's `writable_roots`, the user's claude.ai connectors in Claude). The design had claimed "thread parameters override config files" without checking which settings they cover (Case 5). The user removed the confinement, so the router runs like any auto-approved agent; the AR-001 marker stays.
- **Notice it by:** a new kind of run, member or session created through a shared service; a claim like "has exactly these tools" or "is confined" without naming every rule that adds tools or approves calls; a check placed at the last step of a pipeline whose earlier steps can approve.

### Case 12: A Requirement Kept Against Its Own Evidence (autobyteus-185, R-002, F-001, UD-020)

Principle 1.

- **The requirement said:** each memory search result shows "each match with its strength" (R-002 of `work-journal-search`). The Task asked for "how strong and by what kind of match (text or meaning)".
- **The evidence already said otherwise:**
  - The ticket's evaluation report (§ 5.3) measured meaning scores: unrelated questions scored 0.74–0.83 and real answers 0.80–0.92, so no absolute cut separates them.
  - `autobyteus-71` had recorded the same lesson (FO-001).
- **What happened:**
  - The requirement was kept and reinterpreted as "a strength in words, not a number". The Product design turned it into Strong / Fair / Weak, and the user approved the page.
  - API/E2E then found unrelated cues rated as matches (F-001).
  - Three calibration rounds followed (SR-005, SR-005b, SR-005c): a lift over a rank baseline, a merge rule, and per-model threshold tables. They passed the known questions only with margins of ±0.0078 (Granite) and ±0.0022 (LEAF-IR), each round with an implementation escalation.
  - The implementation was paused. The user asked whether a strong or weak match can be known from embeddings at all, and removed the labels (UD-020).
- **The fix:** results state facts the index can check:
  - a text match lists the query words found in it ("Words: …");
  - a meaning match carries no grade;
  - the search names the query words that occur in no journal ("Not found in your memory: X.", or "None of these words appear in your memory: X, Y."), checked by an exact match per word, and not shown while the text index is incomplete.
  - Ranking was unchanged, so both quality gates still held.
- **Why it mattered:** the challenge on day one would have offered the final solution. Keeping the wording cost a failed E2E round, three calibration rounds, three reviews and a paused implementation, all on machinery a new question or a growing memory could break.
- **Notice it by:**
  - a grade, label, "confidence" or filter computed from model scores without measured scores of real matches and of verified non-matches;
  - evidence explained away by changing the presentation ("words, not a number");
  - a second failed tuning of the same behavior.
- **Skill change:** `autobyteus-agents-67` (PR #128): feasibility evidence per requirement, the challenge rule, and the stop rule.

### Case 13: A Second Control And Name Map For Something The App Already Has (autobyteus-32, autobyteus-313 SR-001)

Principle: one owner per concern (Duplicated Policy).

- **The design said:** the Model Routing page lets the user choose the Model Router's runtime and model (autobyteus-32). The page was built with two native selects fed by the runtime report and its own runtime-name map ("Claude", "Codex"), and the server stored runtime and model only.
- **What happened:** the router is an ordinary agent, but its launch was chosen with a control no other agent uses, without the thinking level or other model settings, and named with a third set of runtime names beside the app's full names ("Claude Agent SDK") and the model menu's labels ("claude-sonnet-5-5 Claude SDK"). The user found it on the beta (FU-012).
- **The fix (autobyteus-313):** Configuration uses the app's launch controls (`ChatModelMenu`, `ChatThinkingControl`, `ChatModelOptionControl`) through a small adapter; the router's stored launch adds the model settings (one added setting, checked like any agent launch) and its run starts with them; the page's name map is removed and every tab uses the app's two name functions.
- **Why it mattered:** a parallel control drops what the shared one has (thinking, options, search, the same labels), and a parallel name map makes one runtime look like two things.
- **Notice it by:** a new select, list or label map for runtimes or models on a new surface; a stored launch that is a subset of the launch configuration every agent has.

### Case 14: A New Key In A File Older Builds Read Strictly (autobyteus-347, CRR-001 CR-001)

Principle 5 and the Data Migration Guideline (§3 "Compatible changes", § Rolling back).

- **The design said:** record "this run was started under a Project" as an optional `projectId` on run metadata, the Agent and Team history index rows and the Team tree, with "no migration: absence truthfully means none". It checked the current readers only. The requirements also promised that older builds keep reading data written by this build.
- **What happened:** the released index readers (`agent-run-history-index-store.ts` and `team-run-history-index-store.ts`, `parseIndexFile`) reject any row key outside an allow-list. They treat the whole file as invalid and return an empty index, and the catalog writes that index back on the next run creation. A rollback (`RELEASE.md` § Rollback: a revert release or an earlier Docker tag) would show empty Agent and Team history and then drop every earlier row from the index. The code reviewer found it; the implementation engineer had flagged it as a known risk.
- **The fix (SR-009):** the record moved to a new Projects-owned file, `projects/<projectId>/project_runs.json`, beside the Tasks' `agent_run_resources.json` (Projects already owns every Project ↔ run link). Older builds never open it, and no file they read strictly gains a key.
- **Why it mattered:** "a tolerant reader absorbs an optional field" is a claim about every reader of the file, including the released ones a rollback runs. An optional key is compatible only where every reader that meets it ignores it.
- **Notice it by:** a "no migration, optional field" decision that cites only the current reader; a file whose released reader validates against an allow-list of keys; a requirement or release note that promises rollback.

### Case 15: A Gate Widened Without Its Prepare Step (autobyteus-318, release `v1.5.11-beta.11`)

Rule 12 of `DESIGN.md` (a release build starts from `pnpm install` alone).

- **The design said:** type-check three web tests that import server code in their own project (`tsconfig.cross-package-tests.json`), as part of the web type gate.
- **What happened:** the project compiles the server's `src`, which reads `autobyteus-ts` (through `exports` into an untracked `dist/`) and the Prisma client. The gate's `prepare:shared-types` built only `application-sdk-contracts`. Every developer machine had the rest built, so the ticket and the three after it passed; the first build-only release run failed all five desktop builds (about 390 `TS2307`). The same class had stopped `v1.5.9-beta.14`; that fix was recorded as a one-off.
- **The fix (`clean-runner-build-order`):** the web gate's prepare step calls the server's one prepare step for its source (workspace packages and the Prisma client) instead of keeping its own list; rule 12 asks the question at design time.
- **Why it mattered:** a release failed at its build for a reason no local check can show, and the fix and rerun cost a release cycle.
- **Notice it by:** a new or widened type check, codegen or test gate that imports another workspace package or generated output; a prepare script that lists packages by hand; "it passes locally" as the only proof.

### Case 16: A Protocol Filter That Framed One Form Of A Message (autobyteus-394 / autobyteus-405, SR-001)

Principle 1 (several kinds or forms).

- **The design said:** the node desktop stream's input filter frames each RFB message the viewer sends by its type, with a fixed length per type (PointerEvent = 6 bytes), checked against the RFC and the message names noVNC sends.
- **What happened:** before review, reading noVNC 1.7.0's encoders showed a second form of the same type: once the VNC server confirms the ExtendedMouseButtons pseudo-encoding (−316), which noVNC always advertises, every pointer event is 7 bytes. The confirmation travels server→client, which the filter does not read, so the filter would have mis-framed the stream as soon as a VNC server with that extension answered.
- **The fix (S1 design D-5):** the filter forwards the viewer's SetEncodings without −316, so the server never switches the extension on and pointer events keep one length. Every encoder in the client library is listed in the design with its length, and a test per encoder is required.
- **Why it mattered:** the filter is the View only boundary. A framing error there either drops the viewer or, worse, lets bytes through under the wrong message type.
- **Notice it by:** a filter, parser or proxy that frames messages by type only; a protocol with negotiated extensions; a length table built from the specification instead of from the encoders of the real client.
- **Second instance (autobyteus-405, IMP-DI-001):** the same table said "View only → drop" for every ClientCutText. noVNC answers the server's extended-clipboard Caps with its own Caps in every mode; dropping that reply made the VNC server push the clipboard unasked, in a form noVNC does not consume in View only, so the viewer lost its place in the stream and the clipboard crossed the wire. Fix: in View only, forward only a well-formed Caps message. Lesson: dropping a negotiation message changes what the other side sends next; a filter decides each message by the conversation it belongs to, not by its type alone.

### Case 17: A Refresh Designed Without Measuring Its Payload (autobyteus-277, ARCH-REV-003 AR-009)

`DESIGN.md` best practice 4 (match payload and UI work to the change).

- **The design said:** re-read the collaboration views on the run-list poll, so delegated rows of runs that are not open stay current.
- **What happened:** one collaboration view is up to 1.2 MB (277 E-38); on a poll every few seconds, that read is repeated for every run the list shows.
- **The fix:** the re-read was left out; a run that is not open keeps its first read (a smaller read for those states is autobyteus-426 item 9).
- **Lesson:** before a design repeats a read, measure what one read carries and how often it runs; a poll multiplies it.
- **Notice it by:** a refresh or re-read added to a poll or a list without the size of one read and its frequency written next to it.

### Case 18: Absence Concluded From A Search For One Mechanism Name (autobyteus-432, ARCH-REV-001 AR-432-001)

Principle 1 (statements about existing code; several forms).

- **The design said:** "the Android app has no bridge from the page to the app", after searching only for `addJavascriptInterface`, and added a new `@JavascriptInterface` named `AutoByteusShell`.
- **What happened:** the app already had `window.AutoByteusShell`, built with the other mechanism, `WebViewCompat.addWebMessageListener`, limited to the node's main frame and origin (autobyteus-417), with one web owner (`shellBridge.ts`). The new object would have replaced or shadowed it: either the new call never ran, or pairing broke — and the call would have been open to every frame.
- **The fix (SR-002):** a new message on the existing bridge, under its main-frame/origin rule.
- **Why it mattered:** a "nothing exists" claim decides the whole design; here it would have broken an existing security boundary.
- **Notice it by:** "no X exists" backed by one search term; a platform with several ways to do the same thing (here two WebView bridge APIs); a new global name chosen without searching for that name itself.

### Case 19: A Screen Designed By Its Text, Not By What It Covers (autobyteus-433, CRR-001 F-001)

Principle 1 (the complete path to its outcome, through the real dependency).

- **The design said:** when the open node's page fails to load, the app shows an overlay "Can’t reach <node>" in plain words, with no URL. It decided the overlay's text only.
- **What happened:** after a main-frame failure, Android's WebView commits its own error page, which prints the page's URL and the network error. The overlay was 92 % opaque, so the URL showed through; a screen reader could still reach it; and the first `onPageFinished` (which also fires for the error page) replaced the overlay with that page. The requirement was a screenshot without the address, and the screenshot showed it.
- **The fix:** the WebView stays in the layout but is `INVISIBLE` while any overlay is up, and the overlay is opaque. The web host decides each main-frame load's outcome itself, and the page shows only after a load that succeeded, which also closes the overlay.
- **Why it mattered:** this was the leak the ticket existed to remove, on the screen most likely to be screenshotted when something goes wrong.
- **Second step (IR-002):** the first fix reset the failure mark at `onPageStarted`. A premise check on the emulator showed that WebView reports an HTTP error *before* `onPageStarted` and a network error after it. The decision moved to `onPageFinished`, the one callback that always ends a load. Lesson: decide a callback-driven outcome on the event that always comes last, measured for every error kind, not on the order one kind shows.
- **Third step (CRR-002 F-002):** the moved reset still failed open: a failed load over a page that had loaded gets two `onPageFinished` calls, and the second counted as success, showing the error page full-screen. The design stopped inferring from the WebView's load callbacks and had the node's page report itself mounted over the app bridge, which WebView's error page cannot do. Lesson: to know what a component shows, ask the content for a positive signal; do not infer success from the absence of an error in a third-party lifecycle whose call order and count vary. After a second failed correction, change the mechanism instead of tuning the rule again.
- **Notice it by:** a requirement stated as "what the screen shows" and a design that decides one view's content; an overlay over a WebView, a map or another component that renders its own error states; a "first finished" or "page loaded" callback used to decide visibility without checking whether that load failed.

### Case 20: An ID Taken As Final That The Lifecycle Re-Keys (autobyteus-435, CRR-001 CR-001)

Principle 1.

- **The design said:** a run created with the phone's New run is written into the route as `row=agent:<runId>`, with `runId` the value `onLaunched` receives. The architecture review checked that the call site had the ID and passed it.
- **What the code does:** that value is the draft's `temp-<ts>-<n>` ID (`useMobileRunLaunchCoordinator.ts:50-53` → `agentContextsStore.createRunFromTemplate`). The node run exists only after the first message, which re-keys the same context (`promoteTemporaryId`). The route kept the draft key, and a reload found no such run. Unit tests used a stubbed, real-looking ID, so they could not see it.
- **The fix:** the route follows the promotion, as the desktop chat route already did (D-13; the rule now lives in one composable both shells use, `autobyteus-web/composables/useDraftRunPromotionRouteSync.ts`): a phone route sync detects the same context re-keyed and replaces the current entry's `row`; a reload before the first send shows the list.
- **Why it mattered:** restoring after a reload was the requirement; the main way to make a run on the phone missed it.
- **Notice it by:** an identity a design stores or sends outward (a route, a URL, a record) taken from a callback or a creation call without tracing where that value is minted and whether it is re-keyed later (draft, temporary, pending IDs). Look for an existing "promote" or "re-key" step and for code that already follows it.

### Case 21: A Premise Checked On A Stand-In Or One Platform Version (autobyteus-435, CRR-003 CR-002, CR-003; autobyteus-460, DI-001; autobyteus-5, F-API-02)

Principle 1 (trace through the real dependency).

- **The design said:** (item 2) the desktop window cannot read a node's Host-gate 403 because it has no CORS headers, so a second opaque request tells "refused" from "no answer". The probe that proved it ran in plain Chromium at a `file://` page. (Item 5) full screen lays the page into the cutout with `layoutInDisplayCutoutMode = SHORT_EDGES` plus no cutout padding on the root; the reference emulator was API 35.
- **What the real dependency does:** the packaged Electron window does not apply CORS to its `file://` requests: it reads the 403 and its code (`type: basic`), so the opaque branch never ran and the page said "isn't an AutoByteus node". On Android 9–14 the decor still fits system windows, so the content frame started after the cutout although the window spanned the screen; Android 15 hid this by forcing edge-to-edge, and the insets owner's own comment said so.
- **The fix:** the probe reads a readable Host-gate refusal and gives the exact cause (the opaque request stays for browser windows); full screen also turns the decor's fitting off on API < 35 and back on when it ends.
- **Why it mattered:** both items failed in the product on the one runtime and the platform versions the design had not run.
- **Again in autobyteus-460 (implementation DI-001):** the design said "the Claude CLI lists a skill folder linked into `.claude/skills` mid-session". The probe's workspace already had that folder, with a link, when the session started. Live, a run whose workspace had no `.claude/skills` at process start never listed the added skill: the CLI watches the folder only if it exists when it starts. Fix (SR-004): Claude preparation ensures the folder exists. Lesson: a probe's starting state is part of the premise; run it from each starting state the product has (here zero skills and some skills).
- **Again in autobyteus-5 (F-API-02):** a signed update committed, and Electron’s relaunch call returned with the correct AppImage path. The real successor still could not mount the image on Ubuntu; opening those same bytes from the menu worked. DS-004 assigns explicit restart to the original desktop launcher after confirmed shutdown. The check is a spontaneous usable new window and server in the same profile—not a relaunch spy, a writer receipt or a later operator launch.
- **Again in autobyteus-43 (ARCH-REV-001 AR-004):** the design proved a Codex app-server's exit by measuring real Codex on one host, where `codex.js` replaces itself with the native binary (`process.execve`, Node ≥ 22.15). On older Node and always on Windows, `codex.js` is a parent that spawns the native binary and forwards only SIGTERM. A forced SIGKILL then ends the wrapper and leaves the app-server running, and the wrapper's `exit` looked like proof that it had ended. Fix (SR-002): stop with stdin EOF (reaches both forms), force by signalling the process group, and prove the group is empty. Lesson: when a dependency has several launch forms, measure each form, not the one this host happens to use.
- **Notice it by:** a premise measured in a stand-in for the real runtime (Chromium for Electron, a fake for a platform API, one OS version for a range), or a platform behaviour that changed at a version inside the supported range (here targetSdk 35 edge-to-edge). Run the premise in the real runtime, or mark it unproven and make the design hold either way.

- **Again in autobyteus-628 (implementation, SR-003):** to learn how a run reloads, the Solution Designer fed stored traces straight to the replay builder in a temporary test. The real read path sorts the traces by time first (`raw-trace-record-normalizer.ts:121-130`). So "the reload keeps stored order" was a premise checked on a stand-in. The decisions held, but for a different reason. Lesson: run a premise through the real entry point (here the run-view provider), not the function you expect to matter.
- **Again in autobyteus-882 (CRR-004 CR-004):** the design called Grok's prompt signals "proven on 2.x". The real Grok 2.0.25 had been run and recorded, but the recording replaced every ID with the same `<id>`, and only the order of the frames was compared. Grok 2.x names one prompt differently at its start and at its end; our session compares the names, so such a turn never ended. Fix (SR-015): the Grok profile gives a prompt one identity. Lesson: compare a recording on the fields our code compares, and replace IDs with one label per ID (U1, U2), never with one word for all. The first correction then listed the name forms of one trigger, background commands, and missed goals (ARCH-REV-005 AR-009). Lesson: when a vendor names things by kind, look for what all names share and test an invented kind; list the triggers before trusting the forms you happened to record. Last (ARCH-REV-006 AR-010): the probe sent a user's message straight to Grok, where AutoByteus holds it until the turn ends, and a goal's next turn came first. Lesson: prove a timing claim through the product's own path, and look first at how a sibling runtime solves the same thing (Claude: the message joins the turn).

- **Again in autobyteus-647 (implementation DI-001):** the design said vue-pdf-embed's essential build "takes pdf.js from `pdfjs-dist`", read from the library's `package.json` dependencies. The shipped bundle carries its own pdf.js copy and checks `instanceof` against it. Lesson: a `package.json` dependency is not what a prebuilt bundle imports; read the file you will import.

- **Again in autobyteus-647 (CRR-001 F-1):** the design decided "empty file" from the 416's `Content-Range: bytes */0`. The phone page and the apps are same-origin and read it, and the web spec's fetch double returned readable headers. The desktop dev window (an `http://` origin) calls the node cross-origin, and the node's CORS exposes no headers, so it read `null` and still failed; the packaged `file://` window reads every header (measured in the same ticket), so the failure showed only in the dev window. Fix (SR-003): decide on the status of the `bytes=0-0` probe alone, which only an empty file can make unsatisfiable. Lesson: a response header is part of the premise only if every caller's origin can read it; list each surface's origin (desktop dev and `file://` are cross-origin to the node).

- **Again in autobyteus-673 (ARCH-REV-001 AR-001):** the design said a null limit lets `request.file()` run with no `fileSize`, "so the part streams unbounded". `@fastify/multipart` registers its own default, the app's body limit (1 MiB here), and deep-merges per-request limits over it, so an omitted key keeps 1 MiB. A repository comment ("No plugin-wide limit") carried the same misreading. Fix (SR-002): the cap owner returns `Infinity` explicitly, every route passes it, and a spec runs through the real registered plugin. Lesson: an omitted option means the dependency's default, not "none". Read the dependency's registration code for what the default is.

- **Again in autobyteus-27 (API-11b, SR-019):** Computer Engine pinned the same Ubuntu 26.04 image as Lima but supplied its own VM description. It missed the template parameter for a first-boot interface rename race. The real guest reported a busy rename and failed its network-online wait after 120 seconds. Check a custom description against the pinned image template and the code that consumes its options. Verify the corrected setting on fresh and retained boots: a valid YAML file and a scripted CLI cannot prove a usable network.

- **Again in autobyteus-27 (API-11f, SR-027):** the private Docker CLI, config and socket seemed sufficient to isolate a readiness query. The test CLI echoed a constant. The pinned real `docker info` also enumerates system plugins and executes candidates for metadata, even when formatting one server field. Ask only for the daemon's version through the noninteractive built-in `version` command. Check the exact invocation and all helper discovery paths, not just the executable and target socket. A refused process name alone does not establish its cause.

### Case 22: A Guard That Reads "Active" Instead Of The Fact Ordered Before Release (autobyteus-460, ARCH-REV-001 AR-001)

Principles 1 (several kinds) and 13 (one owner for a sequence).

- **The design said:** a running agent's backend adds a skill link to the shared workspace mid-run through the existing materializer, with `assertAccepting: () => { if (!isActive()) throw … }`; "release is idempotent, so this is safe while the run is released". It was traced on the ACP backend, which sets `active = false` before cleanup.
- **What the code does:** on Claude and Codex, `isActive()` stays true until the whole cleanup has finished (Claude's skill-release stage runs in parallel with the others; Codex deletes its thread entry only after cleanup). An add finishing after the held list was released passes its last check, and its holder and shared link are never released.
- **The fix (SR-003):** one owner, `RunWorkspaceSkills`, holds the run's links from preparation to release, owns a `closed` flag and its single in-flight add, and is the only release path: `release()` sets `closed`, awaits the add, then releases.
- **Why it mattered:** a leaked link in a shared folder stays visible to every other run in that workspace for the life of the process.
- **Checked in autobyteus-752 (SR-006, ARCH-REV-005 AR-008):** the AR-006 fix is such a guard (`isRunActive` at the record write, ordered against the remover's listing). Its premise holds for every runtime kind through one owner: `AgentRunManager.terminateAgentRun` resolves only after `finishPublishedAgentRunTermination`, which throws while the run is still active and removes it from the registry before returning. So a runtime still active during cleanup makes the call throw rather than resolve accepted. Lesson: cite the line that orders "inactive" before the call resolves, on the generic path that every kind passes.
- **Notice it by:** a guard named by meaning ("active", "running", "open") used to order work against a teardown, without citing who sets it and when, relative to the step it must precede, on every runtime or kind; two lists of the same resources (one for preparation, one for the run).

### Case 23: A Caller Check That Stopped One Level Up (autobyteus-524 round 2, DI-001)

Principle 1 (count callers at their call sites).

- **The design said:** at process shutdown, skip closing the package and skill folder watchers' OS watches (closing them blocks the main thread for seconds on a loaded Mac), and wire that into `agentPackageDefinitionFeed.close()` and `skillUpdateNotices.close()`, because "both are called only from process shutdown". That was checked one level up: each has one caller, `closeStudioProcessResources`.
- **What the code does:** that caller runs inside `closeProcessResources`, which Fastify's `onClose`, the startup-failure path and the shutdown handover all call. In-process studio servers in 120 test files run `onClose` while their process keeps running, so they would have kept every watch open.
- **The fix:** the process-shutdown owner (`server-runtime.ts`'s cleanup, and the handover close) calls one studio operation that stops the watchers for the exit before `app.close()`; every other close still releases the watches.
- **Why it mattered:** a "process is exiting" shortcut taken on a path that is not exit-only leaks resources in every long-lived process that uses the same path.
- **Notice it by:** a behavior justified by "only called from X" where the check stopped at the first caller; an exit-only shortcut placed in a close that a framework hook also runs. Follow the callers up to the entry points (hooks, tests, failure paths), or put the decision at the owner that knows the condition.

### Case 24: A Stored Value Read By Its Type, Not By What Its Writer Meant (autobyteus-279, CRR-002 F-1; autobyteus-810, CRR-001 CR-001)

Principles 5 (persisted-data decision from the readers and writers) and 15 (one meaning per name).

- **The design said:** iOS saved computers are "Directly Usable — No Migration": the new start screen reads `SavedNodeStore` as before. It checked the stored shape (the same fields, the same keys), not what the shipped app had written into them.
- **What the code does:** the shipped app saved `displayName: status.serverName`, and `ConnectionValidator` fills `serverName` with the literal "AutoByteus Desktop" when the node gives no name. For those entries the value means "no name known". The new code's rule for "no known name" is `displayName == host`, so it took the placeholder for a real name: no rename after pairing, and the bridge's `hello` handed it to the page. An updated phone showed "AutoByteus Desktop" instead of its computer's name.
- **The fix (SR-003, SR-004):** a one-time migration in the iOS migration owner rewrites the placeholder to the host (the current "no known name"). One rule, as on Android: `knownName` (for the flow and the bridge's `hello`, `""` when none) and `shownName` (every native label: the known name or "AutoByteus node", never an address). A migrated computer gets a native name when it is paired again; its run list shows the page's own pairing name meanwhile. The first revision (SR-003) promised a rename "at the next open", but the page reports its name only right after a pairing: a promised behavior is a premise too; trace its trigger.
- **Why it mattered:** every phone that had saved a nameless computer would show the wrong name after updating, with no way for the user to fix it.
- **Notice it by:** a persisted-data decision that cites the field list but not each writer of each field and the value it wrote when it had nothing to write (a default, a placeholder, an empty string); a new reader whose meaning for "absent" differs from the old writer's.
- **Again in autobyteus-810 (CRR-001 CR-001):** the public types for an application's declared settings were derived from the declaration's shape: "a field with a `default` always has a value", so non-null. The host's reader (`readForBackend`) answers `null` whenever a saved value no longer satisfies the declaration, default or not; the guide already said so. Typed code such as `values.region.toUpperCase()` would compile and fail after an app update changed a field's options. The fix types every declared value `| null`. The prototype checked the types against a stand-in SDK, never against what the host returns. A type that promises a value is a data contract too: derive it from the code that produces the value, not from the declaration that describes it.

- **Again in autobyteus-27 (ARCH-REV-004 AR27-005/006):** writing the program hashes last did not protect the old package: after a partial engine update it could read matching old hashes from the same data directory and start mixed programs. Mark each changing hash before mutation, atomically replace the record, and check readiness with **both** readers before retry. Trace the installed manifest too: a rejected publish that cannot restore it leaves Install, not Update; a successful publish with failed cleanup is success with a warning (autobyteus-808 SR-025).

### Case 25: "The Latest File" Taken By Position, Not At The Moment It Is Read (autobyteus-316 → autobyteus-583, PRB-001)

Principle 1 (trace the state at the lifecycle point the behavior uses).

- **The design said:** the runtime hand-over notice tells the new agent that "the latest one, work_journal_active.md, shows what was done most recently, so it is a good place to start". The builder took the last journal file in the list as the latest work. The same contract's own table showed that, after a switch, the active file is `[marker, candidate records]`.
- **What the code does:** the notice is built only while the marker is the active file's first record and no `user` record follows it. At that moment `work_journal_active.md` holds one `Notice:` line, and the previous agent's work is in the newest closed file, which the notice listed as optional. Agents started from an empty file and often never read the work. The founder saw it as a clear drop in quality after every switch.
- **The fix (SR-001):** the journal summary counts each file's work entries (entries that are not notices). The notice names the newest closed file with work entries and asks for a complete read before the agent replies. It says the open file starts with the hand-over.
- **Why it mattered:** the hand-over existed so the new agent would continue with the context. A pointer to the wrong file defeated it on every switch.
- **Notice it by:** "latest", "current" or "most recent" chosen by position in a list (the last file, the newest row), without stating what that item holds at the exact lifecycle moment the text or decision is produced. Check the state table for that moment, not the steady state.

### Case 26: "As Locally" Read From One Path (autobyteus-591, CRR-002)

Principle 1 (compare "the same as" rule by rule against the code; trace each entry form).

- **The design said:** a remote delegated run continues "as locally": a reopened Task's run is continued by `delegate_task` with its run ID and `task_id`, and a message to it is refused. The Solution Designer read `reopenAssignment` from its `delegate_task` caller only.
- **What the code does:** locally the assigner's **message** continues the run. `CrossRunMessageDelivery.admit` reopens the closed last entry and delivers. `delegate_task` with the same Task is refused, and its text says to message instead (`task-execution-resources.ts:208-210`). The remote path refused every message, so the founder's reopened cross-node Task was a dead end both ways.
- **The fix (SR-010):** `admitPeerRun` applies the local continuation's test to a peer run. The assigner's message reopens the entry, waits until the peer confirmed "open", then is delivered.
- **Why it mattered:** the reopened Task couldn't continue at all. The user's own description ("you send a message again") was right, and the design overrode it with a wrong reading.
- **Notice it by:** "as locally" or "the same as" backed by one caller of the mechanism. List every caller of the state change (here `reopenAssignment`: the message admission and `delegate_task`), and match the remote rule to each.

### Case 27: A Dependency's Major Upgrade As The Vehicle For A Narrow Fix (autobyteus-28, IR-001)

Principle 1 (confirm the premise the design rests on); DESIGN.md rule 5 (bounded change before broader machinery).

- **The design said:** to give the Linux arm64 AppImage a runtime without `libz.so`, upgrade electron-builder 25 → 26 and set its `toolsets.appimage`. "Every other output stays the same" was a stated requirement, guarded only by a risk row and an escalation trigger for implementation; the architecture review passed it.
- **What the real dependency does:** electron-builder 26 drops every copy source's root `node_modules` (`app-builder-lib` `out/util/filter.js:42-45`), so the packaged server lost its 20,455 dependency files on all five desktop targets, and its new collector re-hoisted `app.asar` (193 paths removed, 399 added). Implementation found it at the design's first step, comparing a 25 and a 26 build.
- **The fix:** stay on electron-builder 25 and hand its AppImage tool a prepared toolset folder whose `runtime-arm64` is the official static runtime (pinned checksums), with a build assertion that the produced image uses it. Only the arm64 AppImage changes; the upgrade became its own follow-up.
- **Why it mattered:** a one-architecture runtime fix had become a change to how every desktop target is packaged, with effects nobody had measured.
- **Notice it by:** a fix whose mechanism is "upgrade X to the next major version" when the defect is narrow. Before choosing it, measure the upgrade alone against the current output (one build, diff the package), or find the narrowest lever on the current version first; a risk row is not a measurement.

### Case 28: One Fact Derived In Four Places, And A Refactor Updated One (autobyteus-461 → autobyteus-615)

Principle 11 (each fact is derived by one owner) and Principle 1 (trace every kind and form).

- **The design said:** autobyteus-461 moved each delegated run's messages into its own log and composed the view of run X from X's own log plus the logs of the open runs below it (SR-072). The Messages tab's list was moved to that composition. The reference files of those messages were "expected to open, not proven by any case".
- **What the code does:** "the messages of the view of run X" was also derived by three server reference readers, each reading one log, and by three hand-written web links pointing at the root run. A delegated run's message, and a root's message stored in a delegated run's log, were listed but their reference answered 404. The viewer called that "file deleted or moved". The founder's server log held 90 such 404s in one day.
- **The fix (SR-001):**
  - One server owner, `RunViewMessagesReader`, is used by the message page and by one reference reader, behind one route with the page's identity `(rootKind, rootRunId)`.
  - One web owner, `participantMessagesView`, builds the link from the same key.
  - The viewer reads the refusal's code.
- **Why it mattered:** nearly every reference the founder clicked failed, because every SE ticket runs as a delegated task team, and the error message blamed the files.
- **Notice it by:** a refactor that changes where some data lives. List every reader of that data, including a reader of "something belonging to it" (its attachments, its counts, its links), not only the main list. Two readers of one fact that take different identities (one a composed view, one a single log) will disagree after the next change. An expectation written as "expected to work" without a case is a gap to close in the same ticket.

### Case 29: A New Kind In A Union Without Its Consumers (autobyteus-599, ARCH-REV-001 AR-001)

Cited as Case 26 in autobyteus-599's records (renumbered by autobyteus-619: 591's Case 26 was merged first).

Principle 11 (derived consumers of a changed structure).

- **The design said:** members record a lost session's fresh ID with a new binding change kind, `replace_lost_session`, "applied by the same tree writer as `replace_without_conversation`". It named one consumer.
- **What the code does:** `CollaborationAgentPlatformBindingChange` is switched on by kind in five places:
  - two helpers;
  - the configured handle, which clears its switch attempt only for `runtime_switch`;
  - the Flat Team handle's conflict guard and cache;
  - the Team tree committer;
  - the Org tree writer.
  The Flat Team guard treats every other kind as an adoption. So a renewal would have thrown "conflicting provider binding" for every Team member, the very case the founder hit. The two tree writers would have read it as a no-conversation replacement.
- **The fix (SR-002):** the design lists all five consumers with a decision for each. The new kind carries the same `replacement` payload, so each writer reuses its compare-and-set, under a neutral name the two kinds share. AC-005 is verified through the real Team and Org roots.
- **Why it mattered:** the renewal would have worked for standalone runs and failed for exactly the observed member.
- **Notice it by:** a design that adds a kind, variant or enum value and names "its writer" or "the handler". Search every `kind ===`, `switch` and ternary chain on that union, and list each with a decision. A fallthrough `else` that treats unknown kinds as one known kind is where the new one goes wrong.

- **Again in autobyteus-609 (CRR-002):** the design added the `interrupted` status to the cards and listed every consumer, but traced only the live producer. For a stored run, the node's replay turns every stored error into `error`, and the web re-derives the conversation card's status from the error text, so a stopped call read "Failed" after a reload. Fix (SR-004): one node rule decides "this stored result is an interruption" from what each writer stores, and the conversation entry carries the node's status. Lesson: for a new value, trace every producer too: live and stored, for each runtime.
- **Again in autobyteus-882 (ARCH-REV-001 AR-001):** the design added token records that carry a whole turn and no counted model call, and named "the readers of token usage" without deciding anything for them. The report count had become the readers' test for "is there any usage": with Grok 2.x alone, Settings would have said "No tracked token usage" beside stored tokens, and the Token Meter "Unknown" model. Fix (SR-009): one decision per reader, and the page asks the server's own "no usage" answer. Lesson: look for readers that use one field as a stand-in for another fact.

### Case 30: A Capability That Needs Two Collaborators, Wired In Only One Composition (autobyteus-599, CRR-001 CR-002)

Cited as Case 27 in autobyteus-599's records (renumbered by autobyteus-619: autobyteus-28's Case 27 was merged first).

Principle 1 (several kinds: trace each composition root) and Principle 16 (one composition root, visible dependencies).

- **The design said:** a lost runtime session renews through the runtime-switch steps, and the hand-over notice follows "unchanged". It adopted the reviewer's note that application-scope runs reach the same owners.
- **What the code does:** the renewal needs two collaborators: the switch memory and the hand-over notice in the run manager's input preface. Only the studio composition wires both.
  - The application execution scope got the switch memory (the implementation followed the note) but has no input preface, so it renewed without the notice. The fresh agent got no journal context.
  - The standalone application host wires neither in its supervisor, so its standalone lifecycle kept the dead end. Its members renewed through the planner's default memory, again without the notice.
- **The fix (SR-003):** a Compositions table, with the rule that every composition that runs external-runtime agents wires both parts or offers no renewal. All three now wire both, and each composition gets a test that the notice arrives after a renewal.
- **Why it mattered:** a renewal without the notice looks like success but hands the user an agent with no memory of the work.
- **Notice it by:** a design that reuses a mechanism "unchanged" when that mechanism is assembled in a composition root. List every composition root that builds the owners involved: studio, application scope, standalone host, tests' harnesses. Check each wires every collaborator the behavior needs. A default lookup (`getDefault…()`) can make one part work where the other is missing.

### Case 31: A Shared Resource Handed Through A Library's Default Path, So Each Consumer's Lifecycle Owns It (autobyteus-647, implementation DI-001)

Principle 11 (one owner per fact, here a lifetime) and Principle 1 (trace through the real dependency).

- **The design said:** one pdf.js worker for every PDF. Create it once and set `GlobalWorkerOptions.workerPort`, "so every document reuses it".
- **What the library does:** without an explicit `worker`, `getDocument` takes `PDFWorker.fromPort(port)`, a cached wrapper per port, and the loading task owns it. Its `destroy()` marks the wrapper as being destroyed, then destroys it. vue-pdf-embed calls that destroy on unmount without awaiting it. So the next PDF's viewer got the dying wrapper and failed: every PDF opened right after another was replaced.
- **The fix (SR-002):** the app's own module creates one long-lived `PDFWorker` wrapper and passes it to every document as `worker`. pdf.js never destroys a worker it was given. The global default stays unset, so a caller that forgets the worker fails loudly instead of taking the shared wrapper.
- **Why it mattered:** the leak was fixed, but the change broke opening PDFs one after another, the common path.
- **Notice it by:** a design that shares a resource by setting a library's global or default, not by passing the instance. Ask who destroys it: trace the library's teardown for that default path. Then check whether consumers' teardowns can overlap, as with an unawaited destroy on unmount followed by an immediate mount. Give the shared resource one explicit owner for its lifetime, and give consumers a handle they cannot destroy.

### Case 32: An Automatic Replacement Of An Aggregate That Drops The Page's Own State On It (autobyteus-541, ARCH-REV-001 AR-001)

Principle 11 (one owner per fact) and Principle 1 (trace the real lifecycle).

- **The design said:** a Team stream that fails recovers by itself, through the existing verified replacement the user's reselect already uses.
- **What the code does:** the replacement swaps the whole Team context (`replaceTeamContext`), with fresh member `AgentContext`s. Their page-local state (the draft being typed, a returned draft and its notice, a send's pending flag) stays on the old objects. Done by the user's own click, that loss was rare and expected; done automatically, under the user's hands, a draft vanishes at commit, a returned draft disappears with its notice, and a waiting send settles on a context no longer shown.
- **The fix (SR-002):**
  - the one commit point carries the page-local fields, through one helper that owns the list;
  - an in-flight send re-resolves the member's current context when its wait ends;
  - the walks (typing, send→commit→success, send→timeout→later commit, reselect) are recorded and become specs.
- **Why it mattered:** a fix for a frozen view would have lost the user's typing and messages instead.
- **Notice it by:** a design that makes a user-triggered replacement automatic. List what the page holds on the replaced objects that the server does not (drafts, notices, pending flags, handles held by async work), and walk each across the commit.

### Case 33: A Store That Starts The Work It Publishes (autobyteus-541, ARCH-REV-001 AR-002)

Principle 16 (one composition root, visible dependencies).

- **The design said:** the Team store starts the automatic recovery when a stream needs it, "from a plugin or a lazy import" to avoid an import cycle.
- **What it would have been:** the store drives the recovery, the recovery drives the coordinator, and the coordinator commits through the store. That is a cycle in behavior, hidden from the import graph. And the stream's `onStreamRecoveryRequired` defaulted to a no-op, so a missing wiring would have meant no recovery, silently.
- **The fix (SR-002):** one direction.
  - The store publishes each Team's recovery state, a fired trigger.
  - A recovery owner created at the composition root (a client plugin) watches it and drives the coordinator.
  - The callback is required, and publishing with no registered owner throws.
- **Notice it by:** "a lazy import" or "a callback the store calls" used to break a cycle. Ask which side owns the decision, make the trigger data the owner watches, and make a missing owner fail loudly.

### Case 34: A Field Given A Second Meaning Keeps Its Old Consumers (autobyteus-669, ARCH-REV-001 AR-001)

Principle 11 (one owner per fact) and Principle 15 (one word, one meaning).

- **The design said:** a definition's `avatarUrl` becomes the effective picture: the user's, else the package's, else none. The server computes it once, and every client shows it.
- **What the code does:** the edit forms also read `avatarUrl` to decide whether there is a picture to remove, and save it back as the user's picture (`AgentDefinitionForm.vue`; the team and org forms alike). With the new meaning:
  - the forms would offer Remove for a picture the user never set;
  - `''` on Remove would be read either as a new "hide the package picture" or as nothing;
  - a form opened before a package update would hold a stale `?v=` and save the package's address as the user's picture.
- **The fix (SR-002):**
  - a separate `userAvatarUrl`, the one owner of "is there a user picture", which the forms edit;
  - `avatarUrl` is only for display;
  - the server refuses `''` and any package-picture address as a user picture, through one helper that recognizes the route by path;
  - walks for package and own definitions of every kind.
- **Why it mattered:** the user's own picture, which the founder ranked first, could have been silently replaced by the package's, or become unremovable.
- **Notice it by:** a design that widens what an existing field means. List every reader and writer of the field (here grep `avatarUrl`, `avatar_url`), mark which meaning each one needs, and give the old meaning its own field when any consumer still needs it.
- **Again in autobyteus-681 → autobyteus-60 (the compaction card at the bottom):** for an agent block, `isComplete` meant "closed, never continued". 681 widened it: a complete block of the same turn is continued, so a block a load closed keeps the rest of its turn. It listed the load's readers but not the other writers of `isComplete`. One of them, the provider-compaction close (`handleCompactionStatus`), needed the old meaning: the turn's output after the compaction must start a new block, because the card is placed before the first later block. For runtimes that keep the turn id across a compaction (Claude, Grok, DeepSeek Harness, Antigravity) the card fell to the end of the turn, live and after a reload, from v1.5.15-beta.6. The only guard test had the Codex shape (a new turn id), so it stayed green. Fix: the block records `endedAtCompaction`, and the continue rule never continues such a block. For a rule like this, grep every writer (`markConversationComplete`, `isComplete = true`) as well as every caller.

### Case 35: "You" Rows Read From Code Branches, Not From A Rendered Delegated Run (autobyteus-674 receipt verification → autobyteus-677)

Principle 1 (trace through the real path) and design case 21's lesson (check the premise in the real runtime).

- **The design said (674):** "a row is `type: 'user'` only for the person's input". It was read from the live stream handler (`inter_agent_delivery` becomes an AI segment) and the history projection's branches. So the person's picture went to every user row of a run on this node.
- **What the product does:** a delegated task's work packet is a SYSTEM input with a delegation mark that only the live Team/Org member adapter reads. Memory records it as a `user` trace, and a standalone run's own stream shows it as one. So a local delegated run's first message ("You have a new task from the agent …") was a person-icon "You" row (autobyteus-673's rendered screenshot), and since 674 it showed the founder's own picture beside an agent's text, on the first message of every delegated run.
- **The fix (autobyteus-677):**
  - the packet uses the generic "present as notice" (autobyteus-646), recorded and streamed as a notice on every path;
  - a peer owner's message gets a structured sender;
  - a one-time startup migration (`20261130_message_sender_marks`) converts the runs stored before, so the readers hold no rule for the old shapes (SR-003, the founder's decision; the first design's read-time rules were dropped).
- **Why it mattered:** the founder's main workflow is delegation. The ticket that made the product "more human" put his face on agents' words.
- **Notice it by:** a design that attaches a person's identity to "every row of kind X". Open a rendered run of each way that kind is produced (the person, a delegation, a platform input, another node), live and read back, before deciding what the kind means.
- **The fix missed two readers (autobyteus-workspace-11, `runtime-switch-delegated-restore`):** 677 re-kinded the packet from a `user` record to a `system_task_notification`, live and by its migration, but did not list the code that read the old kind (Principle 11, Case 37's lesson for a record). The restore check (`AgentConversationActivityInspector`) counts only `user`/`assistant` records, so from 2026-11-30 every delegated run that stopped before its first reply was refused: "…has no saved conversation to continue. Start a new delegation for this work.". That included stored runs the migration had converted. The Work Journal rendered the packet as a `Notice:`, which is not work, so a runtime hand-over gave the new agent no instruction to read its Task. Fix: the inspector counts a `system_task_notification` from `system.task_delegation`; the journal writes it as `New task:` (the UI's name), a request (renderer revision 6). **Notice it by:** a change of a stored record's kind or type. Grep every reader of the old kind (`trace_type === "user"`, entry heads, counts) and decide for each.


### Case 36: A Stored Field For A Case The Access Rules Make Impossible (autobyteus-685 Round D2, ARCH-REV-001 AR-001)

Principle 1 (trace through the real path), applied to **who can reach** a path, not only to what it does.

- **The design said (SR-009):** a node's label for a peer can be renamed or reused, so recognizing "the viewer's own owner's message" in a run another node holds needs the posting peer's pinned node ID. It added a stored `user` trace field, per-requester marking at every peer outlet, strict-schema contract changes, and a two-node prototype that passed.
- **What the product does:** only the node whose delegation started a run can post an owner message into it or read it (`admitsOwner`, `remote-run-links.ts:151`; RC-35 refuses every other node on every route). So every peer-owner-marked message a viewer reads was posted by the viewer's own owner, and no third poster exists. The stored ID duplicated the back-link's pinned ID.
- **The fix (SR-010):** a web-only label rule on a peer run. A marked message is "You" and an unmarked one is "Owner of node <run's node>". The rule cites the invariant.
- **Why it mattered:** a Large / High change (a stored field, cross-node marking, contract packages) for a case that cannot occur. The prototype passed because it tested only the reachable case, so it could not show that the design was unnecessary.
- **Notice it by:** a design motivated by "another party could …". Before designing for that party, trace the admission check of every route it would use. A prototype proves a contract works, not that the case it guards exists.

### Case 37: Moving A Stored Location's Owner Without Listing Every Reader (autobyteus-623 SR-004, found in autobyteus-707; autobyteus-978, ARCH-REV-001 AR-001, AR-002, CRR-001 CR-001)

Principle 11 (each fact has one owner; list the code that reads a changed structure and what derives from it), applied to a **location**: where a database file is.

- **The design said (623 SR-004):** the data folder is the single source of a server's database location (`<data dir>/db/<APP_ENV>.db`); `DATABASE_URL` is no longer an input. It listed Prisma's readers (`initializePrisma`, the migrate child, `createConfiguredPrismaClient`) and moved the test infrastructure's databases into data folders.
- **What it missed:** two more readers of the same location.
  - The secret vault's bootstrap checks the database file at `AppConfig`'s location (`validateVaultDatabaseIdentity`, `verify-established-vault.ts:33`). In-process suites that point Prisma at a shared test database while `AppConfig` has a temporary data folder then got a vault that refuses every call (`SECRET_VAULT_UNAVAILABLE`): 14 MCP cases silently skipped.
  - Gated suites that read the database file by a literal name (`db/production.db`) while the server ran with `APP_ENV=test`: 4 of 4 red.
  - Both sat behind gates, so 623's validation never ran them.
- **The fix (707):** one exported naming rule, `serverDatabasePath(dataDir, appEnv)`, which `AppConfig` and the tests share. The suites give their data folder the migrated test database. No production option.
- **Why it mattered:** a correct product change left gated suites red or silently skipped for days. A bisect was needed to tell it from an environment problem.
- **Again in autobyteus-978 (AR-001, AR-002):** application runs move out of the one memory folder. The design searched for code that joins the folder's names (`"agents"`, `"agent_teams"`) and missed code that only checks "is this path inside the memory folder?": attachments would have been "not found", and silently left out of what the agent gets; files from another node would have been refused. The second was not walked, because the requirements said "the policy refuses it", which holds only for runs an application started, not for the same agent started by the user. Fix: both checks ask for the home of the path. Search for the root itself (`getMemoryRootDirPath`, `path.relative(root`, `startsWith(root`), not only for the names below it.
- **And a third time in autobyteus-978 (CRR-001 CR-001), now inside the moved files:** the migration only renamed the run folders. The files in them name each other by absolute path: a conversation its pictures, a message its attached file. After the move the pictures were silently left out of every request. The design had written "attachments are relative to the run folder" without tracing it, and the module's document already said that a migration that moves run folders must rewrite those paths. Fix: a table of every path the moved files store, each rewritten or kept with a reason; the words of a conversation are never changed, because signed reasoning is bound to them.
- **Notice it by:** a change of where something is stored. Before you call a move "a rename", read every writer of the moved files for the paths they store, and the module document's rules on those files; then walk "open it and go on" to the last consumer, not to "it opens". List every reader of that location, every check that a path lies inside it, including identity checks and tests that compute the path themselves, and run the gated suites that touch it before the change is called validated.

### Case 38: A Release Gate That Checks Its Pins On The Witness Only (autobyteus-721, found in the beta.8 release autobyteus-719)

Principle 1 (when two paths serve one capability, compare their gates), applied to the **two commits** a release gate reads: the old release it uses as a witness, and the commit about to be tagged.

- **The design said (2026-11 signing trust work):** before a tag, the desktop signing-readiness gate finds a published release whose signer job succeeded and whose Linux records verify under the public key. Hash pins of the five signing files prove that the witness ran reviewed signing code. "Review changes to these pins."
- **What it missed:** the pins were compared only with the witness commit, never with the commit to tag. When `7ad305aeb0` changed the release workflow, nothing said so. New releases simply stopped qualifying as witnesses, and the gate fell back to v1.5.14-beta.6 for the next 13 releases. A change to the signer job itself would have been tagged the same way. One reviewed pin set also meant that a reviewed change could never find a witness.
- **The fix (721):** a list of reviewed versions of the signing code. The commit to tag must equal the latest version, a witness must equal any listed version, and a repository test fails when the files drift from the latest. The published signatures were verified read-only: all 28 records pass.
- **Why it mattered:** the gate passed for two weeks while proving nothing about what was being released. It would have blocked every release with no way forward once the key's metadata changed.
- **Notice it by:** a gate that reads evidence about an earlier artifact (a witness, a baseline, a cache). Ask which check applies to the artifact being released now, and what happens to the gate after the first legitimate change to what it pins.

### Case 39: "Extract The Shared Steps, Behavior Unchanged", Without Reading The Sequence Step By Step (autobyteus-39 Round B, ARCH-REV-002 AR-B01)

Principle 1 (cite each statement about existing code; compare "as today" rule by rule) and Principle 16 (the composition root shows the order).

- **The design said (SR-004):** a second caller needs the standalone host's data-dir steps (`.env`, app config, migrations, Prisma, vault). Extract them into one opener, `openStandaloneDataDir`, used by the host and by a new CLI command, "behavior unchanged". The host-only steps would stay "around it".
- **What the code does:**
  - The host-only steps sit *between* the shared ones: the logging bootstrap runs after app config and before migrations, and the token-usage schema check runs after Prisma and before the vault (`start-standalone-application-host.ts` l.127-163).
  - `appConfig.initialize()` refuses to start without `AUTOBYTEUS_SERVER_HOST` (`app-config.ts` l.247-258), and the design left setting it in the host.
  - So the opener could not keep the host's order, and the command could not open a data dir at all.
- **The fix (SR-005):** two named parts, `loadStandaloneDataDirConfig` and `migrateStandaloneDatabase`. Each composition root calls them in its own order, with its own steps between. Every step the command skips is listed with its reason. Both roots resolve the server URL through the host's own config resolver.
- **Why it mattered:** the command would have failed on every run, and the host would have changed its startup order silently under a "no behavior change" claim.
- **Notice it by:** a design that extracts "the shared part" of an existing startup sequence. Write the sequence out line by line with its file and line numbers, mark which steps each caller needs, and check every precondition the first shared step has (settings, environment, singletons) before choosing the extraction's boundary.

### Case 40: "This Computer" Defined By One Of Its Addresses (autobyteus-437 → phone-setup-lan-self-admission)

Principle 1 (a mechanism that identifies a principal by an address: trace every address it can arrive from, and run each client flow the gate sits in front of against a real server).

- **The design said (autobyteus-437):** network admission admits this computer by its client address, `127.0.0.0/8`/`::1`; a local network only after the owner allows it from Phone Setup.
- **What it missed:** Phone Setup decides that the Wi-Fi way is ready by requesting this computer's own Wi-Fi address, before the owner can allow that network. That request arrives with client address = local address = this computer's Wi-Fi address, not loopback, so admission refused it (403 `NODE_NETWORK_REFUSED`) and the owner could never reach the Allow button: the first phone setup over Wi-Fi was impossible. The panel's own tests mocked `fetch`, so no test passed a real request through admission.
- **The fix:** a connection whose client address equals its local address is this computer too, the address it arrived at. No new party is trusted: a local program, or anything it forwards (NAS-14), already reaches the node as this computer over loopback; a remote device cannot complete a TCP connection with this computer's own address as its source. Another device on the same network keeps the old refusal (its client address never equals this computer's local address).
- **Why it mattered:** a security rule stated as "this computer, by loopback" was read as the complete rule, when the product's own first-setup check is a self-connection over a routable address, not loopback.
- **Notice it by:** a rule that identifies a principal by an address. List every address that principal can arrive from — loopback, Tailscale, a Wi-Fi/LAN address — before accepting "this computer" as covered, and run each client flow the gate sits in front of against a real server, not a mocked one.

### Case 41: A Reload Traced Through Its First Open Only (autobyteus-60, ARCH-REV-001 AR-001)

Principle 1 (trace each form of an entry), applied to **the state a fold starts from**.

- **The design said (SR-001):** "live and reload use the same path": a reload folds the stored frames through the live handlers, and the compaction close ends the block at each stored compaction. The reload probes folded into a fresh view (`foldHistory`).
- **What the code does:** a reload has two forms.
  - A first open folds into a new view, with `compactionStatus = null`.
  - A reconnect (page hidden, connection lost, history cursor expired) folds its snapshot into the **open** view. `applyAgentStreamSnapshot` replaces the conversation and the activities but kept the fold's compaction state.
  - The stored frames carry the live operation id, so the close rule saw the compaction as already handled and did not close the block, and the card fell to the end again after every reconnect.
  - The probe's stored frame also used an id the server never writes, which hid the collision.
- **The fix (SR-002, D-4):** the snapshot application resets the fold's compaction state with the rest of the view, so a reconnect fold starts exactly as a first open. A durable spec runs live compaction → the real snapshot application into the same view → live output, with stored frames in the server's real shape.
- **Why it mattered:** the fix would have passed every probe and still failed for the person who keeps a run open and comes back to it.
- **Notice it by:** a design that says "a reload goes through the same handlers". List every fold entry (`grep foldAgentFrames(`), note which ones fold into an existing view, and list the state outside the replaced data that the handlers read (here `context.state.compactionStatus`). Build probe frames from the server's writer, not by hand.


### Case 42: A Guard Against A Race The Existing Reconcile Already Excludes (autobyteus-695, CRR-001 CR-001)

Principles 6 and 11.

- **The design said (SR-002, after ARCH-REV-002 MP-001):** a Claude self-turn start that the runtime refuses while the agent's own turn is running waits for that turn's end: a new contract field `blockingTurnId`, `waitsForTerminalOf` on queued entries, `claimTerminalsSeen` on the claim, `observeTurnEnd`, and a head-of-line stop in `claimNext`. The premise: "`claimNextInput` decides from `lifecycleState.activeTurn` only; it does not consult `backend.getLifecycleSnapshot()`".
- **What the code did:** `AgentRun.claimNextInput` calls `reconcileRecovery()` before every claim (`agent-run.ts` L360, the same at the base), which applies `backend.getLifecycleSnapshot()` to the lifecycle; the open turn is then seen, and `claimNext` returns nothing on a runtime without append. The wait guarded a state that no reachable sequence produced.
- **The fix (SR-003):** the wait and its fields were removed; the lifecycle, reconciled before every claim, holds the requeued start. The contract docs say so.
- **Why it mattered:** a second derivation of "the agent's turn blocks a start" (Principle 11), a contract field with no needed reader (Principle 17) and 34 lines that took a file to the size limit, all for an unreachable premise.
- **Notice it by:** before guarding a decision against a race, trace every path into that decision, including what runs right before it (reconcile, refresh, re-read), at the cited lines; a premise of the form "X decides from A only" needs the call that would bring B in, read.

### Case 43: A Disclosure Built For One Row Kind (autobyteus-751; from autobyteus-378/385)

Principle 1 (several kinds or forms).

- **The design said:** the Runs view's row has a disclosure cell whose chevron "folds or unfolds" the run's work (the approved autobyteus-378 spec, UIT-005). The implementation (autobyteus-385) made it a button for an Agent run only; for Team and Org runs it drew the chevron as decoration beside the row's button, and the row test asserted "the chevron is decoration". In the Workspaces view the Team and Org chevrons sat inside the row's button and did what the row did (open, select).
- **What the user saw:** the arrow on the Project Task Manager run folded its work; the arrow on a Team he started did nothing. A Runs-view Org run could not be folded at all.
- **The fix:** every arrow is a button that calls only its view's toggle for that kind (`toggleRun`, `toggleTeam`, `toggleAgentOrgRun`, `toggleAgentOrgTeam`); row clicks unchanged. Tests per kind.
- **Why it mattered:** one control looked the same on every row and behaved three ways, for a month, under a test that pinned the broken kind.
- **Notice it by:** a control shared by several row or subject kinds that is wired per kind (`v-if="kind === 'agent'"` for the working one, `v-else` for a picture); trace and test the control for each kind the spec names.

### Case 44: A New Dependency Placed Without The Repository's Boundary Tests And Without The Owner That Already Does The Same Work (autobyteus-749 SR-007 → SR-010, CRR-005 CR-004; autobyteus-965 ARCH-REV-001 AR-001, AR-002; autobyteus-978 ARCH-REV-001 AR-005, AR-006; autobyteus-1005 IR-001 IMP-F01)

Cited as Case 42 in autobyteus-749's records.

Principles 4 (capability-area reuse) and 9 (dependency direction).

- **The design said (SR-007):** forget an application's link trust when its package is removed, by having `ApplicationPackageCommandService.removeApplicationPackage` call the trust service in its `finalizeAfterCommit`.
- **What the repository already had:**
  - The architecture test `tests/architecture/others/application-framework-boundaries.test.ts` (AFB-003) allows `application-packages` to reach `application-orchestration` only through the catalog transition service.
  - `ApplicationCatalogTransitionService` already cleans up after applications that leave the catalog: it removes their secrets with `committedPlan.goneApplicationIds` after each commit.
  - Three design reviews and three code reviews passed the import. The whole unit suite then failed on AFB-003 in API/E2E.
- **The fix (SR-010):** the transition owner forgets the trust of gone applications next to the secrets, through a narrow dependency, and never throws after the commit. A package update that drops an application now forgets it too, as removal does.
- **Why it mattered:** the import broke a standing boundary rule, and the cleanup would have run in one of two places that handle the same event (gone applications).
- **Again in autobyteus-978 (AR-005, AR-006):** the design let Memory Sync ask the memory layout for its folders and wrote "no cycle" after reading its own list of edges. `agent-memory` already imported `memory-sync`, so the two would have imported each other; and the new placing rule would have reached back to itself through `application-storage`. Fix: the composition gives each a small function. A claim about cycles is checked on the import graph of the code, not on the design's list.
- **Notice it by:** a new import across subsystems. Before placing it, run or read the repository's architecture boundary tests, and search for the owner that already reacts to the same event (here "applications leave the catalog").
- **Again in autobyteus-965 (AR-001, AR-002):** a tool picker shared by the agent and the Team form was placed in `components/definitions` while the tag input it needs stayed in `components/agents`, which already imports `components/definitions`: a new import cycle that `pnpm check:module-cycles` refuses. The same design moved the Team form's avatar block into a new `AgentTeamAvatarField.vue` without finding `AgentAvatarField.vue`. Fix: the tag input moves with the picker; the avatar is left alone and another part is extracted for room. Lesson: when a part becomes shared, what it imports becomes shared too. Stub the planned files in a throwaway clone and run the cycle check before handing the design on.
- **Again in autobyteus-1005 (IMP-F01):** the live test harness in `test-support/` was to bind its database by importing `repository_prisma` itself. Only the server package depends on it, so the import ran in Vitest but failed the server type gate. The test helper `useMigratedTestDatabase` already did the binding; the design had set it aside after misreading when it copies. Fix: the harness calls the helper. Run the type gate on a prototype too, not only its tests.

### Case 45: An Interface Declared Beside Its Implementer, So The Asker's Module Depends Back (autobyteus-752, SR-006)

Principle 11 (break 1: a module cycle; the misplaced piece).

- **The design said:** `application-computers/` declares `ApplicationComputerService`, and Stop (run control), package removal (catalog transition) and run deletion (80's host service), all in `application-orchestration/`, import it to remove an application's computers. `application-computers/` itself imports the run lookup store, the ingress and the startup gate from `application-orchestration/`. The architecture review passed it at 10/10: madge found no file-level cycle.
- **The fix:** the orchestration owners only ask for removal, so the port they ask, `ApplicationComputerRemoval`, lives with them (`application-orchestration/domain/application-computer-removal.ts`), and the application-computers services implement it. `application-orchestration` no longer imports `application-computers`.
- **Why it mattered:** the two modules formed a cycle that this change created: each later change in either module had to read both, and a refactor that moved one file could have turned it into a file-level cycle that breaks loading order.
- **Notice it by:** a planned graph that allows `A → B` for some owners and `B → A` for others; an interface whose callers are in another module than its file; a file-level checker passing while the module graph has a loop (check the module graph too). The direct cycle is the change's to remove; longer cycles closed by edges that already existed are recorded with those edges and go to a follow-up (752: FU-752-08).


### Case 46: A Setting "Read From The Environment Only" That Startup Had Already Filled From The `.env` (autobyteus-779, IR-001 DI-001)

Principles 1 and 3: trace each premise through the real dependency, not through the call you change.

- **The design said:** the opt-in `AUTOBYTEUS_EDIT_TEST_VAULT` must not be turned on by the data folder's `.env`, which generic Settings writes. So server-runtime reads it from `process.env`, never `AppConfig.get`. The premise was checked against `AppConfig.get` (`process.env ?? .env data`), and stopped there.
- **What the code does:** `app.ts` runs `AppConfig.initialize()` first, and its `dotenv.config` copies every unset `.env` name into `process.env`. By the time server-runtime reads `process.env`, a Settings-written line is already there. A probe showed it: a selector-only instance became editable after a Settings write, and a node without a selector failed every start.
- **The fix:** a launch intake, an import-free module imported second in `app.ts` (precedent: `node-access/launch-credential-intake.ts`). It takes the value from the launch environment and deletes it before any configuration loads. Server-runtime reads the captured value.

  ```text
  ❌ app.ts → AppConfig.initialize (dotenv fills process.env) → server-runtime reads process.env
  ✅ app.ts → test-vault-edit-intake (capture + delete) → AppConfig.initialize → server-runtime reads the captured value
  ```

- **Why it mattered:** the setting enables writes to the one store that holds the founder's test keys. An invariant the code does not enforce is worse than none, because the docs say it holds.
- **Notice it by:** "read X only from the environment" in a process that loads a `.env` (dotenv, config loaders) at startup. Ask *when* the value is read and what has written the environment before then. A setting that must come only from whoever launched the process needs an intake that runs first.

### Case 47: A Saving Rule Written For One Scope, Used By Three (autobyteus-774, ARCH-REV-001 AR-002)

Cited as Case 46 in autobyteus-774's records (renumbered by its delivery: autobyteus-779's Case 46 was merged first).

Principle 19 (walk the design against its use cases), applied to **every scope a rule edits**.

- **The design said (SR-005):** in an app's Configure panel, "a Thinking change stores `llmConfig` together with the current runtime and model", so that an app update cannot apply the settings to a model they were not chosen for. The rule was written and walked for one profile (an agent or a team).
- **What the code does:** the same card edits three scopes: the agent, the team, and each team member. A member's model comes from the team. Applied to a member, the rule pinned it to the team's current model, so a later team Model change no longer reached it, against the approved spec ("Members follow the team when it changes"). Without the rule, the overlay applies the member's settings to the new model (`application-launch-override-overlay.ts:129-131`). The design also justified the rule by "normal runs pin", which `memberOverrides.ts` does not do. Normal runs save a member's Thinking alone, because a run draft is used once.
- **The fix (SR-006, W1–W6):** the rule is stated for every scope with its parent. A scope whose model equals its parent's reads as following, and when the team's model changes, members whose model equals the team's previous model follow and drop their settings. Three walks are added (change in one session, after reopening, after an app update).
- **Why it mattered:** the implementation would have had to choose between breaking the approved spec and reintroducing the bug the rule fixed.
- **Notice it by:** a rule for "a profile" in a UI that edits nested profiles (agent, team, member; root, placed team, member). Name each scope's parent and walk the rule with the parent changing afterwards. Check a "same as X" basis by opening X's code.

### Case 48: A Removed Route Whose Transport Contract Stayed (autobyteus-774, ARCH-REV-001 AR-001; autobyteus-940, ARCH-REV-001 AR-003)

Cited as Case 47 in autobyteus-774's records (renumbered by its delivery: autobyteus-779's Case 46 was merged first).

Principle 17 (no dead code), applied to **the layers between a route and its service**.

- **The design said (SR-005):** remove the REST routes `selection-preview` and `available-execution-resources`. It kept the host service's `listAvailableExecutionResources` for app backends, and cited `build-application-platform-runtime.ts:315` as that app-backend use.
- **What the code does:** `:315` is the REST binding. The routes reach the host service through `ApplicationExecutionResourceRestContract` (`application-platform-runtime-contracts.ts:43-49`) and that binding. App backends use another path (`application-engine-context-capability-handler.ts:61`). Following the design would have left a contract entry and a binding that nothing reads. The compiler forces only the removal of the preview, whose service method goes away.
- **The fix (SR-006):** the contract and the binding lose both entries. The host-service preview and the now-unused ref helper are removed. AF-09's citation is corrected.
- **Notice it by:** for each removed route, follow its call down to the service (`grep` the method name) and list every file on the way. A method kept for another caller is cited at that caller's line, not at the first hit.
- **Again in autobyteus-940 (AR-003), on the web side:** the design removed an upload route and its web client. The shared helper `isOwnerRefusal` had a branch for the HTTP `status` that only this client's error carried, and it was not in the inventory. Follow a removed client's errors upward too: list every shared helper that has a branch for them.

### Case 49: A Check Widened To More Subjects Without Walking It For Each Newly Reached One (autobyteus-774, CRR-002 CR-005; autobyteus-98, ARCH-REV-001 AR-001)

Cited as Case 48 in autobyteus-774's records (renumbered by its delivery: autobyteus-779's Case 46 was merged first).

Principle 14 (derived consumers) and Principle 19 (walk the design), applied to **a check whose input set grows**.

- **The design said (SR-005):** every agent or team entry of an app now counts toward launch readiness (the `required` filter goes). It also said the owner may choose any runtime (REQ-013), and it kept the credential readiness adapter unchanged.
- **What the code does:** the adapter answered `unsupported` (never configured) for Antigravity and Grok. Before, the check reached only `required: true` entries, so a test fixture with optional Antigravity entries never met it. After the change, every app agent or team on these runtimes was refused, even when signed in. The whole server E2E failed at API/E2E. The one owner of runtime sign-in (`AgentRuntimeSignInReader`, used by Settings › Agent Runtimes) already read both runtimes.
- **The fix (SR-008):** readiness reads their sign-in through that reader, the way it reads Claude's.
- **Why it mattered:** the design kept a promise (any runtime) that the check it widened could not keep for two runtimes.
- **Notice it by:** a design that removes a filter in front of a check, or widens the values a check receives (here, every entry and every runtime). Walk the check's **whole sequence** for each newly reached value, not only the step you plan to change. Here that is the validator's steps for each `RuntimeKind`: registered, availability (including `signedOut`), catalog, credential. The first revision walked only the adapter's `switch`, and a signed-out Antigravity never reached it: availability stopped it first and reported "unavailable" (ARCH-REV-003 AR-006, fixed in SR-009). Look for `unsupported`, `default`, `throw` or early `continue` branches that were unreachable before. Check the answer against existing rules for the same subject elsewhere (here, the normal launch check: "a signed-out runtime is never unavailable").

- **Also autobyteus-98 (AR-001, SR-009):** a cycle check designed for the integrated commit was assigned to every change. Before integration, another worktree’s fetch could move the target beyond the ticket and the ancestry check stopped the scan. Use the unique shared base for ticket-only evidence, and require the current target after integration: two branches can each add one direction of a cycle. Walk each trigger with the revisions available at that stage.

### Case 50: A Low-Level Reader Placed In The Module Of The Orchestrator That Uses It (autobyteus-83 SR-012, CRR-001 CR-002)

Cited as Case 46 in autobyteus-83's records (renumbered by its delivery: autobyteus-779 and autobyteus-774 were merged first).

Principle 11 (a module cycle; the misplaced piece). Same shape as Case 45.

- **The design said:** `agent-execution/turn-failures/` holds the failure reader (`turnFailedOf`, read by `AgentRun` in `agent-execution/domain` and by status carriers in `agent-collaboration/execution`) and `FailedTurnContinuation`, which drives `LiveAgentRoots` in `agent-collaboration/execution/services`. The Dependency Rules allowed `turn-failures → domain` and `→ live-agent-roots`, and allowed both of those to import the reader. Four architecture review rounds passed it; the code review's depth-2 module graph found the two new pairs.
- **The fix:**
  - The reader's module becomes a leaf: it imports only domain constants and `autobyteus-ts`.
  - The continuation moves beside the roots it drives.
  - `AgentRun` takes its flag from its own lifecycle state instead of reading the traces.
- **Why it mattered:** each module then needed the other to load and to read.
- **Notice it by:** one module that holds both a plain reader many owners call and an orchestrator that calls those owners' modules. Check the Dependency Rules table for a module listed as both "imports X" and "imported by X".

### Case 51: A Status Carrier Named Where The Value Is Computed, Not Where The Row Reads It (autobyteus-83 SR-013, CRR-003 CR-007)

Cited as Case 47 in autobyteus-83's records (renumbered by its delivery: autobyteus-779 and autobyteus-774 were merged first).

Principle 19 (walk each use case through the real consumer) and Principle 4 (the owner that already answers the question).

- **The design said:** a stopped Org's unit rows get `last_turn_failed` from `org-view-composition.ts`, which does compute it for units that are not live. Five architecture review rounds and two code review rounds passed the carrier table.
- **What the rows read:** the run tree holds only the Org run in the run-status feed. For a stopped Org the feed lists its agents through the delegation census, which says an Org container hosts no agent. So the feed answered `not_found`, and no row could show Error. The Org view composition feeds only a composed Org's own stream. Only the built-server API/E2E case (TFC-04b) found it.
- **The fix (SR-013):** the feed lists a stopped Org's agents from the Org's own tree (`RunOwnAgentsReader.orgUnitAgentsOf`), the same ids the rows show and the live feed reports. The delegation census is unchanged.
- **Why it mattered:** the user's first failed run was an Org unit (PRB-002). The design promised Error "everywhere the status shows, live or stopped", and it would not have shown where he looks first.
- **Notice it by:** a carrier table row that names a composition or service. Trace from the renderer backwards: which subscription does this row hold, and which enumeration answers it when the run is stopped? Compare the live and stopped enumerations of the same run.

### Case 52: A Command Delivered Through Another Feature's Lookup Whose Premise It Breaks (autobyteus-83 SR-014, CRR-004 CR-008)

Cited as Case 48 in autobyteus-83's records (renumbered by its delivery: autobyteus-779 and autobyteus-774 were merged first).

Principle 4 (reuse the owner that already does the work) and Principle 11 (one owner per responsibility).

- **The design said (DS-007):** the user's Continue posts its notice and switches the model through `LiveAgentRoots`, the global lookup Model Routing uses (`placeOf`: which live root holds this agent). Model Routing's event always comes from a live run; the user's Continue targets stopped runs. Each stream handler therefore restored the run by hand first, shaped to what the lookup would then find.
- **What happened:**
  - A stopped Team member had not started yet, so the claim found no memory directory (CR-001).
  - A stopped Org's container holds no unit agent, so the lookup found nothing (CR-006).
  - The Team handler ended up with three copies of its restore chain.
  - Unit tests faked the delivery, so each case showed only on the built server.
- **The fix (SR-014):** admission and restore stay with the message path's owner for each root kind, which already worked for every kind. The continuation delivers through the root that restore returned, as a target bound to one agent. The global lookup stays Model Routing's.
- **Why it mattered:** each new root kind, or each change to how one restores, would have needed another hand-written restore that matches someone else's lookup.
- **It was visible in the spine:** DS-007 read "stream handler: same admission and restore as its SEND_MESSAGE → … → LiveAgentRoots.postNotice(agentRunId, notice)". The restore produces the root, and the arrow to the continuation carried only the agent id, so the next step looked the root up again. The overlap check asked whether "live root lookup" had one owner (it had), not whether the spine needed a lookup at all.
- **Notice it by:** for each arrow of a spine, write what crosses it. A later step that recomputes or looks up what an earlier step already produced (a root, a memory directory) means two owners. A new command that reuses a service written for another caller is the other warning sign. Write down that service's premise (here, "the run is live") and check the new caller's cases against it. When the handler has to prepare state so that a second lookup finds what the handler already holds, deliver through what it holds.

### Case 53: A Switch Changes The Launch Without Telling Its Readers (autobyteus-820, AR-001, AR-002, AR-005)

- **The symptom:** after Switch and continue, the next turn used the new model but Settings still showed the old one. A fresh read of a delegated Team member was correct. Neither its Team nor its parent got a change notice.
- **The fix:** a switch and a Settings Save change the same launch. Reuse Settings' model controls, restricting their choices to models that can run now. Report a committed switch through the same row-change feed as Save, including when posting the next message failed after commit.
- **Why a notice alone was not enough:** Settings can hold edits to several agents, and the notice can be about a different row. Compare each new launch with the original for that scope. Follow clean changes; keep and flag only edits whose launch changed. For a delegated run, compare when the held tree publishes its new rows, not when it starts reading them.
- **Notice it by:** list every command that changes the value, then trace each view to the read it actually holds. Test an open editor with an unrelated notice, a change to an edited row, and a change to another row.

### Case 54: A Richer Answer Given On Every Entry Form Of An Open Route (autobyteus-27 SR-036/SR-037, CRR-007 CR27-003)

Principle 1 (trace each entry form of a mechanism), Principle 3 (each field's reader).

- **The design said (SR-036):** when no address the asking node offers answers, the pairing answer lists each address's failure (code, transport reason, message), "on every path into `receivePair`". The aim was to let a computer's pairing say why it missed.
- **What it missed:** `receivePair` has two entry forms. The grant form is used only by the node this node's owner made a grant for, and computer pairing always uses it. The request-ID form is open to anyone who reaches the node, because `POST /rest/remote/pair` is exempt. On that form the per-address reasons let any caller find out, for up to 8 addresses on the node's loopback or LAN: closed or filtered, whether a name resolves, and whether an HTTP service is AutoByteus. The fixed text before SR-036 revealed none of this. Architecture review passed it; code review found it by reading the route permissions.
- **The fix (SR-037):** the answer depends on the entry form. A grant holder gets the reasons; the request-ID form keeps the fixed answer and logs nothing per address. The retry needed only the code, which both forms carry.
- **Notice it by:** when an answer, error or log line gains detail, list every entry form that reaches it and who can use each: authenticated, granted, or open. Write the reader of the new field for each form. A form whose caller is not the party the detail is about should not get it.

### Case 55: A Mark Supplied By The Party It Should Identify (autobyteus-843, CRR-002 CR-2)

Principle 1 (trace each scenario through the real dependency), Principle 3 (each field's source).

- **The design said (SR-003):** a `100.64/10` address counts as Tailscale when it carries one of Tailscale's own marks (a `.ts.net` reverse name, a `fd7a:115c:a1e0::/48` IPv6 on the same interface), also on an interface with a hardware address, so that Windows' mirrored WSL, where Tailscale's adapter shows a hardware address, is recognised. Architecture review passed it twice.
- **What it missed:** on an interface with a hardware address, both marks come from the network that interface joined: its DNS answers the reverse name, its router advertisement can hand out the IPv6. A hostile Wi-Fi could fake both and win Tailscale's admission (phones admitted without "Allow phones on this network?") and the "encrypted" Tailscale way, on macOS and Linux too. Code review found it.
- **The fix (SR-005):** a hardware-address interface can be Tailscale only where the case needs it (the Windows app's mirrored WSL) and only with a single `/32` address, as Tailscale assigns; elsewhere exactly as before. The remaining crafted-network case was accepted as low (DEC-6) and told to the founder.
- **Notice it by:** for each signal a check trusts, write who supplies it on the path in question. A signal the checked party (or the network in between) can set is not evidence about that party; narrow the case to where the supplier is trusted.

### Case 56: The Walk Named A Step It Did Not Trace (autobyteus-843 round 2, SR-006; autobyteus-940, ARCH-REV-001 AR-002)

Principle 19 (walk the design against its use cases), Principle 1.

- **The design said (SR-003, change 6):** the node recognises Tailscale in mirrored WSL; the walk ended "the desktop then checks `http://100.94.167.5:<port>/rest/remote-access/status` as for any way". Reviews, unit tests and a packaged node in the PC's WSL all passed; v1.5.18-beta.2 shipped.
- **What it missed:** that check is the desktop probing its own node from Windows, and in mirrored WSL Windows cannot reach its own Linux on any address but loopback. The same file already exempted Same Wi-Fi from this self-probe ("a self-probe that can never work"). The way stayed grey on the founder's PC; a tailnet device reached the node fine.
- **The fix (SR-006):** one shared exception for ways the PC cannot self-probe on its own mirrored node: Tailscale readiness follows the node's own recognition, like Same Wi-Fi's follows its admission. Round 2's tests run the real app on the PC and pair a tailnet device.
- **Notice it by:** in a walk, every "then X checks/uses Y as for any …" is a step to trace to its code, not a summary. When a nearby case of the same mechanism already has an exception, ask whether the new case meets the same condition. Prove the outcome the user sees (here the screen), not only the layer that changed.
- **Again in autobyteus-940 (AR-002):** the walk said that an unreadable file "has its own message" before the owner is asked anything. The path check only called `stat`, which succeeds on such a file, and the ownership map said the check does not read it, so no owner would have found it. The fix: the check opens the file. For each refusal in a table, name the call that fails and its owner.

### Case 57: Removing A Store Whose Readers Carried Rules Without Saying So (autobyteus-314 SR-004)

Principle 10 (one owner per fact), Principle 1 (trace the real path), Principle 16 (explicit removal).

- **The design said (SR-003):** remove the used-up-models memory; "the failure being handled excludes its own model from that one request (`fallback-chooser.ts:40-43`)", so nothing else changes.
- **What it missed:** `choose` never excluded the failed model; it was left out only because the usage-limit event had just put it into the memory. Two more 646 rules were keyed to the memory: the history and node layers after an "exhausted" skip, and the inherited launch's check. Removing the store would have changed three rules silently (a Grok limit, which the live read cannot report, would have been proposed again). The design walk found it.
- **The fix (SR-004, D-13):** each rule names its source: an explicit `withoutLaunch` for the failed model, and the live read's `blocked` for used-up skips and the inherited launch.
- **Notice it by:** before removing a store or a view, list each reader and, for each, the rule it serves. Write how the rule holds afterwards. A claim such as "X already does it" names the line, and the line is read.

### Case 58: Replacing A Store, A Read Rule And A Trigger Went With It (autobyteus-314 SR-013, ARCH-REV-001)

Principle 1 (trace the real path), Principle 19 (walk the design against its use cases), Principle 10 (one owner per fact).

- **The design said (SR-009…SR-012):** the card's state moves from a file to memory; with no state, a read answers `ready` with the history pick. The router's run switches in place "at the next `ensureRun`". A memory state is "dropped when its turn is no longer open". A new member message needs only the collaboration adapter.
- **What it missed:** the old read answered `asking` for a failure the listener had not reached yet, so an application's 60-s wait worked; the new answer ended that wait at once. `ensureRun` is called only by a routing request, so a launch change with no request left the old process running (forever once routing is off). No event marks "the turn is no longer open" after the person acts, so the state was never dropped. Member messages pass a strict per-type schema in a contracts package, which the design did not list. The architecture review found all four.
- **The fix (SR-013):** the no-state read keeps today's early-read rule, which the process start bounds. The settings change drives the switch, and `ensureRun` only retries. `TurnFailureClaims.onContinued` drops the state, one state per run. The schema goes into the contracts package with its `dist`.
- **Notice it by:** when a store or a trigger is replaced, read every branch of its readers and name which branch each replaced answer serves. For each new lifecycle rule, name the event that fires it and who calls it. For each new message, name every parser on its way, packages included.

### Case 59: A Fact Taken From A Neighbour Of Its Owner (autobyteus-314 SR-015, CRR-003)

Principle 10 (one owner per fact), Principle 1 (trace the real path through every runtime).

- **The design said (SR-009…SR-014):** the router's request ends `TURN_FAILED` when the input lifecycle reports `failed`, and `NO_ANSWER` when it reports `completed`.
- **What it missed:** "the turn failed" is owned by `AgentTurnFailures`, which knows every runtime's failure shape. The input lifecycle only knows the failures that come as a terminal `ERROR`. The native runtime fails a turn with a diagnostic error, an error answer and a normal completion, so its router failures were recorded as "no answer". A live run found it, not the design walk or the reviews.
- **The fix (SR-015):** the router reads the run's `TURN_FAILED` event, the owner's fact, for its carrying turn. The input lifecycle's own gap is a follow-up (FU-005).
- **Notice it by:** for each fact an outcome is mapped from, name the owner of that fact, not the nearest object that carries something like it. Check the mapping against every runtime's event shape.

### Case 60: A Type Declared With The Facts Instead Of With The Owner That Applies It (autobyteus-127, ARCH-REV-001 AR-002; autobyteus-940, ARCH-REV-001 AR-001)

Cited as Case 57 in autobyteus-127's records written before its merge (SR-004..SR-007, its architecture review records).

Principle 11 (dependency direction; list every planned edge).

- **The design said (SR-003):** Claude models declare image send limits; the type `ImageSendLimits` and the Claude value live in `llm/image-send-limits.ts`, beside the model facts. The new `llm/utils/image-fit/` folder applies them. The dependency table listed the main edges but left out `image-fitter → llm/image-send-limits` and the sanitizer's type edge to `llm/models.ts`.
- **What it missed:** the left-out edge made the new folder reach back up into `llm/`, which already sits in a depth-3 cyclic group of `autobyteus-ts`; the architecture reviewer ran the module-cycles checker on a simulation of the planned imports and the group grew from 9 to 10 members. Moving the type down to the folder that applies it: no finding.
- **The fix (SR-004):** the type lives in `llm/utils/image-fit/image-send-limits.ts`; the Claude value stays with the Claude rows; the sanitizer's model input is a structural type, so it needs no edge to `models.ts`; the design lists every planned import, type-only ones included, and names `pnpm check:module-cycles` as the check.
- **Notice it by:** when a new low-level folder needs a type, put the type in that folder and let the higher modules import it, not the other way round. List type-only imports in the dependency table: the cycle checker counts them.
- **Again in autobyteus-940 (AR-001), with a check instead of a type:** a new path check was put in `application-packages/utils/` and imported a limit from `installers/`, which closed `utils -> installers -> listing -> utils`. The fix: the check sits in `services/`, beside its only caller. A rule of one command is not a general helper. Run the checker with stub files that hold the planned imports before handing the design on.
- **Again in autobyteus-925 (AR-005), with a contract:** the terminal layer was to import the contract between a turn and its tools from `tools/`, which already exports `tools/terminal`. The fix: the terminal layer states what it needs itself, "this command can be moved" (`onMovable`), and only the tool on top knows the turn. The stub check was not run before the hand-over; the reviewer ran it.

### Case 61: A Version Offered That Nobody Had Run (autobyteus-882, SR-006)

Principle 1 (trace through the real dependency); see also Case 21.

- **The design said (SR-004):** the Agent Runtimes page offers **Switch to 2.0.25** for Grok, a new major version. "Agent runs on Grok 2.x" were listed as out of scope, with a follow-up.
- **What it missed:** offering a version says that AutoByteus works with it. No agent could start on Grok 2.x, because AutoByteus waited for a message that 2.x no longer sends. Every automated test passed: the fake Grok always sent that message. The release smoke check found it, after the merge.
- **The fix (SR-006, SR-007):** agents run on the real Grok 1.x and 2.x in a test before the merge, with a local server playing the model, so no account is needed. The readiness fact comes from AutoByteus's own tool server.
- **Notice it by:** when a change offers, installs or recommends another version of a dependency, walk the use cases on that version with the real program first. When "works with it" is out of scope, the offer is out of scope too. Ask of each fake: which real version says this, and is it the one we offer?

### Case 62: A Page That Said "Not Accepted" About A Network The Node Accepts (autobyteus-916 SR-007, CRR-001)

Principle 10 (one owner per fact); see also Case 59.

- **The design said (SR-004, SR-005):** the gateway's address list shows the local network when `NodeNetwork.localNetwork.allowed` is true, and otherwise says that the node does not accept it. The overlap check called this one owner, because admission reads the same stored answer.
- **What it missed:** admission accepts a local network in two ways: that stored answer, and `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS`. A node set up the second way was told that it refuses its own network. The architecture review agreed with the design; the code review found it by asking admission and the list the same question.
- **The fix (SR-007):** `NetworkAdmission` answers `acceptsNetworkOf(address)`, and the list asks it.
- **Notice it by:** when a page states what another owner decides, open that owner's decision and list every way it can say yes. Sharing one of its inputs is not sharing the decision. Ask the owner, or test both with the same case.

### Case 63: A Permission Check Written In Every Operation (autobyteus-782)

Principle 8 (one owner for coordination policy); see also Case 59.

- **The design said:** each owner-only GraphQL operation refuses phones itself, with one shared helper as its first line. Extensions, application packages, the listing, pairing and the private network did so. A later design, which passed review, added the line to 28 more operations.
- **What it missed:** the helper was shared, but the decision to call it was made again in every operation, and an operation without the line was open. A list of the forgotten ones closes today's gap and leaves the next one. The founder asked whether permissions by kind of client would be the better design.
- **The fix:** one list says what a phone may use, one check at the endpoint applies it to every operation, and what is not listed is closed. A test compares the list with what the phone page really sends.
- **Notice it by:** when a rule must hold for every operation, ask what happens to an operation nobody thought about. If the answer is "it is open", the rule belongs at the one entry they all pass, closed by default.

### Case 64: The User Chose A Row, And The Steps Behind It Chose Again (autobyteus-944, SR-001)

Principle 10 (one owner per fact).

- **The design said (autobyteus-661):** a node found on two networks is listed once, under the private network. The access code named one address, the private one first, and one-click Pair took the private network whenever both nodes were on it.
- **What it missed:** which network to use is the user's choice. He kept the private network on for his phone and wanted his two computers to pair over the local network, and no control let him. Listing the node twice would not have been enough: Control from the local row would still have connected at the code's private address, and Pair would have gone over the private network.
- **The fix:** each network lists what it finds. The access code names every address other computers reach, and each later step uses the address of the row or entry the user acted on, or refuses with the reason.
- **Notice it by:** when a screen shows an address or a network, follow it to the last step and check that no step picks another one. A "prefer X" rule below a choice the user can see is a second owner of that choice.
- **The first fix guessed (architecture review, SR-003):** the page took any private-looking address for "on this node's network", and read the owner's stored answer for "accepted" (Case 62 again). The desktop's list is shared by nodes in different places, so only the node of the window knows. It now answers both, once, for every control.

### Case 65: The Thread That Waits Is The Thread That Would Answer (autobyteus-834, ARCH-REV-001 AR-001)

Principles 2 (trace the real production path) and 19 (the design walk).

- **The design said:** a connected computer mounts a shared folder; each file call goes through the operating system to a local program, and from there over an encrypted stream that the node's main thread carries. Prototypes had measured it: git, big copies and lost connections all passed.
- **What it missed:** the node uses that folder too. It checks the workspace and starts agents in it with calls that block its main thread. Such a call waits for an answer that only the blocked thread could carry. Measured with a healthy storage computer: the whole node stood still for 62 to 125 s, at the first step of the feature's main use.
- **Why the tests missed it:** every test did its file work in another process (git, `dd`, scripts).
- **The fix adopted:** the stream runs in a child process of the node on both computers, and the extension contract gives a part no stream, only a connection it can end. The same calls take milliseconds, also when two computers use each other's folder at once.
- **How to notice it:** when a process provides something the operating system then offers to everybody (a mounted folder, a proxy, a DNS server, a socket), ask whether that same process, or a thread it blocks, is also a user of it. Then test it from inside that process, with its real calls.

### Case 66: Every Agent's Start Asked An Optional Extension (autobyteus-834, ARCH-REV-002 AR-009, AR-010)

Principles 2 (preserved behavior) and 19 (the design walk).

- **The design said:** core keeps no copy of which folders are shared; at each agent's start it asks the extension that provides them. Without an answer the start fails, because a wrong skill link in a shared folder breaks other computers.
- **What it missed:** core cannot tell an ordinary folder from a shared one without that answer. So while the extension was updated, or when it could not be loaded, no agent with a skill could start in any folder. And after a restart the node brings its agents back before any extension has started: in a shared folder they would have started in the empty place of a mount that comes later, and never seen its files.
- **Why the walk missed it:** each use case was walked with everything else running, never next to an update or a restart.
- **The fix adopted:** core keeps the names and paths of the shares itself (never their state), told by the extension at every change and every start. Only a start inside a share asks the extension, and it waits for the folder or says why it cannot start.
- **How to notice it:** when a path that everything uses gets a question to an optional part, ask what the answer "nobody there" does to the users who have nothing to do with that part. Walk it during that part's update, its failure and the node's start.

### Case 67: A Delay That Was Also A Lost Edit (autobyteus-834, ARCH-REV-007 AR-014)

Principle 19 (the design walk); see also Case 65.

- **The design said:** on a connected Mac another computer's change shows up to 3 s late, because the system's file client remembers files for that time. It stood under the tradeoffs as a delay, and two reviews and the tests took it as one.
- **What it missed:** a program does not only look at the old text, it writes with it. An editing tool reads the whole file, changes one line and saves the whole file. Within the 3 s it started from the old text, so its save removed the other computer's change, and nobody was told: 49 of 90 edits.
- **How it was found:** a refused git commit was about to be accepted as a limit because "nothing is lost". That had been tested with one way of committing. The reviewer tested the sentence itself, with other commands and with ordinary edits.
- **The fix adopted:** a file is asked about again at each open; folders are still remembered. The local program repeats an answer for 50 ms, because macOS otherwise asks at every small read.
- **How to notice it:** for every cache or delay ask what a program does next with the old value. If it writes something derived from it, the delay is a lost update. And before "nothing is lost" goes into a document, test it with each ordinary way of changing data, not with the one that raised the question.

### Case 68: One Seen-Set For Two Readers Of The Same Event (autobyteus-880 F-004, autobyteus-687)

Principle 10 (one owner per fact); see also Case 6.

- **The design said:** a Team member's usage event reaches the page on the member's own stream and on the Team's stream. The page adds it to the member's card or to the Team total, and one set of seen event IDs keeps a repeated event from being counted twice.
- **What it missed:** the two copies have different jobs. When the member's copy came first, the set called the Team's copy a repeat and dropped it: the Team total missed the call. In the other order the member's card stayed old. Behind it was a second owner: the page added up a total that the server also had.
- **The fix (autobyteus-687):** the page adds up nothing. Each agent's summary carries a revision, and the page keeps the higher one, so order and repeats do not matter. A Team's, Org's or host's total is the server's sum; the server says that it changed, and the page reads it.
- **Notice it by:** when a page adds up events, ask who else has the sum. When one event arrives on two paths, ask what each copy is for before removing one as a repeat. Prefer a value with a revision over a change that must be applied exactly once.

### Case 69: Proven In A Stand-In, Step By Step But Not To The End (autobyteus-834, CR-012 to CR-014)

Principle 19 (the design walk).

- **The design said:** when macOS refuses AutoByteus a mounted folder, its disk service can still unmount it, so Disconnect works. A small test app with the same refusal had proven that.
- **What it missed:** Disconnect does more than unmount. After it, macOS also refused to remove the empty folder and, for a while, to mount it again. The code forgot the connection only after the removal, so the user was left with "Connecting…" and no button. And the app ends an extension's streams before it stops the extension, an order the test app did not have.
- **Why the tests missed it:** the stand-in for macOS in the test suite refused exactly the one call the design knew about.
- **The fix adopted:** a connection is ended when its folder is unmounted; cleaning up is tried and may fail. Every state of a row has a button that ends it. The change was tried in the released, signed app, from the first press to the next start, before it was handed on.
- **How to notice it:** when a system refuses one call, assume that it refuses the neighbours of that call too, and walk the whole user action in the real program. In a clean-up with several steps, mark the step after which the user is done; nothing after it may keep him waiting.

### Case 70: Missing From A List Read As Stopped (autobyteus-69)

Principle 8 (no behavior by absence); see also Principle 10 (one owner per fact).

- **The design said:** after each read of the run list, the page brings its open runs in line with it: a run that is not listed as active has stopped, so its stream is closed and it reads Offline.
- **What it missed:** the list leaves runs out for other reasons: an application's runs are hidden by default, and only the newest six per agent and folder are read. Such a run went Offline a few seconds after it was opened, while it worked, and got no more messages.
- **How it grew:** the rule is older than the hiding of applications' runs (autobyteus-732). That change was right by itself, but nobody asked who read a meaning into a missing row. Teams, and runs opened from their delegator, each got an exception when it showed there.
- **The fix adopted:** the list decides only about the runs it holds. Any other open run is told by its own stream, which also reports its end.
- **How to notice it:** when a list gets a filter or a limit, look for every reader that acts on what is *not* in it. And when a rule gets its second exception, check the rule.

### Case 71: A Record Of How It Began, Read As What It Is (autobyteus-950)

Principle 10 (one owner per fact).

- **The design said (autobyteus-661):** a pairing record keeps whose node the other one is: `own` for a one-click pair of two nodes the app controls, `teammate` for a pair the other owner accepted. The Nodes page hid Open and Remove on a teammate's node.
- **What it missed:** the user can gain control afterwards. He paired his own second computer by request, then added it with its access code. The record still said `teammate`, so the computer he controlled had no Open and no Remove, and the two could not use shared folders.
- **The fix:** what the app may do follows control, not the record. When the page reads a node it controls, a record that says `teammate` is corrected on both nodes.
- **Notice it by:** for a stored fact, list every later event that can make it untrue, and in every order. Check that a button's rule asks its own question ("do I control it?"), not a similar one ("whose is it?").

### Case 72: "The Queue Is Right", Checked With One Message (autobyteus-925, ARCH-REV-001 AR-001)

Principle 19 (walk the design against its use cases), Principle 1 (trace the real path); see also Case 56.

- **The design said (SR-002):** the run's input queue is already right for all senders and stays as it is. The walk passed "several messages arrive while the command runs": the second is offered after the first was taken.
- **What it missed:** on the native runtime a dispatch stays open until the running turn takes the message. The second message was therefore offered just after the model request that took the first one. It waited for the whole answer, or for the next turn, though the requirement gives every message 6 seconds. The turn itself could take any number of messages; the limit was one step before it.
- **The fix (SR-003):** a message that waits inside a turn has its own state in the input admission and no longer blocks the next one.
- **Notice it by:** walk a use case that says "several" with two, at the same time, through every step, and write down when the second one passes each step. Compare that with the requirement's time. "One at a time" in a queue means one until what? Name the event that ends it on each runtime.

### Case 73: Dead Code Searched By Export Only (autobyteus-925, ARCH-REV-002 AR-006)

Principle 17 (no dead code).

- **The design said (SR-002, SR-003):** the removal plan named what the change itself makes unnecessary. Dead code that was already in the changed files was not listed; the first review searched the exports and found none.
- **What it missed:** four getters of changed classes that nothing in the product calls. One counted the state `queued`, right beside the new state, so the implementer would have had to decide what it counts although nobody asks.
- **The fix (SR-004):** every member and export of every changed file was searched. What is dead is in the removal plan. What only tests or a documented library entry point use is listed with the reason it stays.
- **Notice it by:** before handing a design on, search each class member and type field of the changed files, not only the exports. Unused-export checkers do not see them.

### Case 74: A Name Read As One Thing, From Recordings Of That Thing Only (autobyteus-925, IMP-DI1)

Principle 1 (trace the real path through the real dependency); see also Case 61.

- **The design said (SR-002 to SR-004):** Grok runs a message that missed its turn as prompt `remote-turn-<uuid>`, so a prompt with that name is such a message. It opens no turn and shows no note.
- **What it missed:** Grok announces every prompt it starts itself with that name, its own wake-ups too. Their real name comes only later. All probes for the rule had missed messages and no wake-up; one log of the same ticket and the committed recordings of autobyteus-882 showed the other kind. Three architecture reviews passed it. The replay tests of the existing behavior found it, 13 of 22.
- **The fix (SR-005):** the start says only what it can say, and the prompt's end, which carries the real name, decides. Seven cases were recorded on the real program first, both kinds mixed.
- **Notice it by:** when a rule reads a kind from a name, a prefix or a field of a dependency, ask who else gets that name. Search all recordings of the repository for it, and record the other kinds on purpose, before the rule goes into the design.

### Case 75: A User's Message Traced From The Server, Not From The Keyboard (autobyteus-925, SR-007)

Principle 5 (a spine starts at the initiating surface); see also Case 70.

- **The design said (SR-001 to SR-006):** "the user sends a message to a busy agent" starts at the run's queue on the server. The web app was left alone, because it "shows results as given".
- **What it missed:** the app had no way to send that message. While an agent works, its message box offered only Stop, and Enter stopped the agent. Five architecture reviews and the code review passed it; the first try in the real app found it. Behind the box, the state "sending" ended only with a change of status, which an agent that is already working does not send.
- **The fix (SR-010):** the spine starts at the Enter key. The box sends when there is something to send, and "sending" ends when the server has accepted the message.
- **Notice it by:** when an actor in a use case is the user, name the control he uses and open its code before the first node on the server. Then follow the control's own state back to "ready again" for the new situation, not only the message.

### Case 76: A Runtime Left Alone, And A New Way To Its Old Loss (autobyteus-925, SR-012)

Principle 19 (walk the use cases, also in combination).

- **The design said (SR-001 to SR-011):** a message to a busy Antigravity agent waits "as today, never lost", and the runtime stays unchanged. "Stop with a waiting message" was walked for the three runtimes the ticket changes.
- **What it missed:** on Antigravity, Stop ended the run object with the queue in it, and the waiting message was gone. It had always been so, but until then the message box could not send to a working agent. The ticket opened that door for every user, and a user who sees "Queued" presses Stop.
- **The fix (SR-012):** Stop ends the turn and the program, not the run. The run opens the conversation again for its next message, as other runtimes do.
- **Notice it by:** "as today" is a claim to check, not a reason to skip the walk. For each runtime that keeps the old path, walk what the user does next because of what he now sees. Ask of every queue whose object holds it, and which of the user's actions ends that object.

### Case 77: Every Token Was There, And The Number Beside Them Was Wrong (autobyteus-925, SR-015)

Principle 19 (walk the use cases, also in combination); see also Case 72.

- **The design said (SR-001 to SR-014):** a message joins Grok's running prompt. What the turn reports about its usage was not mentioned, because nothing in the ticket touched usage.
- **What it missed:** before, such a message was a prompt of its own, with a usage report of its own. Now it changes what the report of the running prompt stands for: Grok gives all tokens, but one model call too few. At first only a statistic was off. Then another ticket, merged meanwhile, began to choose the price step by tokens per call, and the shown cost doubled. Both sides passed their own reviews, and the merge was resolved right. The wrong number stood in a recording made before the design.
- **The fix (SR-015):** the program was run through 19 orders of answer, tool, message and Stop, with a model that shows the true number of calls. The order of the frames tells which call is missing, and the owner of Grok's usage adds it. The first version of that rule was still wrong for a stopped turn with a tool call (SR-016): the cases had each of the three, never all together.
- **Notice it by:** when a change moves work from one unit into another (prompt, turn, call), list what is reported per unit, such as usage, duration, price and result, and check each on a recording. After merging the base, ask of each number the other side has begun to read whether your change alters it.

### Case 78: One Extension's Tools In Every AutoByteus (autobyteus-60, extension-tools-and-skills)

Principle 10 (one owner per fact); ownership boundaries.

- **The design said:** AutoByteus offers the six desktop tools and asks the extension with the role `desktop-control` to do the work, because extensions could not offer tools. The tools' names, texts and limits, a role, a composition and journal lines went into AutoByteus.
- **What it missed:** the tools work only with that one extension, on one kind of Linux desktop. Every change of the extension would have needed an AutoByteus release, and every AutoByteus showed tools most users can never use. Two reviews checked the design against the roles that existed and did not ask who should own the tools.
- **How it was found:** the user saw the tools in his agent's list after the release and asked who had put them there.
- **The fix adopted:** the missing ability was built instead: an extension brings its own tools and skills, and an agent is configured with the extension.
- **How to notice it:** when the platform gets names, texts or limits that make sense only with one extension, application or service, the platform lacks a general ability. Build that, and leave the specifics with their owner.

### Case 79: A Frozen Contract Borrowed A Format That May Change (extension-tools-and-skills, AR-003; autobyteus-961, AR-002)

Principle 3 (data contract first); `DESIGN.md` rule 9.

- **The design said:** an extension declares its tools in "exactly the format of an application's `agentTools`", read by the applications' parser.
- **What it missed:** the two formats have different rules for growing. The extension contract is frozen and grows by optional fields that older nodes ignore. The applications' format is a clean cut, and its parser refuses every unknown field. One more optional field on a tool would have made the extension disappear from the list of older nodes, and a permitted change for applications could have made released extensions unreadable.
- **How it was found:** the architecture review read an extension description with one unknown field through the real parser.
- **The fix adopted:** the extension contract owns the form and says how it may grow; the code stays shared; a fixed description of that contract version in the tests fails when the shared code changes what it reads.
- **Again in autobyteus-961 (AR-002):** the contract of `ctx.computers` named its answers "as in `computer-calls.ts` today", an internal file, and said nothing of errors that are no refusal. The draft then gave the agent `ENOSPC` where it had read `COMPUTER_TOOL_FAILED`. The fix: the fields stand in the contract, and AutoByteus gives every error its code.
- **How to notice it:** when a contract reuses another's format or parser, compare how each may change, not only how they look today.

### Case 80: Not Loaded Read As Stopped By The User (autobyteus-959, CRR-002 CR-002)

Principle 19 (walk the use cases, also in other states); see also Case 70.

- **The design said:** after an account switch, agents that had stopped at the usage limit continue. They are looked for in every loaded run and every open delegated run; "a run the user stopped or archived is not loaded".
- **What it missed:** the sentence was read backwards. After a restart most runs are not loaded, though nobody stopped them, and an Org's agents never are. They were skipped without a word in the log. The design even claimed "also after a restart", but had checked only that a failure is continued once, not that it is found.
- **How it was found:** the API/E2E stage restarted the built server between the limit and the switch.
- **The fix adopted:** the runs come from the history lists, by the same rule that decides whether a run may be started. The prototype then showed a second gap: an Org's agent, started alone, worked while its Org's page said "stopped", so the Org is opened first.
- **How to notice it:** when a design looks for something among what is loaded or running, walk it once right after a restart, for each kind of run. Ask which record says the thing exists, and use that one.
- **Again in the same ticket (ARCH-REV-003 AR-005):** "stopped by the user" was then read from the run's history row. A Stop of one Team member is not in it, and a Stop of a whole Team or Org is wiped by the next message to any of its agents, so the switch started agents he had stopped. A Stop is now kept with the failed turn it ended. Before using a stored fact, ask who clears it and whether every way to do the thing writes it.

### Case 81: "Told Once" Checked With One Event Per Failure (autobyteus-97, AR-001)

Principle 19 (walk every use case); Principle 8 (no rule by assumption).

- **The design said:** a team tells an application each failure once. An error that ended a turn is a failure, and the reporter remembers the last turn it told.
- **What it missed:** one failed Codex turn arrives as two or three such errors. A usage-limit classification repeats an earlier turn's failure, sometimes after the next turn has failed too. One failure was told twice, and two were told four times.
- **How it was found:** the architecture review sent Codex's own notifications through the real converter. The designer's reproduction had sent one invented error per failure, so it passed.
- **The fix adopted:** the reporter remembers every told turn, as many as the source of the event can repeat.
- **How to notice it:** for a rule that says "once", list everything that can repeat the event and in which order, and test it with events made by the real source, not by hand. "The last one" as memory is enough only when nothing can come late.

### Case 82: A Field With Three Values Read As Two (autobyteus-97, CR-001)

Principle 8 (no required behavior by absence); Principle 14 (list who writes a field before giving it a new reader).

- **The design said:** an agent's error is a failure when its effect is `terminal`; any other error is one the runtime mends.
- **What it missed:** the effect has a third value, none. The two senders that name none report real failures: a program that died in the middle of a turn, and a message that could not be sent. The application would no longer have been told. A paused compaction, sent as a passing error, was lost in the same way.
- **How it was found:** the code review read every sender of the error and ran the two through their real code. The architecture review and the tests had confirmed the row as written; one test even asserted it.
- **The fix adopted:** only the value that says "the turn goes on" means mended. No value counts as a failure, so a sender that forgets it is told, not lost.
- **How to notice it:** a rule that ends in "any other". List the field's values, "none" included, and for each its senders and what happens after it. When something was reported for every case before, list the cases that will no longer be reported, and decide each.

### Case 83: A Known Failure Left Out On A Path That Was Only Read (autobyteus-97, AR-003)

Principle 19 (walk every use case); Principle 8 (no rule by assumption).

- **The design said:** when an agent's turn stops on an internal error, the application need not be told. The runtime calls it "recovered", the agent is idle, and its tools work.
- **What it missed:** the runtime had recovered the agent, not the turn. It sent the error as one the turn survives, and nothing said that the turn was over. The server read "working" for good and held back the next message. The application would have waited for a run that never answers.
- **How it was found:** the architecture review made the error happen in the real agent and then sent a second message.
- **The fix adopted:** the sender names the error as the end of the turn. The existing way of a failed turn then does the rest, for a team and a single agent.
- **How to notice it:** a decision to leave out something that was reported before. Run that case, with the step after it, before deciding. When a consumer needs a rule for one error code, look first whether the sender names the error wrongly.

### Case 84: Whose Agent Is It, Asked Of The Definition (autobyteus-961, AR-001)

Principle 10 (one owner per fact: the ownership overlap check).

- **The design said:** an application's agent gets only the Computer Engine's tools and skill. The tools asked the run whether an application started it. The skills asked the agent's definition whether an application owns it.
- **What it missed:** an application also runs members of its own team and the user's own agents, and their definitions do not say so. Those agents would have got the skill of another extension without its tools. The overlap check listed who decides which extensions serve applications, but not who decides that an agent is an application's.
- **How it was found:** the architecture review listed the forms an application's agent has and read each form's definition.
- **The fix adopted:** the run answers for both, by the rule that already existed (`profileKindOf`). The skill lookup takes the answer as a required argument, and every caller is named with what it passes.
- **How to notice it:** when a rule is about a run but the code at hand holds only a definition, list every way such a run can start, and ask whether the definition tells them apart.

### Case 85: The Team's Text Was Read Once For Agents That Start Many Times (autobyteus-87, SR-004)

Cited as Case 80 and then as Case 84 in autobyteus-87's records (renumbered at each merge of the base: autobyteus-959's Case 80 and autobyteus-961's Case 84 were merged first).

Principle 10 (one owner per fact); `DESIGN.md`: remove before adding caches.

- **The design said:** the member context builder keeps each team's instruction, so it is read once; a member's handle builds its context once and uses it at every start.
- **What it missed:** the definition can change while the server runs, and a member starts more than once in one handle. The builder's copy was never cleared, so an updated application's new conversations got the new agent text and members, and the old team text, until AutoByteus restarted. Clearing it would have left the second copy in the handle.
- **How it was found:** an application was updated in a running server and an agent did not follow its team's new text.
- **The fix adopted:** neither holds the text. The handle holds a function and calls it at each start; the definition service, which already holds the current definition, is the only holder.
- **How to notice it:** for each value given to an object when it is made, ask what else can happen to the object later (a stop and a start) and whether the value may have changed by then. For a cache, ask who clears it, and whether its source was slow at all.

### Case 86: A Public List Changed Its Meaning, And Only The Server's Readers Were Searched (autobyteus-87, CR-003)

Cited as Case 85 in autobyteus-87's records before the merge of autobyteus-961.

Principle 19 (walk every use case); Principle 10 (one owner per fact).

- **The design said:** an application's binding lists the team's current members. The runs of those that left are kept apart, as IDs, for the server's own readers; the public binding does not show them.
- **What it missed:** the list is public. Applications look up in it whose file an event is about, and the developer guide tells them to. A member replaced while it works still finishes its turn; its file reached the application, which did not know the run and refused it.
- **How it was found:** the implementer followed such a member's last step into a sample application.
- **The fix adopted:** the binding also lists the members that left, with their addresses, and one function finds a run's member in both lists.
- **How to notice it:** when a field that crosses a boundary keeps its name and changes its meaning, search its readers on the other side too: sample applications, SDK helpers and the documentation. Then ask what each reader does with an entry that is no longer there.

### Case 87: A Tool's Answer Grew, And The Built-In Agent That Calls It Was Not A Reader (autobyteus-979, AR-002, AR-004)

Principle 19 (walk every use case); the data contract's readers.

- **The design said:** nobody but the asking agent sees the new account fields, because the report's other readers get another type.
- **What it missed:** the readers were searched in code. The built-in Model Router calls the same tool because its skill's text tells it to, and the work journal prints every tool's answer. Each automatic launch would have read all accounts and got their emails.
- **How it was found:** the architecture review searched the tool's name in texts and templates too.
- **The fix adopted:** only an agent that also has the switch tool gets the accounts; the journal is named as a reader and has its line.
- **How to notice it:** when a tool's answer changes, search its name in skills, prompts and built-in agents, not only the function in code. Every platform tool's answer is also read by the work journal.

### Case 88: The Kind Of A Failure Was Asked Before Anybody Knew It (autobyteus-979, CR-001)

Principle 19 (walk every use case, on every kind).

- **The design said:** an agent that asked for an account switch and then reaches the old account's limit is stopped, and the existing search finds its failed turn by its kind, "usage limit".
- **What it missed:** only one of four runtimes names the kind with the error. For the others the platform reads the limits afterwards, up to 18 seconds, and gives the answer to a live run only. The stop came first, so the kind was never known and the agent stayed stopped. The walk and the test used the runtime that names it at once.
- **How it was found:** the code review ran the same case on a stand-in Claude, with a control that switched eight seconds later.
- **The fix adopted:** the rule asks what is known at that moment and what matters: this agent's turn failed. No wait and no new signal.
- **How to notice it:** when a step reads a classification, ask for each runtime who writes it and when. If one of them writes it later, either the step can do without it, or it needs the writer's signal.

### Case 89: The Order Held For The First Run, And The Button Runs It Again (autobyteus-978, ARCH-REV-001 AR-003)

Principle 19 (walk every use case); Principle 1 (list the entry forms).

- **The design said:** a new data migration moves application runs into another folder. Every earlier migration that reads run folders is its prerequisite, so none of them can meet a moved run.
- **What it missed:** prerequisites order the first run only. Settings lets the user run a migration again when it finished with warnings. Two old ones write the history list again from the folders they find, so the moved runs would have disappeared from it.
- **How it was found:** the architecture review read the runner's rule for Retry. Checking the others, the designer found a third one that already empties the list today, with no move at all (Task autobyteus-982).
- **The fix adopted:** the two old migrations also look in the new place before they drop a row. Every earlier migration that can be run again is listed with what its second run does. Before the merge, autobyteus-204 removed those migrations, and this repair went with them.
- **How to notice it:** "cannot happen, because it runs before". Ask who can start it again: a Retry button, a restart after a failure, a support command. An old migration that writes a whole list from what it recognizes is the dangerous kind.

### Case 90: Composed Again At Each Start Was Not Received At Each Start (autobyteus-978, CRR-003 CR-003)

Principle 1 (walk each supported scenario to its end), applied to **what a model is told** when a conversation goes on.

- **The design said:** a moved run is told its application's folders, because its instructions are composed again at each start. The walk "resume on each runtime" passed.
- **What happens:** AutoByteus passes the new instructions, and Claude Code shows the model the ones it recorded at the conversation's first request, until it compacts. DeepSeek Harness shows both. Only a run of the real program against a scripted model showed it.
- **The decision:** accepted and written down per runtime, for conversations begun before the update. Turning the recording off costs the prompt cache and the model's earlier thinking; telling a change in the conversation is the better way, and belongs to every change of an agent's instructions, not to one move.
- **Notice it by:** "the prompt is composed at each start". Ask for each runtime what the model is sent on a resumed conversation, and read that request.

### Case 91: A Switch With Its Own Rules Beside The Platform's (autobyteus-98, SR-014 and SR-016)

`DESIGN.md`: start simple; Principle 7 (search for an existing owner first).

- **The design said:** when an application's saved model changes, a working agent finishes first and then switches; a new runtime that does not start is replaced by the old one again; a switch that could not be done is stored and tried again later.
- **What it missed:** AutoByteus already had a way to switch an agent: stop, update, hand over. The three rules were the designer's own. Only the first had been put to the user, as a choice, without saying how the platform does it. They brought a table, timers, a new lifecycle signal, questions to Codex every 2 seconds and a second path for each failure, and round after round of review found another case in them.
- **How it was found:** the user asked what "a busy agent finishes first" means, and then what the main application does in each case.
- **The fix adopted:** the platform's way, with the one thing that was missing: a notice, so that an agent stopped at its work goes on by itself. The standard is now written down in `autobyteus-server-ts/docs/design/runtime_switch.md`.
- **How to notice it:** before designing what a feature does when something is busy, refused or fails, write down what the platform does today in that case. A difference from it needs the user's word, asked with the platform's behavior beside it. When reviews keep finding cases in one mechanism, ask who wanted the mechanism.

### Case 92: Walked On The First Look, Used On Every Look (autobyteus-996, ARCH-REV-001 AR-001, AR-002)

Principle 19 (walk every use case); Principle 1 (list the entry forms).

- **The design said:** the phone's Computers opens the node's desktop at once when the list is empty, and Open on a card shows the computer or the list, by the computer's state. "While the list loads" it shows a checking text.
- **What it missed:** both rules also ran on the way back and on the second look. ← from the desktop's viewer after a page restore came to the empty list, which opened the viewer again, so the conversation could not be reached. The store says `loading` only until its first answer ever, so from the second look on the rules decided from the list of the last look.
- **How it was found:** the architecture review built the two tables on the real store and navigation and ran them.
- **The fix adopted:** the redirect belongs to the arrival and is decided once. The store says when the answer it shows was asked for, and the screen decides only from one asked for since he arrived. ← from the desktop's viewer with nothing below it goes to the conversation.
- **How to notice it:** a screen that sends the user on by itself. Walk it by arriving, by coming back, and after a restore with nothing below it. When it decides from a shared store, ask how old the answer is on the second look: an old list that is harmless as a picture is not harmless as a decision.

### Case 93: Read Earlier, And Never Again (autobyteus-1001, ARCH-REV-001 AR-001, ARCH-REV-002 AR-005)

Principle 19 (walk every use case, those that only pass through too).

- **The design said:** a window reads the list of applications as soon as its node answers, so that their names are right on the first screen.
- **What it missed:** the list was read once, by the first application that ran, and so it always held that one. Read earlier, it no longer held an application the user installed and entered in another window of the same node, and that one's row in the sidebar was missing.
- **How it was found:** the architecture review ran the real store, host and rows with the new trigger.
- **The first fix missed the failure:** one watch read an unfetched list and another a fetched one. After a failed read neither fired again, while the old one had tried again with every application that ran.
- **The fix adopted:** the list is read early, and at each change of the running or shown applications it does not hold, whether or not it was ever read.
- **How to notice it:** when a read moves to an earlier moment, ask what its old moment guaranteed, and who tells the window about anything that comes afterwards, and what tries again when the read fails.

### Case 94: Opening Asked What Only A Start Needs (autobyteus-68)

Cited as Case 92 in autobyteus-68's records.

Principle 3 (one meaning per field), `DESIGN.md`: remove unnecessary work before adding caches.

- **The design said:** an application's `readiness` says whether it can run: its package is valid, the saved choice is valid, and this computer's agent runtimes are there, signed in and offer the models. Everything that needed one of the three read the one field.
- **What it missed:** opening an application needs only the first two. The third asked the runtime again for every agent, at every opening, for every row of the phone's list, and at every start of AutoByteus, where nobody used the answer. With a runtime that did not answer, the application was replaced by "isn't set up yet" and what it had saved could not be read.
- **How it was found:** the user asked why the sign-in is checked every time.
- **The first repair, and why it was dropped:** two fields, with each runtime's answer kept on the node, renewed, shared and marked outdated. Three design rounds went into who asks, who ends a question and when an answer is too old. Then the user asked why it has to be checked at all: the agent says it is not signed in, in the chat and in the agents area.
- **The fix adopted:** no check. `readiness` is what is saved. Whether a runtime can run the agent, the agent's start and its turn say, as for every other agent. This was measured with the check taken out before it was decided.
- **How to notice it:** a yes/no field that is computed from a file and from another program. List its readers and write beside each which part it needs. Then ask for each reader what the person sees when the other program does not answer. And before keeping a slow check's answer, take the check out and look at what happens without it.

### Case 95: The Cause Was Guessed From Its Effects (autobyteus-1002, CRR-001 CR-1 and CR-2)

Cited as Case 92 in autobyteus-1002's records.

Principle 8 (behavior by absence), and a check that could not see the failure.

- **The design said:** a picture that arrives late makes the chat's content taller, so whenever the content grows and the chat was at its latest message, scroll to the bottom; and only a scroll upward means that the reader left.
- **What it missed:** a section that a person opens makes the content taller too. Tapping "Thinking" threw them to the bottom. And on the iPhone, a picture above the reader pushed their line 660 px off the screen, because nobody held it.
- **Why the check passed:** it ran in both browsers, but its pictures were below the reader, and it measured `scrollTop`, which does not change when the text moves.
- **How it was found:** API/E2E tapped what a person taps, and measured where the line stood on the screen.
- **The fix adopted:** our own code puts the picture in, so it knows. The picture is loaded first; then measuring, putting in and correcting are one step. The old follow rule came back unchanged. A real finger on an iOS simulator then showed that iOS drops a correction made under a finger, so such a picture waits until the page is still.
- **Then once more (CR-3):** the waiting relied on the chat's old "a finger is on it" flag. A touch reports its end to the element it began on. While the agent writes, that element is replaced, so the chat never heard the finger lift, and the picture stayed away until the next touch. The flag had always been able to stick; nothing had waited for it before. The chat now listens at the touched element itself. Before you wait for an existing fact, ask when it is wrong, and what that will cost now.
- **How to notice it:** a rule that watches a general signal (height, scroll, focus) to learn about one event of our own. Ask what else causes that signal, and whether the code that causes the event can say so. For a display, measure what the person sees, not the number the code writes.

### Case 96: Asleep Was Read As Ended (autobyteus-927, ARCH-REV-001 AR-006, ARCH-REV-002 AR-010)

Principles 3 (one meaning per field) and 19 (walk every use case, those that only pass through too).

- **The design said:** a temporary test server goes when "the run that started it has ended", checked every minute, twice in a row, because a change of account restarts a run.
- **What it missed:** nothing said which fact means "ended". The nearest one, "no live run", is also true for a delegated agent that sleeps after 10 quiet minutes and wakes with the next message. Its test server would have been deleted with the results in it. Checking twice helps against a restart of seconds, not against a sleep.
- **How it was found:** the architecture review asked for the exact field and walked a delegated builder.
- **The fix adopted:** "ended" is what the run history records (`terminatedAt`, `archivedAt`, or the record is gone) for the root that the calling agent runs in. Stop, delete and archive write it; an idle shutdown and a change of account do not. A sleeping owner falls under the rule for unused servers.
- **The first fix made a second owner:** it read the three history catalogs itself. `RootHistory.stateOf` already gave this answer, for restarts and for changes of account. After you find which fact decides, search for who already reads it.
- **How to notice it:** "when the run has ended" in a design. Name the stored field, list who writes it, and walk each reason why a run is not live: idle shutdown, change of account, change of model, one member of a Team stopped, restart of the app. "Not live" is a state of the process; "ended" is a decision of the user.

### Case 97: One Short Trial Became A Rule For Every File (autobyteus-927, API-22, CR-004, AR-015)

A premise that was tried, but too narrowly. Principle 19 (walk the use case as it really happens).

- **The design said:** every file of a test chat has the chat's ID in its name, so deleting by that ID removes all of it.
- **What it missed:** the trial was one short answer per runtime. An agent that prints a long log or starts a server makes Grok and Claude save that output too, partly under a name without the ID, and Claude not even in the home. Both stayed on the user's computer after the test.
- **Why the checks passed:** the probe looked in the folders the design already knew. The first exception (Grok's list of prompts) was handled as one more file instead of a doubt about the rule.
- **How it was found:** API/E2E let the tested agent do what real ones do, then searched for the text itself, not for file names.
- **The first two corrections made it worse:** a private home for one vendor's program with 20 copied or linked settings, then longer lists of folders. Each review found the next gap, because the design tried to control what four other programs save.
- **The fix adopted:** the user asked for clean code and no logic for what we do not control. Asked once more, he let the deleting of the chats go too: the app never deletes a runtime's chat elsewhere, so tests had been the only special case. In the end the app deletes nothing in those folders and says so.
- **How to notice it:** "all files of X are named Y", or "nothing stays", about a program that is not ours. Make it do the largest normal thing and search the whole computer area for its text before promising anything. If something stays, first ask what harm it does and whether the promise is needed, and only then how to remove it.

### Case 98: One Number For Two Questions (autobyteus-884, autobyteus-1037)

Principle 3 (one meaning per field).

- **The design said:** the image's system part changed for Grok, so its level rose from 3 to 4. Users could recreate their containers.
- **What it missed:** the same number told every installed node that the new server needed level 4. It ran on level 3, and Windows could not replace its Linux.
- **Why the checks passed:** the change followed the rule exactly. Tests got past the refusal by setting the level file to 4.
- **How it was found:** the user asked, “The OS is the OS, right? The server package is server package. Why do we need to reinstall the complete OS?”
- **The fix:** separate what the image provides from what the package needs. Before signing, start each package on the oldest stable image of the needed level, with that image's unchanged level and starter.
- **How to notice it:** a rule raises a requirement because a file changed, or a test overrides a refusal. Ask who is refused by it, and whether the refusal is true.

### Case 99: Three Of Four Senders Threw (autobyteus-1016, ARCH-REV-001 AR-001, AR-002)

Cited as Case 98 in autobyteus-1016’s pre-merge records.

Principles 3 (one meaning per answer) and 19 (walk every way back, for each owner on the way).

- **The design said:** a new card in the chat sends his answer through the existing senders; when the node refuses it, the error is thrown to the card, which keeps his answers and says why.
- **What it missed:** there are four senders, one per kind of run. Three reject a refused message. The one for a single agent, the most used, resolves, because its refusal is shown elsewhere: another file turns the message into a failed row. The card would have taken "resolved" for "delivered" and closed, with the request still open on the node.
- **Why it looked right:** the design had read the function that handles failures and all four callers, but only the failures that reach that function. The way back stood in one sentence for "the sender", not in a row per sender.
- **The fix adopted:** the way back is a table with one row per sender: taken, refused, and the same from the card. `send` answers "delivered" or "not delivered" for every message, and who shows a failure follows from where the message came from.
- **How to notice it:** "the error is thrown to the caller" about more than one implementation of an interface. Open each and look for the case where a failure resolves, and search who else reads the same answer of the server.

### Case 100: A Mark Without Its Row (autobyteus-54 SR-006 and SR-007, ARCH-REV-001 and 002)

Cited as Case 99 in autobyteus-1016’s pre-merge records.

Principle 10 (one owner per fact), Principle 19 (walk every use case); see also Case 62.

- **The design said (SR-005):** a mark on the reduced side panel is lit while any agent waits for the user. A request ends by the user's message, a delete or a closed Task, and the node tells application runs apart with a field of its own.
- **What it missed:** other owners also take a run out of the user's list: archiving, a Task closed by another node, the rule for application runs, and a change of the Team's definition. Each left a mark with no row behind it. The requirement named archiving, but the design walk checked only the cases the design had written down.
- **The fix (SR-006):** the mark outside the list is lit only when a listed run is marked. The run list stays the one owner of what the user sees. The node hides only what would mark a row above that is still listed.
- **What the fix missed:** the list in memory is not the list on screen. It is not read while it is hidden, and its older runs are folded away or not read at all. A waiting agent does nothing, so it is the first to go there.
- **The second fix (SR-007):** a waiting run is always read and shown, and the list stays fresh while anything waits.
- **Notice it by:** when something points to a row, ask who can take that row away, whether it is among the rows on screen, and how old the list may be. Derive the pointer from the list instead of repeating its rules. In the walk, take every noun of the requirement, not the design's own list.

### Case 101: The Row Went, The Open Chat Stayed (autobyteus-1016, API-F-001, CR-005)

Cited as Case 100 in autobyteus-1016’s pre-merge records.

Principle 19 (walk every use case to its end, on every screen that shows it); see also Case 100.

- **The design said:** archiving a run keeps an agent's open request. "The row goes, and strip and way back look only at listed runs."
- **What it missed:** the request is also shown in the chat itself, and a chat can be open on another device. There the form stayed, and sending it would have started a run that he had put away.
- **Why it looked right:** Case 100 had taught to derive marks from the list. The walk asked only what happens to the marks, although the criterion said "the marks and the form".
- **How it was found:** a test with two devices, the phone in the chat while the computer archived the run. Delete closed the form in 2 ms, archive not in 20 s.
- **The fix adopted:** the act ends the request. Every archive and delete passes one guard, so that guard tells which runs were put away, the runs below an archived one included. The same question about each way out of the list found one more: a Task closed by another node.
- **How to notice it:** for a thing shown in several places, list the places (row, badge, open chat, another device, another agent's tool) and walk each way it ends through every one of them. When two similar acts, such as archive and delete, take different paths, ask why.

### Case 102: A Small Question To A Large Store (autobyteus-927, ARCH-REV-007 AR-019, AR-020)

Principle 11 (dependency direction); see also Case 3.

- **The design said:** a new store answers "does this run belong to the page?" from the flag in the run's history row. The tab row asks the page's store whether the page is open.
- **What it missed:** nobody was named who gives the flag to the first store. Asking the store of the rows would have closed an import circle, because that store builds its lists with the answer. A second read, the one of a single folder, also writes rows and was not in the plan. The second store also held the page's draft, so the tabs of every run view would have imported the draft and run code.
- **Why it looked right:** each store had a clear owner and a short sentence. The table of dependencies said who may ask the new stores, not how they come to their answer.
- **How it was found:** the reviewer put the planned imports into empty files and ran the check for import circles. Six more files were in the circle.
- **The fix adopted:** the reads tell the first store, right after they write the rows; it imports no other store. The state "page open" has a store of its own with one writer.
- **How to notice it:** for each new store, write down who asks it and also who tells it, with every writer of that fact. When low, widely used code asks one small question, look at everything the asked file imports. Trying the planned imports with stub files takes a few minutes.

### Case 103: "Both At Once Is Rare", And Nobody Counted (autobyteus-324 DEC-006, autobyteus-1070)

Principle 1 (approved behavior and production reality); see also Case 5.

- **The design said:** a message carries at most one platform notice. When a tool notice and a skill notice wait together, the second goes with the next message, because "both pending at once is rare".
- **What it missed:** both are found at one moment, when a stopped run starts again. After a few days off, both have usually changed. And "the next message" may never come: a team member gets one handoff and then works alone. The notice that wakes a run after an update could carry nothing else at all.
- **Why it looked right:** each notice alone was proven, and the limit kept an existing contract unchanged.
- **How it was found:** the user saw the skill update 47 minutes after his team had started. The stored runs had 29 such cases in two months.
- **The fix adopted:** every waiting notice goes with the next input, and a notice that is itself the input carries the others.
- **How to notice it:** "rare", "the other waits", "with the next one". Count it in the real records, ask what moment produces both, and ask what happens when there is no next one.

### Case 104: The Payer Was Stored As The Secret (autobyteus-779, autobyteus-687, autobyteus-937 SR-010 and SR-011)

Principle 3 (data contract first), Principle 9 (one word, one meaning).

- **The design said:** a saved key has an ID, a label and a value. Usage names the key that paid, and a spend limit belongs to the key.
- **What it missed:** two things with two lifetimes were one record. The account at the provider pays and stays; the secret expires and is exchanged. Removing an expired key would have ended the budget and the spending of the account.
- **Why it looked right:** exchanging a key kept the ID, and every walk used that path. Nobody walked "remove the key, and enter a new one next week".
- **How it was found:** the user asked what happens to the budget when he removes a key and adds another.
- **The fix adopted:** the organization has the lasting ID; its key is a part of it that can be missing. Usage and budgets refer to the organization.
- **How to notice it:** ask for each record what ends it, and whether everything that refers to it should end then too. Compare with how the outside world models it: at the providers the money was never the key's.

### Case 105: A Gate In Front Of The Owner Took Its Reason Away (autobyteus-1097 SR-016, ARCH-REV-001 AR-001)

Principle 10 (one owner per fact), Principle 19 (walk every use case); see also Case 62.

- **The design said:** a call without a key is refused by the keyrings, and the message names the provider, the organization and what to do. Gemini's setup was listed as "left alone".
- **What it missed:** the Gemini setup also asks whether the key is there, before the keyrings are asked, and answers only "unconfigured". The new reason never reached a Gemini user.
- **Why it looked right:** the walk used Anthropic, where nothing stands before the keyrings. The list of readers said that no key means "missing", which was true and not the point.
- **How it was found:** the reviewer walked the same case with every kind of provider.
- **The fix adopted:** the setup says which way is chosen; only the key's owner says whether there is a key.
- **How to notice it:** when a refusal gets a better reason, search for everything that reads the same state earlier on the path, and walk one case for each kind of caller.
