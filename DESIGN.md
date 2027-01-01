# Solution Design Best Practices

Read this before proposing or revising a solution, architecture, or refactor in
this repository. It complements [TESTING.md](TESTING.md): this file guides what
we design and why; the testing guide governs how we verify it.

**Design the smallest solution that satisfies supported product behavior and
real correctness/security obligations. Preserve guarantees, not accidental
implementation machinery.**

This guide does not approve new product behavior, replace the team's design
workflow, or authorize removing safeguards. Keep evidence, user-approved
requirements, and technical decisions distinct.

## Mandatory Design Rules

These rules apply to design and technical review. The sections below explain
how to apply them; they do not replace user-approved product requirements.

1. **Start with supported behavior.** Establish the normal path and required
   contracts before adding edge-case branches. Additional guards or layers need
   an independently supported product, security, integrity, or operational need.
   Do not front-load speculative performance or concurrency machinery.
2. **Do not couple fresh UUID allocation to historical collision scans.** Normal
   new-Org Agent identity generation must not read saved execution trees merely
   to prove each freshly generated UUID is unused. This does not govern resume,
   import, externally supplied identity, or unrelated admission checks.
3. **Justify critical-path dependencies and global work.** Selected-runtime
   verification must not wait for unrelated discovery. A new-row update must not
   trigger avoidable repeated full-history transfer and whole-workspace equality
   work. Legitimate initial loading/resynchronization is a distinct operation.
4. **Preserve guarantees, not machinery.** Keep required validation, security,
   data continuity, hierarchy, and concurrent-update freshness. Do not defend an
   existing mechanism solely because it was previously labeled “safety.”
5. **Remove unnecessary work before adding complexity.** Prefer deletion or a
   bounded change to the existing owner over speculative frameworks or caches.
   New owners/state must have concrete responsibilities and lifecycle semantics.
6. **Prove the result honestly.** Follow [TESTING.md](TESTING.md) and verify working
   user-visible functionality first. Add profiling/scaling/work-count evidence
   when performance is a demonstrated problem or an explicit requirement, not
   as a speculative optimization program. Retain failure/environment limits;
   an API timing does not prove UI readiness, and a pre-change installed binary
   does not validate changed source.
7. **Contain bad data to its own run.** When one run's saved data is broken or
   in a shape current code no longer reads, the app keeps starting and working,
   and every other run stays unaffected. Only that run is left out, or reports
   that its data cannot be read. Record it with a logged warning that names the
   run and the reason, and never change or delete the data, so it can still be
   recovered. Put this containment at the boundary of one run: a startup
   admission check, or a lookup or scan across many runs that skips the
   unreadable run. It is not permission to swallow errors inside normal work.
   Historical data must never lock users out (see the
   [Data Migration Guideline](autobyteus-server-ts/docs/design/data_migration_guideline.md)).
8. **No version numbers in the names of current code.** Current files, types,
   functions and constants describe the one current shape, so they carry no
   `V1`/`V2`/`v3` (for example `team-communication-store.ts`, not
   `team-communication-v1-store.ts`). A version in a current name implies several
   shapes living side by side, which current code forbids, and it goes stale when
   the shape changes. Old shapes live only inside migrations: name a frozen copy
   after the migration that owns it or the period it comes from (for example
   `released-node-identity-file.ts`), not after an invented shape
   number. Product or external names that contain a number (a model name, an
   external API version) are not schema versions.
10. **Stored names stay in sync with the code.** Code and stored data use the
   same name for the same thing. When a rename removes a wrong or second meaning
   (see the domain vocabulary below), the stored name is renamed too: field
   names, file names and keys, through a sealed migration (the
   [Data Migration Guideline](autobyteus-server-ts/docs/design/data_migration_guideline.md)).
   Never keep an old stored name behind a permanent mapping in current code: a
   mapping is a second name for the same concept, and the code and the data
   drift apart with every rename. Stored *values* (an ID, a folder named after an
   ID) are not names and stay as they are. A rename that changes no meaning (pure
   style) is not done on stored data.
9. **No compatibility between different software versions.** The desktop app, its
   web UI, its embedded server and any server node the user connects are built
   from one release and are expected to run the same version. When one of them
   is older or newer than another (an old desktop app against an updated server
   node, or an updated desktop app against an old server node), updating is the
   user's responsibility; making it work is not ours. Do not design for that case:
   no version checks or negotiation, no old and new APIs side by side, no fallback
   for a client or server that does not know a new route or field. Change
   contracts between them as a clean cut. Reviewers do not raise a mismatched
   version as a finding, risk or open question. This is about running software,
   not saved data: data written by an older version must still be read, as rule 7
   and the Data Migration Guideline require.

   **The one exception: the node-update contracts.** A Docker node's in-place
   update has a newer desktop or release meet an older node, so these four
   contracts are frozen across versions (the user's decision for
   autobyteus-305):
   - **C1**, the node's `/rest/node-update` REST surface (status and update
     request);
   - **C2**, the starter's socket API and its host command
     `node /opt/autobyteus/starter/cli.mjs` (arguments, one-line JSON output,
     exit codes);
   - **C3**, the server package description, its signature and the package's
     own `server-package.json`;
   - **C4**, how the starter starts a server package:
     `node dist/app.js --host --port --data-dir`, `AUTOBYTEUS_STARTER_SOCKET`
     in its environment, SIGTERM to stop it, `GET /rest/health` when it
     listens.

   They grow only by optional fields and new codes; nothing is renamed or
   removed. A client shows the `message` of a code it does not know.

   **The second exception: the extension contract** (the founder's decision
   DEC-012, autobyteus-516). Extensions are released separately from the app, so
   what an extension builds on is frozen across versions: its description file
   `extension.json`, the package layout (and what its page may load), the signed
   catalog, the server part's interface, and the page bridge (parts 1–5 of
   `autobyteus-server-ts/docs/modules/extensions.md`). It grows only by optional
   fields; `contractVersion` changes only for a change an older AutoByteus cannot
   handle, and an AutoByteus shows an extension that needs a newer contract as
   "Needs a newer AutoByteus". The node's own extension API (GraphQL, the action
   and page routes, `state.json`) is one release with the app and stays a clean
   cut.

   **The third exception: the devkit's engine entry and local install request** (Ryan's decision DEC-007,
   autobyteus-45). The application SDKs and the devkit are published to npm
   separately from the app, and the devkit runs the AutoByteus engine of the
   developer's installed AutoByteus in a separate process. What the devkit's
   runner relies on stays stable across versions: the server's main entry
   `dist/index.js` exports `validateStandaloneApplicationPackage` and
   `startStandaloneApplicationHost` with their inputs and the `{ url, close }`
   they return, and `configureStandaloneApplication` with the change list it
   takes and the result it returns, as
   `autobyteus-server-ts/docs/modules/applications.md` writes them
   (autobyteus-39); only those fields are frozen, and the manifest declarations
   behind them stay part of the package format's clean cut; the server's place in an installation (`resources/server`),
   starting the installation's executable in Node mode (`ELECTRON_RUN_AS_NODE=1`),
   and the version in `resources/app.asar/package.json`. The same rule covers the
   local install request (`application-sdk-contracts`, `local-application-install.ts`):
   the socket path, request name, folder and answer. It grows only by
   optional fields; nothing is renamed or removed. When a refactor needed for the
   right architecture must break it, the break is deliberate: a new major version
   of the devkit with a raised minimum AutoByteus version, which the devkit
   enforces with a message to update; never a silent break. The application
   package format itself (manifest, backend bundle and SDK contract versions)
   stays a clean cut.
   Since autobyteus-792 the Windows app carries no engine for the devkit: AutoByteus runs in its own Linux.

   **The fourth exception: the application listing contract** (autobyteus-46).
   Listed applications are released from their own repositories, separately from
   the app, so the signed listing file `applications-listing.json` (its entry
   fields and the meaning of `requires`) and the application package file it
   points at (a `.tar.gz` holding one `applications/<id>/` folder, and plain
   files at its root such as a README) are frozen across versions
   (`autobyteus-server-ts/docs/modules/application_listing.md`).
   They grow only by optional fields; a reader ignores fields it does not know,
   and an entry whose `requires` names a key or value this AutoByteus does not
   support shows as "Needs a newer AutoByteus". The node's own API for the
   listing (GraphQL, `registry.json`) is one release
   with the app and stays a clean cut.

   Every other contract stays a clean cut.
11. **Tests follow the code; they never hold it back.** Production code keeps no
   method, field, parameter, branch or value that only tests read, such as a request
   label that only a fake LLM inspects. When cleaning up production code breaks old
   tests, change the tests: make them observe what the product really does (the
   requests a provider really receives, the results a caller really gets), or
   delete tests of behavior that no longer exists. "A test depends on it" is never
   a reason to keep code. Example (autobyteus-357): `logicalConversationId` was
   attached to every LLM request and stripped before any provider saw it; only
   test doubles read it to tell compaction requests from agent turns. It was
   removed, and the test doubles now recognise a compaction request by the
   compaction prompt the model actually receives.

12. **A release build starts from `pnpm install` alone.** A release runner has no
   built `*/dist/`, no generated Prisma client and no codegen output. A developer
   machine, and a clone that followed TESTING.md's install order, has them, so
   a gate that passes there can fail on the runner.

   **When it applies: any task that touches what a gate reads, whatever the
   task is about.** That is: a `package.json` script, a `tsconfig` (`include`,
   `paths`, `references`), a codegen or workflow file, a test added to a
   project that a type check or build compiles, or an import from one
   workspace package into code another package's gate compiles. Autobyteus-318
   only wanted three tests type-checked, yet it made the web gate compile the
   server's source. If the touched gate reads another workspace package's
   build output (a `dist/` that an `exports` entry points to, the Prisma
   client, generated types), the design:
   - names each package or generated output the gate reads;
   - names the prepare step that builds each one, and that step is the gate's
     own (its prepare script), not an earlier step of one build chain and not a
     developer machine;
   - uses the one owner that already builds those packages (for the server's
     source: `autobyteus-server-ts` `prepare:source`) instead of a second list
     that drifts when the first one grows;
   - proves it on a fresh start: a clean clone with `pnpm install
     --frozen-lockfile` only, running the gate; and, when a release path runs
     the changed build step or gate (a release workflow, a Dockerfile, or the
     desktop or server release build; `git grep` over `.github/workflows`, the
     Dockerfiles and the release scripts shows which), the build-only release
     run on the ticket branch before it is merged (`pnpm release:test --ref
     <branch>` for the desktop build, the Server Docker Release's own
     `build_only` run for the server image; RELEASE.md). A gate that no release
     path runs is proved by the fresh start alone. Local runs and clean clones
     that built the packages first do not count.

   Two releases failed this way: `v1.5.9-beta.14` and `v1.5.11-beta.11`
   (records: `tickets/done/test-and-tooling-hygiene-294/release-deployment-report.md`,
   `tickets/done/release-beta-20261102/release-deployment-report.md`).

13. **Contract first for features with data.** When a feature stores data or
   exchanges it across a boundary (a stored file or record, an API or wire
   message, a package or plugin format, a protocol between processes), design
   that data contract before the code around it: every field, its meaning and
   the code that reads it, and no field that nothing reads yet (contracts grow
   later by optional fields). Then validate the contract with a small, honest
   prototype against the real dependencies before designing the layers above
   it, and record the result in the ticket. The prototype walks the feature's
   main business flows through the contract (for example install, use, update,
   remove, and the refusals), so the functionality is proved before the design. The layers above are shaped by the
   data, so a wrong contract is the most expensive mistake to undo. A bug fix
   that leaves the data unchanged does not need this. Example (autobyteus-516):
   the extension contract was written first, cut to the fields Stage 1 reads,
   and proved by a prototype with the real voice runtime before the design; the
   prototype changed three details of it.

14. **Routine release checks use the CLIs' existing sign-ins.** For the release
   smoke check in [RELEASE.md](RELEASE.md#release-smoke-check), use the Claude,
   Codex and Grok CLIs as they are already signed in on this machine, from a
   clean environment. Never ask the user for a separate login, and do not design
   a release check that needs one. When the user has asked for the
   release, that includes this check, unless the user excludes it. It may use
   subscription quota, but no paid API call; it never reads or copies
   credentials out, and never changes the user's tools, settings or data. A test of signing in,
   switching a channel, installing or upgrading is different: it stays in a
   throwaway home with its own install. Example (autobyteus-882): an approved
   beta stopped because the check was run in a home with no sign-ins.

## Work in two phases: clean functionality, then evidence-led refinement

**Phase 1 — clean architecture and working functionality.** Start from the
approved normal workflow. Establish clear boundaries, data ownership and the
smallest necessary path to the result; make that functionality work and verify
it. Do not start by designing elaborate performance infrastructure, generalized
concurrency coordination, or exhaustive handling for imagined edge cases.
Large tickets need coherent functional slices, not a speculative framework.

**Phase 2 — use, observe, and refine.** Exercise the working product through real
supported journeys. Investigate actual failures, slow steps, or established
operational needs. Measure where needed, then make the smallest justified
refinement. Remove unnecessary operations before adding caches, indexes,
parallelism, or extra coordination.

This order does not postpone known correctness, security, data-integrity, or
required async-state consistency obligations. If performance or concurrency is
already an explicit requirement or a demonstrated issue in the current scope,
address it as a real input—not an imagined future problem. Merely avoiding
unrelated data/dependencies is clean design, not premature optimization.

## Start simple, especially for bigger tickets

Begin with the supported normal workflow and the smallest coherent design that
satisfies its real contracts. Large tickets need clearer decomposition—not more
speculative machinery. Split them into concrete, verifiable capabilities rather
than inventing a general framework for possible future use cases.

Do not start by assuming many edge cases. Add special handling when an actual
supported workflow, explicit requirement, security/integrity obligation, or
production evidence establishes the need. The ability to manufacture a state in
a test or mutate internal files does not make that state a supported scenario.

Start simple does **not** mean omit input validation, known failure handling,
security, or data-integrity obligations. It means establish the real baseline
first, then justify each additional branch and mechanism. A synthetic stress
fixture can expose scaling in the normal path without requiring a new product
edge-case policy.

## Start with the actual operation

Before choosing an abstraction or optimization, answer:

1. What supported user action or system event starts this operation?
2. What observable result must it produce, and which guarantees must hold?
3. Which data and dependencies are genuinely necessary for that result?
4. What work is on its critical path, including follow-up UI publication?
5. What existing work, checks, or layers can be removed rather than accelerated?

An existing helper, test, fallback, or defensive check is not proof that its
behavior belongs in the product. Trace its caller and governing requirement.

## Best practices

### 1. Separate the guarantee from its current mechanism

“Generate fresh run identities” is a goal. “Search every historical execution
tree before accepting each newly generated UUID” is one implementation choice,
not the goal itself. Challenge that choice before preserving or optimizing it.

For every material guard, state the failure it prevents, the supported scenario
or contract that requires it, its owning boundary, and its cost. A security or
integrity obligation can justify a guard without a previously observed incident;
a speculative possibility alone does not justify arbitrary machinery.

Distinguish fresh identity generation from resuming, importing, or accepting
externally supplied identities. Do not apply one path's obligations to another
without evidence. UUIDs provide probabilistic uniqueness, not a mathematical
zero-collision guarantee; that fact alone does not justify full-history scans.

### 2. Keep unrelated state off the critical path

A local action should normally operate on its required definitions, inputs,
owned state, and affected records—not inspect the entire application history.
If global work is genuinely required, identify the governing invariant and
explain why it must run at this lifecycle boundary.

For loops and nested lookups, write down the work count. If `M` new members each
inspect `H` historical roots, the design does `M × H` lookups. Concurrency does
not remove that work; it can increase contention and allocation pressure.

Do not blindly move required validation into the background. Decide its owner,
readiness boundary, invalidation, failure, and recovery semantics first. Initial
admission, changed-record checks, and explicit repair are different operations.

### 3. Use the smallest coherent owner and interface

Start with the existing owner of the behavior. Add a service, abstraction,
registry, projection, or subsystem only for a concrete responsibility or
boundary—not merely because the pattern is available.

Reuse capabilities only when their semantics and cost fit. An expensive general
execution-location lookup is not automatically the right tool for a small
identity question. Avoid empty forwarding layers, duplicate state owners, and
callers that bypass a public owner to reach its internals.

A small function can be the complete solution. Conversely, do not collapse real
lifecycle or security boundaries solely to reduce file count.

### 4. Match payload and UI work to the change

Publishing one newly created run should not repeatedly fetch, decode, rebuild,
and deeply compare every unrelated saved run. Identify the data needed for the
visible result, the authoritative update source, and how affected state changes.

Avoid full-subtree `JSON.stringify` equality as a default way to preserve object
references in frequently updated navigation. The comparison can cost more than
the reactive work it aims to avoid. Choose update/equality granularity from the
actual contract and measured workload, not a generic reuse helper.

Preserve hierarchy, selection, expansion, and concurrent-update freshness. A
fast stale row is not a correct solution. Partial updates or deferred detail
reads need explicit consistency/error semantics; they are not automatic fixes.

### 5. Do not gate a selected capability on unrelated discovery

If a user selects one runtime, its required availability/model checks should
not wait for every unrelated runtime's discovery merely because a shared API
uses an all-or-nothing aggregation. Preserve verification and useful errors for
the selected runtime, and preserve other runtimes' functionality.

Identify the true dependency: runtime readiness, model catalog, configuration
validation, run creation, history publication, and model inference are distinct
phases. Catalog discovery is not model-weight loading.

### 6. Remove unnecessary work before adding caches

First ask whether the operation, repeated refresh, defensive scan, or equality
comparison needs to exist. Only then consider batching, indexing, caching, or
background work for the remaining justified cost.

New persistent or cached state introduces lifecycle, invalidation, concurrency,
staleness, recovery, and memory obligations. State those obligations and the
measured benefit. Do not add another layer merely to conceal needless work.
Remove obsolete dependencies and branches when the behavior no longer needs
them; do not retain a parallel old path “just in case.”

### 7. Investigate performance after a functional baseline or demonstrated need

First establish working functionality and exercise it. Start detailed
performance analysis when real usage exposes a problem or the approved scope
already requires it. Do not make speculative tuning the first design phase.

Then capture the user's actual trigger and observable result. For launch, distinguish
click → creation response, workspace readiness, and exact new-history-row
readiness. A fast API response does not prove a fast or correct UI transition.

Record I/O/read counts, payload size, repeated requests, main-thread work, and
how these vary with relevant data volume. Use comparable cold/warm samples and
identify what “cold” means. Preserve errors and observer/environment limits.

Synthetic stress fixtures expose scaling; they do not prove the user's exact
workload or create a new capacity promise. Use [TESTING.md](TESTING.md) for safe,
test-owned validation and changed-build proof. A baseline installed app cannot
validate a source change it does not contain.

## Anti-patterns from this repository

These are observed pre-refactor examples, not endorsements of the current
implementation or a claim that the whole application is over-engineered.

### Premature complexity for hypothetical performance, concurrency, and edge cases

**Anti-pattern:** designing caches, generalized concurrency coordination,
extra validation layers, or many special-case branches for imagined future
problems before establishing the clean architecture and supported functionality.

**Why it is wrong:** it adds state, dependencies, execution paths and maintenance
obligations without an established need. Defensive machinery can itself create
latency and make a simple operation depend on unrelated parts of the system.

**Instead:** build the smallest coherent functional baseline, exercise it, and
refine demonstrated problems. Preserve already-required correctness/security
contracts; do not confuse them with speculative hardening. The concrete
historical-scan and full-history examples below show unnecessary work; this
lesson does not claim their original authors' motivations were established.

### Historical collision scans during fresh UUID allocation

**Observed:** the Agent allocator defaults to `node:crypto.randomUUID`, yet its
collision lookup reads/parses/validates saved Org execution trees and builds
indexes to search their nested IDs. With 10 new Agents and 500 saved Orgs, the
instrumented path performed 5,000 stored-tree reads. These were existence checks,
not 5,000 actual collisions.

**Why it is wrong for this fresh-creation path:** it makes new identity allocation
depend on unrelated historical execution structures without an established
need for exhaustive historical proof. Fresh creation is not restoration.

**Lesson:** remove the historical collision-scan dependency from fresh UUID
allocation; do not merely make the scan faster. Preserve identity generation,
data continuity, and legitimate definition/configuration/admission requirements.
Do not generalize this to bypass existing-identity or security checks elsewhere.

Baseline owners: `AgentRunIdentityAllocator`,
`AgentOrgExecutionTreeLocationService.containsRunId`, and the stored-only location
service supplied by `ProcessRunSupervisor`.

### Whole-history publication to show one new Org

**Observed:** around 500 saved Org roots, history responses contained roughly
10 MB of full execution trees, with multiple refreshes around one launch.
`runHistoryNavigationProjection.ts:retainEqualNodes` serialized entire old/new
workspace nodes for equality; renderer profiling identified it as a hotspot.

**Why it is excessive:** a one-run update amplifies into repeated full-collection
transfer and whole-subtree comparison. Reference reuse does not make the
comparison free, and backend improvements do not eliminate renderer work.

**Lesson:** simplify publication at the affected-state granularity. Preserve
server authority, hierarchy and freshness; reject designs that obtain speed by
publishing stale data. Do not prescribe a new cache or event system before
understanding which refreshes and payloads are actually required.

### Unrelated runtime discovery blocks selected-runtime readiness

**Observed:** all-runtime availability waited for unrelated Antigravity CLI
model discovery before Codex became selectable. The cold gate took roughly
2.27 seconds in one local configuration sample.

**Why it is excessive:** an aggregate discovery operation became a dependency
of a selected capability even though its own verification could finish sooner.

**Lesson:** distinguish selected readiness from completion of the whole catalog;
do not “fix” latency by declaring an unverified runtime available.

### Speculative defensive machinery becomes a preserved requirement

**Anti-pattern:** a reviewer/designer labels an existing check “safety,” then
requires it to survive without establishing its product/security contract. A
subsequent performance fix adds caches or indexes around the check.

**Reasoning failure in this investigation:** the Solution Designer initially
defended preservation of the existing collision mechanism as a safety concern,
before challenging whether fresh UUID creation needed historical membership
proof at all. That was the wrong starting point.

**Lesson:** first challenge whether the check belongs at all. Preserve the real
guarantee, not a hypothetical mechanism. Tests asserting an unnecessary scan
should change; tests proving required outcomes must remain.

The timings/read counts above came from local baseline investigation on
2026-10-03. Discovery sampling used a development renderer with an isolated
installed 1.4.92 backend; packaged post-Run tests used version 1.4.93 and
test-owned history. These are examples, not latency guarantees or proof of the
user's exact dataset.

### A gate that reads a package's build output does not build it

**Anti-pattern:** a type check, codegen or test gate is added or widened so it
reads another workspace package's `dist/` (or the Prisma client), and passes on
every developer machine because the output is already built there. Its prepare
step builds only what the first version of the gate needed.

**Why it is wrong:** a release runner starts from `pnpm install` alone. The gate
fails there, on all five desktop builds, and the failure is seen only at the
build-only release run or, worse, after the tag.

**Incidents:** `v1.5.9-beta.14` (`application-sdk-contracts`, fixed by adding
`prepare:shared-types`) and `v1.5.11-beta.11` (autobyteus-318 added the
cross-package tests project, which compiles the server's source, without
extending that step to `autobyteus-ts` and the Prisma client).

**Lesson:** a gate that reads a package's output must build it, in its own
prepare script, from one owner (rule 12). Ask the question when the gate is
designed, not when the release fails.

### A stop rule built from the signals the code handles

**Anti-pattern:** a process's stop rule lists the stop triggers the existing
code already handles (IPC stop, SIGINT, SIGTERM, a lost parent), instead of the
ways the requirement says a user stops it. A trigger the requirement names but
the code never handled (terminal close) is left to the default action, which
kills the process before its close runs.

**Why it is wrong:** the close that was skipped is what stops detached
descendants (the Codex app-server, `detached: true`). They survive as orphans,
and nothing reports it. Adding the missing handler is not enough on its own:
once the terminal is gone, every write to it fails (`EIO`), and Node raises the
first failure as an unhandled stream error that ends the process mid-close.

**Incident:** autobyteus-45 (application-sdk-npm-publishing), code review
CRR-001 CR-003. The design's stop rule omitted SIGHUP although REQ-006 names
terminal close; it was measured in a real pseudo-terminal.

**Lesson:** derive the stop triggers from the requirement's own list of how a
user stops the command, then trace each one through the real signal and
terminal behavior. A process whose output is a terminal must not let a failed
write end its close (rule 9's engine exception, `autobyteus-engine-runner.ts`,
and `development-process-lifetime.ts` follow this).

### A second instance of a service told apart by what it was not given

**Anti-pattern:** two instances of one service class, where one instance
differs only because a collaborator was left out of an optional constructor
input (`peerRunOf?`, `applicationRunOf?`, `applicationHost?`, read with
`?.(id) ?? null`), or because a stub port that answers "no" to every question
was passed in (`APPLICATION_HOST_STANDALONE_RUNS`). Which rules a caller got
depended on which instance it held, and one composition root (the standalone
host) silently left an input out.

**Why it is wrong:** the behavior is decided by absence. A forgotten input
does not fail; it quietly removes a rule, as the standalone host's run services
and history did not know applications' runs. The stub repeats a rule another
owner already decides from the data (a run's record says whether it is
eligible), so the two can drift apart.

**Incident:** autobyteus-80 (application-runs-delete-and-status-80), SR-004 to
SR-006, found by the Solution Designer rereading the design principles and by
architecture review ARCH-REV-003 AR-010. SR-004 had recorded the two instances
as an accepted deviation.

**Lesson:** when two instances of one class differ, name the difference. If it
is the caller's intent, make it a method (`terminateAgentRun` routes;
`terminateAgentRunAsOwner` is for the owner). If it is a rule the data already
decides, let the owner of that rule decide it and remove the stub. Make
collaborators required, and have every composition root pass them.

## Project-specific design documents

Some kinds of change have their own design policy or canonical contract. When a
change touches one of these areas, read the linked document and follow it, or
update it in the same change.

- **Persisted data and migrations:** the
  [Data Migration Guideline](autobyteus-server-ts/docs/design/data_migration_guideline.md)
  is the canonical policy for any change to persisted app data. Answer its
  checklist (section 2) in the design spec. Historical data must never lock
  users out of startup or new work; prefer tolerant readers over migrations; no
  schema version fields; never reuse a field name with a new meaning; stored
  names follow renames that remove a wrong or second meaning (rule 10); old
  shapes live only inside registered migrations.
- **Domain vocabulary:** [`GLOSSARY.md`](GLOSSARY.md) is the authority for
  domain words, with
  [`collaboration_model.md` § 1](autobyteus-server-ts/docs/design/collaboration_model.md)
  for collaboration words (Principle 15).
- **Agent collaboration and orchestration:** the
  [Collaboration Model](autobyteus-server-ts/docs/design/collaboration_model.md)
  is the canonical contract for runs, membership versus delegation,
  `send_message_to` versus `delegate_task`, Task ownership of delegated runs,
  coordination, and where each run's memory and messages are stored. Changes to
  Teams, Orgs, standalone collaboration, Tasks, messaging or run storage follow
  it or update it in the same change.
- **Switching an agent's runtime or model:**
  [Agent Runtime Switch: The Standard Behavior](autobyteus-server-ts/docs/design/runtime_switch.md)
  is the canonical behavior for every place that changes the runtime, model or
  model settings of an agent that has a conversation: stop, update, hand over;
  no waiting, no going back, no later retry. A feature uses it as it is.
  Something beyond it needs the user's decision, and changes that page.
- **Node access and security:** the
  [Node Access Model](autobyteus-server-ts/docs/design/node_access_model.md)
  is the canonical contract for who may reach a node: network admission, the
  credential of each client kind (desktop, phone, peer, memory sync source),
  route permissions, refusals, and its scenario table, which tests name by ID.
  A change to routes, WebSockets, the request gate, pairing, the desktop's
  connection to nodes, the Docker launcher's published ports or a new client
  of a node follows it or updates it (rules and scenarios) in the same change.
- **Server startup and configuration-dependent services:**
  [Startup Initialization and Lazy Service Access](autobyteus-server-ts/docs/design/startup_initialization_and_lazy_services.md).
- **Mandatory agent processors:**
  [Mandatory Processor Defaults](autobyteus-server-ts/docs/design/mandatory-processor-defaults.md).
- **Design cases:** [docs/design-cases.md](docs/design-cases.md) records real
  design mistakes from this project's reviews, with their tickets, findings and
  fixes. The Solution Designer adds a case when it fixes a design mistake that
  the design principles describe.
- **Area contracts:**
  [Agent WebSocket Streaming Protocol](autobyteus-server-ts/docs/design/agent_websocket_streaming_protocol.md),
  [Streaming Parsing Architecture](autobyteus-server-ts/docs/design/streaming_parsing_architecture.md),
  [Codex Raw Event Mapping](autobyteus-server-ts/docs/design/codex_raw_event_mapping.md),
  [Terminal Service Unification](autobyteus-server-ts/docs/design/terminal_service_unification.md).

## Before accepting a design

Use this short check within the existing design/review process—not as another
standalone document or a new layer of bureaucracy:

- [ ] Supported scenario, approved intent, and preserved guarantees are clear.
- [ ] For a feature with stored or exchanged data, the data contract was
      designed first, holds only fields that something reads, and a prototype
      validated it (rule 13).
- [ ] Clean functional architecture comes first; speculative performance and
      concurrency machinery is deferred until there is a demonstrated need.
- [ ] The normal path comes first; additional edge-case handling has independent
      product, security, integrity, or operational justification.
- [ ] Every material guard/layer has a concrete contract and owner.
- [ ] Required data and dependencies are distinguished from unrelated state.
- [ ] Historical/global work and nested-loop scaling are explicitly justified.
- [ ] Payload, renderer cost, and publication freshness are considered together.
- [ ] Unnecessary work was considered for removal before caching or abstraction.
- [ ] Obsolete paths/dependencies and affected tests have an explicit disposition.
- [ ] If the task touches a script, `tsconfig`, codegen or workflow file, or a test or
      import that a gate compiles, every workspace package output that gate reads is built
      by the gate's own prepare script on a fresh runner (rule 12).
- [ ] Verification proves user-visible outcomes and work reduction without
      weakening correctness; uncertainty is stated rather than hidden.

In the existing design spec, summarize the required path, rejected unnecessary
work, expected scaling, preserved contracts, and verification evidence. Keep it
proportionate: a narrow change needs a narrow explanation, not a new framework.
