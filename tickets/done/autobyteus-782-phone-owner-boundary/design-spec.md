# Design: one list of what a phone may do, and a closed data folder (autobyteus-782)

> **Do not push this folder before the fix is on `personal`**: the repository is public.

## Solution And Approval Basis

- Current solution revision: `SR-004` (the design is unchanged by SR-005 and SR-006). Requirements: `requirements-doc.md` SR-006, direction approved by Ryan 2026-12-23 (his words are there).
- User approval of the design: `Obtained` for the direction (one phone list in one place, closed by default, plus the data folder rule), 2026-12-23; details by the Solution Designer.
- Design status: `Ready`
- Investigation notes: `investigation-notes.md` (E-1 to E-10)
- Authorities read, 2026-12-23: `references/design-principles.md`, `references/reality-check.md`, the repository's `DESIGN.md`, `autobyteus-server-ts/docs/design/node_access_model.md`.
- Conflicts or discrepancies: none.

## Current-State Read

- The gate (`src/api/security/node-access-gate.ts`) establishes who calls and asks `routeAccessFor` (`node-route-permissions.ts`) whether that kind may use the route. WebSockets are closed to phones until listed (`PHONE_WEBSOCKET_ROUTES`). REST is the other way round: open to phones unless `isOwnerAction` or `OWNER_APPLICATION_ACTIONS` names the route.
- `/graphql` is one route, open to phones. Behind it 31 `requireOwner(context)` calls in five resolver files refuse phones; the other operations do not ask.
- A phone reads files through `sendUserFile` (`src/api/rest/user-file-reply.ts`), three GraphQL queries (`types/file-explorer.ts`) and names through `/ws/file-explorer/:workspaceId`. None of them knows the data folder.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`. About 15 source files in existing areas (the gate, GraphQL entry, file replies), two new files and one check extended in the web.
- Architectural risk: `High`. It changes the security boundary of every node and the default for phones; a missed entry breaks a phone screen.
- Escalation trigger: a phone screen needs an operation that changes keys, settings, accounts or files; or a phone read outside `sendUserFile` and the three queries.

## Intended Change

1. **One list.** `phone-permissions.ts` holds the REST routes, WebSocket routes and GraphQL operations a phone may use. Everything else is the owner's.
2. **One check per way in.** The gate for REST and WebSocket (as today), and one check over all GraphQL root operations at `/graphql`. The 31 calls go.
3. **The data folder rule.** One owner decides whether a file is closed to phones; `sendUserFile`, the three queries and the file stream ask it when the caller is a phone.

## Change Scope (Mandatory)

- In scope: UC-002, UC-003, UC-004, UC-008, UC-009. Areas: `src/api/security`, the GraphQL entry and the five resolver files with `requireOwner`, file replies and the file explorer's API, `src/node-files`, the web's list of phone operations, docs and tests.
- Derived consumers: N/A, no stored or shared structure changes.
- Deliberately left alone: the services behind the operations (no second check there); `createWorkspace` (registering a folder reads nothing, and its files are judged when read); `isOwner` in `types/application.ts` (a detail in an answer, not a permission); phone screens; the project rule files `DESIGN.md`, `TESTING.md`, `RELEASE.md` (**not changed**).
- Follow-ups: FU-782-01, FU-782-03. How the owner credential reaches the node (desktop app, starter, development runtime) is left alone (DEC-007).

## Terminology

- **Phone list:** what a phone's credential may use (`phone-permissions.ts`). Glossary: replaces the entry "Phone WebSocket route".
- **Content folder:** a folder inside the data folder that holds the owner's content and stays readable on a phone. New glossary entry.

## Use Cases And Production Paths (Mandatory)

| UC | Status | Current Path | Target Path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | Passing through | Phone page -> gate -> route or resolver -> service | Same; the list names it | DS-001, DS-002 |
| UC-002 | Changed | Request -> gate (`/graphql` open) -> resolver -> service | Request -> gate -> operation check -> refusal | DS-001 |
| UC-003 | Changed | Request -> gate (open by default) -> handler | Request -> gate (not listed) -> 403 | DS-002 |
| UC-004, UC-008, UC-009 | Changed | Request -> gate -> route -> file | Request -> gate -> route -> phone file rule -> refusal | DS-003 |
| UC-005, UC-006 | Passing through | as above | Same path; the rule answers "open" | DS-003 |
| UC-007 | Passing through | Desktop -> gate -> route or resolver | Same; the owner passes each check first | DS-001 to DS-003 |

## Relevant Supplemental Task Artifacts

The Task's IMP-14, IMP-15 and `probe03-results.json`: the steps to reproduce first. `phone-credential-secrets.md` and ARCH-REV-005: replaced by this design (DEC-001).

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix` (security). Design issue found: `Yes`.
- Root cause: `Duplicated Policy Or Coordination`: "may this client do this?" is answered in 31 methods, and nowhere for the rest. Second: `Missing Invariant`: no one owns "the data folder is not for phones".
- Structural triggers: **Repeated coordination** (31 calls): one owner. **Several entry forms** (GraphQL, REST, WebSocket): one list, traced for each. **Ownership overlap:** `requireOwner` and the list would answer the same question, so `requireOwner` is removed. **Hidden dependency:** `appConfigProvider.config` read process-wide, see Dependency Rules. **Data contract:** does not fire; a new refusal code in an existing shape.
- Deliberate deviations: `None`.
- Refactor needed now: `Yes`: the list replaces the owner-action lists and the 31 calls. Adding 28 more calls would keep the cause.
- Deferrals: per-phone permissions (autobyteus-441). The list is where they would start.

## Data Contract

`Not Affected`: no stored or exchanged shape changes. One new refusal code in the existing shapes, `NODE_FILE_CLOSED_TO_PHONE`, message "This file belongs to AutoByteus itself and cannot be opened on a phone.": REST 403 `{ code, message }`; GraphQL `extensions.code` on `fileContent`; `folderChildren` keeps its one error form, `{ "error": message }`, with the same message and no code, as for its other refusals; the web already reads it.

## Persisted Data / State Transition Decision

`Not Affected`.

## Data-Flow Spine Inventory

| Spine | Scope | UC | Attached At | Start | End | Governing Owner | Why |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001, 002, 007 | - | A GraphQL request | The operation's answer, or a refusal | `GraphqlOperationPermissions` for the decision | The gap |
| DS-002 | Primary | UC-001, 003, 007 | - | A REST or WebSocket request | The handler's answer, or a refusal | `NodeAccessGate` | The same list for the other two ways in |
| DS-003 | Primary | UC-004 to 008 | - | A request for a file, folder or search | The file, or a refusal | The route or resolver; `PhoneFileAccess` for the decision | Closes the vault files |

**Primary spines**

- DS-001: `Client -> NodeAccessGate (credential, route) -> operation check (list) -> resolver -> service -> answer`
- DS-002: `Client -> NodeAccessGate (credential, routeAccessFor with the list) -> handler -> answer`
- DS-003: `Client -> NodeAccessGate -> file route / file query / file stream -> PhoneFileAccess (phones only) -> file -> answer`

**Area:** the files in the mapping below. No return, event or local spine is added.

### Narratives

- **DS-001.** The gate admits the owner and phones to `/graphql`. Every Query and Mutation field's resolver is wrapped once when the endpoint is registered. The wrapper asks who calls: an owner runs the operation; a phone runs it when the list has it; anyone else, no identity included, is refused with `NODE_ROUTE_NOT_PERMITTED`. The operation's own code never starts. GraphQL resolves aliases and fragments before the wrapper, so they change nothing (E-6). In a request that mixes listed and unlisted operations, the listed ones may run and the answer may be empty as a whole, since most root fields may not be null. The phone page sends none, so no second check before execution is added.
- **DS-002.** `routeAccessFor` keeps its rules for exempt routes, tool endpoints, peers, vault clients and memory sync. For the rest it asks the list: listed, owner and phone; not listed, owner only.
- **DS-003.** The route or query finds the file as today. When the caller is a phone it asks `isClosedToPhone(path)`. Closed: refusal. `searchFiles` leaves closed files out. The file stream does not open for a workspace whose own folder is closed.

## Ownership Map

```text
Phone list (src/api/security/phone-permissions.ts; planned)
- Decides: which GraphQL operations, REST routes (method and pattern) and WebSocket routes a phone may use
- Holds or writes: constants only.  Creates / Starts / Publishes to: none
- Used by: DS-001 operation check; DS-002 routeAccessFor
- Does not own: who is calling (NodeAccessGate); which file may be read (PhoneFileAccess)

Route permissions (src/api/security/node-route-permissions.ts:120-146; existing, modified)
- Decides: Now: exempt, tool, peer, vault client, memory sync routes, owner actions; open to phones otherwise.
           After: the same without owner actions; owner only unless the phone list has the route
- Used by: DS-002.  Does not own: the phone's entries (phone list)

Operation check (src/api/security/graphql-operation-permissions.ts; planned)
- Decides: whether this client may run this root operation (owner yes, phone by the list, others no)
- Holds or writes / Creates / Starts / Publishes to: none (wraps the resolvers of the schema it is given)
- Used by: DS-001, from registerGraphql
- Does not own: the list; the credential

PhoneFileAccess (src/node-files/phone-file-access.ts; planned)
- Decides: whether a path is closed to phones: AutoByteus's own, which is the data folder without its content folders,
  the system's process information, and the server packages folder of a Docker or WSL node
- Holds: the names of the content folders, the kernel's type of the process file system, the server packages path (constants).  Creates / Starts / Publishes to: none
- Used by: DS-003 in sendUserFile, FileExplorerResolver, the file explorer WebSocket route
- Does not own: who is calling; whether a path is a servable file (NodeFileReader); a workspace's boundary (workspaces)

sendUserFile (src/api/rest/user-file-reply.ts:70; existing, modified)
- Decides: Now: headers, range, version. After: also refuses a phone a closed file, asking PhoneFileAccess
- Does not own: the rule
```

## Existing Capability / Subsystem Reuse Check

| Need | Search | Found | Decision |
| --- | --- | --- | --- |
| Per-client permission | `requireOwner`, `routeAccessFor`, `permitted`, `authChecker`, `capabilit`, all packages | `node-route-permissions.ts` (routes), `owner-access.ts` (31 calls) | Extend the first; replace the second |
| What the phone sends | `demo`, `operations`, `mobile` in the web | `demo/graphql/*`, `mobile-build-checks.mjs` | Reuse as the test's source |
| "Is this path inside that folder" | `isInside`, `realpath`, `startsWith(root`, `ino` | `workspace-path-utils.ts`, `internal-workspaces.ts`: text comparisons, each for its own folder | Create new: text misses letter case and aliases (E-5), and the question is another one |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | What Changes |
| --- | --- | --- | --- | --- |
| 1 | "May a phone run this operation?" | 31 `requireOwner` calls; the list | One owner: the list | The calls and `requireOwner` go |
| 1 | "May a phone use this route?" | `isOwnerAction`, `OWNER_APPLICATION_ACTIONS`, `PHONE_WEBSOCKET_ROUTES` | One owner: the list | The two owner lists go; the WebSocket set moves into the list |
| 1 | What the phone sends | The list (server); `DemoOperations` and `unreachable-operations.json` (web) | Separate owners: the web says what the page **does**, the node what it **may** do; a security decision must not follow from web code. A test keeps them equal | AC-004's test |
| 1 | "Is this path in the data folder?" | `PhoneFileAccess`; `InternalWorkspaces.isInternal` (`internal-workspaces.ts:25`) | Separate owners: that one hides rows in the Workspaces list; changing which folders a phone reads would not touch it | None |
| 1 | Secret changes in an application's configuration by a phone (`application-configuration.ts:32`) | That service; the list | Separate owners: it judges fields inside a listed route (DEC-017 of autobyteus-781) | None |
| 2 | All of the above again | - | Nothing new | - |

## Ownership Boundaries And Dependency Rules

`src/api/security` stays the only place that authorizes. Handlers never import the lists.

| From | To | Used By | Allowed / Forbidden |
| --- | --- | --- | --- |
| `api/security/node-route-permissions.ts` | `api/security/phone-permissions.ts` | DS-002 | Allowed |
| `api/security/graphql-operation-permissions.ts` | `api/security/phone-permissions.ts`; `node-access/domain/client-identity.ts` (type), `node-access/domain/node-access-refusal.ts`; `graphql` | DS-001 | Allowed |
| `api/graphql/index.ts` | `api/security/graphql-operation-permissions.ts` | DS-001 | Allowed |
| `api/rest/user-file-reply.ts` | `node-files/phone-file-access.ts`; `api/security/node-access-gate.ts` (`getClientIdentity` only) | DS-003 | Allowed |
| `api/graphql/types/file-explorer.ts`, `api/websocket/file-explorer.ts` | `node-files/phone-file-access.ts` (the WebSocket route also `getClientIdentity`) | DS-003 | Allowed |
| `node-files/phone-file-access.ts` | `config/app-config-provider.ts` | DS-003 | Allowed |
| any resolver, route or service | `phone-permissions.ts`, `graphql-operation-permissions.ts` | - | Forbidden (`node-access-boundaries.test.ts` extends its rule; only `api/graphql/index.ts` may import the check) |
| `node-files/*` | `api/*` | - | Forbidden |

No new contract between files. Process-wide lookup used: `appConfigProvider.config` for the data folder and default workspace, read-only configuration fixed before the server listens (Principle 13's exception); the routes that call it already read it. Run the module-cycles check: no new or larger cycle.

## Interfaces

| Interface | Subject | Identity | Notes |
| --- | --- | --- | --- |
| `PHONE_REST_ROUTES`, `PHONE_WEBSOCKET_ROUTES`, `PHONE_QUERIES`, `PHONE_MUTATIONS` | the phone's permissions | `"<METHOD> <route pattern>"`, route pattern, root field name | `HEAD` counts as `GET` |
| `restrictToPermittedClients(schema): void` | GraphQL root operations | `context.clientIdentity` | Called once in `registerGraphql`, not in `buildGraphqlSchema`: tests that run the bare schema stay as they are |
| `isClosedToPhone(absolutePath): boolean` | one path | absolute path | Synchronous, as `sendUserFile` is |

## The Phone File Rule

`isClosedToPhone(path)`:

1. **The file that is judged is the file that opens (SR-004).** First `stat` the given path, which follows every link as opening does. `ENOENT` or `ENOTDIR` there: answer `false` (nothing opens; the caller answers "not found" as today). Then take the real path and `stat` it. The real path is missing, or it is another file (`dev` or `ino` differ): `true`. Any other error in any step: `true`. This matters for links in `/proc/<pid>/fd` and `/proc/<pid>/root`: they lead to an open file directly, also to a deleted one or to one in another program's file system, while their text names something else (`symlink(7)`, "magic links").
2. **Process information (SR-003):** the real path lies on the kernel's process file system (`fs.statfsSync(realPath).type === 0x9fa0`, `PROC_SUPER_MAGIC` in `statfs(2)`): `true`. The type, not the text `/proc`, so another mount of it is closed too. A link inside it that leads out, such as `/proc/self/root/…`, has a real path elsewhere and is judged by the next steps. macOS has no such file system.
3. Walk from the path up to the root, comparing each folder's `dev` and `ino` (as bigint) with those of the default workspace, the data folder and, **when it exists (SR-003)**, the server packages folder `/home/autobyteus/server-packages`. The server packages folder first: `true`. A node without that folder skips the comparison; its absence must not change the answer. Only the `stat` of the given path in step 1 may answer "not closed" for `ENOENT`.
4. The default workspace first: `false`. The data folder first: look at the names between it and the path. The first is a content folder, or they start with `applications/<folder>/workspace`: `false`. Otherwise, the data folder itself included: `true`.
5. The root without a match: `false`.

The server packages path is a constant of this file: the starter's folder is the same in every image (`docker/starter/starter-paths.mjs`), and older images' starters could not tell the server. A test keeps the two equal, so the rule needs no new import. `computer-container-spec.ts:19` names the same path as a mount of another container and stays: sharing it would make `computers` and `node-update` or `node-files` import each other.

The four callers do not change: they already ask for every path.

Names that differ only in letter case are not on the list, so they are closed: safe, and no screen produces them. The content folders are the left column of the table in the investigation notes (E-4), written as names relative to the data folder.

Who asks:

- `sendUserFile`: for a phone, before any header. Refuses 403. It serves every file route, also future ones.
- `fileContent`, `folderChildren`: after `workspace.resolveReadablePath`, before the file explorer reads.
- `searchFiles`: drops closed results.
- `/ws/file-explorer/:workspaceId`: a workspace whose folder is closed closes with 4004, as an unknown workspace; the client does not retry (E-8). `FileExplorerStreamHandler` stays as it is; the route asks before `connect`.

## The Phone's REST Routes

Under `/rest` unless said otherwise; the exact patterns come from the registered routes:

- `POST /graphql`
- files: `GET /files/:category/:filename`, `GET /workspaces/:workspaceId/content`, `GET /workspaces/:workspaceId/static/*`, `GET /node-files/content`, `GET /definition-avatars/:kind/:definitionId`
- attachments: `POST /context-files/upload`, `POST /context-files/finalize`, `GET` and `DELETE /drafts/*`, the three `GET .../context-files/:storedFilename` of a run, Team run and Org run
- run files and messages: the three `GET .../file-change-content`, `GET /collaboration-messages/.../content`
- applications: `GET /application-bundles/:applicationId/assets/*`, `GET /applications/:applicationId/page`, `GET .../backend/status`, `POST .../backend/ensure-ready`, `GET` and `PUT .../configuration`, `GET`, `PUT` and `DELETE` of `.../execution-resource-configurations`
- an application's page (all methods each route registers): its `assets/*`, `backend/{queries,commands,graphql,routes/*}` and `agent-conversations` routes; not `computers`
- `GET /voice-input`, `POST /voice-input/transcribe`, `GET /node-desktop`

Closed by this and open today: `/upload-file`, `/media` (list, read by its own route, delete), the Project Task context file routes. No phone screen uses them (E-3); AC-005 proves it.

## Target Subsystem / Folder / File Mapping

Paths under `autobyteus-server-ts/` unless said otherwise.

| Path | Change | Responsibility | Replaced By |
| --- | --- | --- | --- |
| `src/api/security/phone-permissions.ts` | Add | The phone list | - |
| `src/api/security/graphql-operation-permissions.ts` | Add | The check over GraphQL root operations | - |
| `src/node-files/phone-file-access.ts` | Add | The phone file rule; SR-003: process information and the server packages folder | - |
| `src/api/security/node-route-permissions.ts` | Modify | Asks the list; `isOwnerAction`, `OWNER_APPLICATION_ACTIONS`, `isOwnerApplicationAction` and the explicit node-files row removed | the list |
| `src/api/graphql/index.ts` | Modify | Calls the check once | - |
| `src/api/graphql/owner-access.ts` | Modify | Keeps `isOwner`; `requireOwner` removed | the check |
| `src/api/graphql/types/{application-packages,application-listing,private-network,extensions,remote-collaboration-settings}.ts` | Modify | 31 calls and unused `@Ctx` arguments removed | the check |
| `src/api/rest/user-file-reply.ts` | Modify | Refuses a phone a closed file | - |
| `src/api/graphql/types/file-explorer.ts` | Modify | The three reads ask the rule | - |
| `src/api/websocket/file-explorer.ts` | Modify | Asks before opening | - |
| `src/api/security/node-access-gate.ts`, `src/node-files/node-file-reader.ts`, `src/api/graphql/schema.ts` | Keep | - | - |
| `autobyteus-web/demo/graphql/unreachable-operations.json` | Modify | A field `sentByPhone`: the reasons whose operations the phone does send (the six groups of E-2 and a new `phoneApplications` for `ListApplications` and `GetApplicationById`); the out-of-date "applications" wording corrected | - |
| `autobyteus-web/scripts/mobile-build-checks.mjs` | Modify | Exports `phoneOperations(webRoot)`: the answered operations plus those of `sentByPhone`; an unknown reason in `sentByPhone` fails | - |
| `tests/architecture/others/phone-permissions-match-phone-page.test.ts` | Add | AC-004: the web's phone operations, resolved to root fields, equal the list; each listed REST and WebSocket route is registered | - |
| `tests/architecture/others/node-access-boundaries.test.ts` | Modify | The import rule; scenario IDs | - |
| `docs/design/node_access_model.md` | Modify | NA-2, NA-7, the scenarios and the state table (below) | - |
| `docs/features/remote_access.md`, `docs/modules/{applications,application_listing}.md`, `../GLOSSARY.md`, `../docs/future-tickets/mobile-backend-authorization-hardening.md` | Modify | The list; no `requireOwner`; what stays reachable | - |
| `../docs/design-cases.md` | Modify | Case 63 (added with this design) | - |

All source files stay far below 500 effective lines.

**The model document:** NA-2: a new endpoint or GraphQL operation is closed to phones until it is on the list. NA-7: phones use what the list holds; the long list of owner actions goes. NAS-39: any file except AutoByteus's own (NAS-96). NAS-43, NAS-61, NAS-67: refused by the list. New scenarios:

| ID | Scenario |
| --- | --- |
| NAS-94 | Phone, a GraphQL operation not on the list (saved keys, settings, runtime accounts, file writes, …): `NODE_ROUTE_NOT_PERMITTED`, nothing runs |
| NAS-95 | Phone, a REST route not on the list: 403 `NODE_ROUTE_NOT_PERMITTED` |
| NAS-96 | Phone, a file of the data folder outside the content folders, by any path or link: `NODE_FILE_CLOSED_TO_PHONE` |
| NAS-97 | Phone, a file in a content folder: the file |
| NAS-98 (or the next free one) | Phone, the system's process information or a Docker or WSL node's server packages: `NODE_FILE_CLOSED_TO_PHONE` |

NA-15's state row says "Holds" but does not hold for programs running as the node's user on Linux: write "Holds for phones; for agents autobyteus-441", without the steps.

The last row of its state table keeps for autobyteus-441 only what the requirements' "What Stays Reachable" names. If another ticket takes these IDs first, use the next free ones.

## Removal / Decommission Plan (Mandatory)

| Item | Why | Replaced By |
| --- | --- | --- |
| `requireOwner` and its 31 calls | The question has one owner | `graphql-operation-permissions.ts` |
| `isOwnerAction`, `OWNER_APPLICATION_ACTIONS`, `isOwnerApplicationAction` | Owner only is the default | `PHONE_REST_ROUTES` |
| Resolver tests that call a method directly and expect a refusal | The method no longer refuses | The same cases over `/graphql` |

Legacy kept: `None`. Backward compatibility considered: keeping `requireOwner` as a second check. Rejected: two owners of one decision, and a new operation would again depend on someone remembering it.

## Concrete Example

```ts
// phone-permissions.ts: adding a phone feature is one line here.
export const PHONE_MUTATIONS: ReadonlySet<string> = new Set(["prepareAgentRun", "terminateAgentRun", /* … */]);

// graphql-operation-permissions.ts
const permits = (client: ClientIdentity | null, listed: boolean): boolean =>
  client?.kind === "owner" || (client?.kind === "phone" && listed);
```

Avoided: `requireOwner(context)` as the first line of each method. It works only where someone wrote it.

## Change Sequence

1. Failing tests on an isolated node with test keys: IMP-14, IMP-15, the runtime operations, file writes, skill files, and each file read of AC-006. This also proves the paths so far only read in code.
2. The list, `routeAccessFor`, the GraphQL check; remove the 31 calls and the owner lists.
3. The web's `sentByPhone` and the equality test.
4. The phone file rule and its four callers.
5. Phone screens (AC-005), Docker node (AC-007), docs.
6. SR-003, on top of IR-001: AC-011 and AC-012 as failing tests on Linux in your own container, then steps 2 and 3 of the rule, the docs, and CR-002's six places.

## Key Tradeoffs And Risks

- **A phone screen misses an entry.** Most likely risk. The equality test finds a difference between the node's list and the web's file, for example after a new phone feature. It does not find a wrong reason in the web's file (that hid `GetApplicationById`). What finds that, and any missing REST or WebSocket route, is AC-005: every phone screen used against a node whose refusal log must stay empty, opening an application for the first time included. The architecture review also followed the callers of every unlisted operation the phone page reaches; only that one was sent.
- **Reads are closed too, not only changes.** Slightly more entries, but a new query that returns something private is closed by default.
- **The check runs on every root field.** Two comparisons; not measurable beside a request.
- **Another place outside the data folder may hold an AutoByteus secret one day.** The search of E-10 found these two; a new one must be added to this rule. Closing everything outside the data folder would undo autobyteus-436.
- **An agent started from a phone can still read the vault.** Known, written down, autobyteus-441.

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001 each screen's operations against the list | Fixed | The demo's "desktop only" reason hid `ListApplications` and, found in review, `GetApplicationById` (root field `application`); both get their own reason and are on the list |
| UC-002 saved keys, settings, accounts, skills, files; alias, fragment | Pass | |
| UC-002 mixed request | Fixed | The refused operation does not run, but the answer may be empty as a whole; AC-001 now says so |
| UC-003 REST default | Pass | |
| UC-004 workspace at, in and above the data folder; link; `..`; letter case; alias | Fixed | A text comparison missed two forms (E-5); the rule compares folder identity |
| UC-004 refused file in a mixed `searchFiles` answer, and the stream | Fixed | Search drops closed results; the stream refuses a closed workspace |
| UC-009 `/proc/self/environ` directly, by link, through a workspace on `/proc/self`; `/proc/self/root/<data folder>` | Fixed | SR-002 answered "open" for the first three (CR-001); step 2 closes them, the last was closed already |
| UC-009 a deleted but open file, `/proc/<pid>/fd/<n>`, or `/proc/<pid>/root/…` of a program with its own file system, through a workspace on `/proc/<pid>` | Fixed | SR-003 answered "nothing to read" from the missing real path (AR-004); step 1 compares the opened file with the judged one |
| UC-009 the data copy during an update; a node without that folder | Fixed | Step 3 |
| UC-005 default workspace, configured elsewhere inside the data folder | Fixed | The default workspace is matched by identity, before the data folder |
| UC-006, UC-007 | Pass | |
| UC-008 the viewer's message | Pass | The existing message (E-8) |
| Phone page pass of an application | Pass | It is a phone identity; its routes are on the list |
| No identity on `/graphql` | Pass | Refused; the tests that register `/graphql` without the gate use the existing `registerTestNodeAccess` |
| Ownership overlap | Pass | Two passes |
| Dependencies, change inventory | Pass | |

## Guidance For Implementation

- Start from the Task's IMP-14 and IMP-15 steps, on your own node with test keys. Never Ryan's nodes, never a real key.
- Commit locally only. Nothing of this branch is pushed before delivery merges it.
- Read the exact field and route names from the code; the lists here say which, the equality test decides.
- Reuse `tests/helpers` for a gated app with an owner and a phone credential.
