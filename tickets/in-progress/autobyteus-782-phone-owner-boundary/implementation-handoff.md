# Implementation Handoff (autobyteus-782)

A paired phone may now do only what one list says (GraphQL, REST, WebSocket), and AutoByteus's own data folder is closed
to it except the content folders. Branch `codex/autobyteus-782-phone-owner-boundary`, code at `79bd8d7bae`, local only:
**the repository is public, so push nothing before the fix is on `personal`** (the branch's upstream is
`origin/personal`; take care with a plain `git push`).

## Upstream Artifact Package

All paths are in `tickets/in-progress/autobyteus-782-phone-owner-boundary/`.

- Upstream review applicability and handoff-rule result: architecture review selected (Medium / High); ARCH-REV-002 Pass.
- Requirements doc: `requirements-doc.md` (SR-002)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec: `design-spec.md`
- Supplemental task artifacts: `evidence/` (the Solution Designer's probes), `follow-ups.md`
- Design review report: `design-review-report.md` (not committed; the Solution Designer commits it)
- Architecture review revision record: `architecture-review-revision-record.md` (not committed; same)
- Triggering rework report: `N/A`

## Current Implementation Summary

- `api/security/phone-permissions.ts` is the one list: registered REST routes as `METHOD pattern` (HEAD counts as GET),
  WebSocket routes, 44 queries and 16 mutations.
- `node-route-permissions.ts`: a listed route is open to owner and phone, every other to the owner only. The owner-action
  lists are gone.
- `api/security/graphql-operation-permissions.ts` checks every `Query` and `Mutation` field of the served schema before
  its resolver runs. The 31 `requireOwner` calls are gone. Each refused field is one log line naming it.
- `node-files/phone-file-access.ts` decides which real file is closed to a phone (folder identity, not path text). Its
  callers are the user-file reply, `fileContent`, `folderChildren`, `searchFiles` and the file explorer WebSocket.
- Web: `unreachable-operations.json` says which operations the phone page sends; `mobile-build-checks.mjs` reads it, and a
  server architecture test keeps it equal to the server's list.
- Docs: node access model (NA-2, NA-7, NAS-94 to NAS-97, what stays reachable), remote access, application docs,
  glossary, the backend authorization future ticket.

- Implementation cycle: `Initial`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-002`
- Related architecture-review revision IDs: `ARCH-REV-002`
- Related code-review / API/E2E / delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `High`
- Design classification section / evidence reference: design spec, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: it changes the security boundary of every node and the default for phones. 27 source, web-script
  and data files change (two new server files and the list), within the reviewed areas.
- Selected route: `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Every phone screen works as before | Listed routes and root fields pass both checks | See IMP-08 and "Not run" |
| UC-002 | A phone credential cannot run an operation the phone page does not have | `graphql-operation-permissions.ts`, `phone-permissions.ts` | Refused before the resolver; proven for every unlisted field of the schema, alias, fragment and mixed request |
| UC-003 | An unlisted REST or WebSocket route is refused | `node-route-permissions.ts` | 403 `NODE_ROUTE_NOT_PERMITTED` for every unlisted registered route and for unmatched paths |
| UC-004 | The data folder's own files cannot be opened | `phone-file-access.ts` and its callers | 403 / `NODE_FILE_CLOSED_TO_PHONE`; link, `..`, letter case, other folder name; workspace at, in and above |
| UC-005 | Content folders inside the data folder stay readable | `CONTENT_FOLDERS`, default workspace, `applications/<id>/workspace` | One test per folder, each path taken from the code that owns it |
| UC-006 | Files outside the data folder open as before | Same reply path | Tested |
| UC-007 | The desktop app works as before | Owner passes both checks first; no phone file rule for an owner | Existing suites plus owner cases |
| UC-008 | A mentioned log of AutoByteus shows the viewer's existing message | The refusal goes through the existing reply shapes | No phone screen changed |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- `autobyteus-server-ts/src/api/security/{phone-permissions,graphql-operation-permissions,node-route-permissions}.ts`
- `autobyteus-server-ts/src/node-files/phone-file-access.ts`, `src/api/rest/user-file-reply.ts`,
  `src/api/graphql/types/file-explorer.ts`, `src/api/websocket/file-explorer.ts`
- `autobyteus-web/scripts/mobile-build-checks.mjs`, `autobyteus-web/demo/graphql/unreachable-operations.json`
- `autobyteus-server-ts/tests/e2e/node-access/{phone-owner-boundary,phone-list-surface}.e2e.test.ts`,
  `tests/architecture/others/phone-permissions-match-phone-page.test.ts`

## Judgment Calls To Review

1. "The list names only registered routes and existing fields" is asserted in `phone-list-surface.e2e.test.ts`, not in an
   architecture test as the design said: it needs the running server's routes and schema.
2. The design was silent about logging a GraphQL refusal. Without a line, AC-005's "the node logs no refusal" would
   prove nothing and NA-13 / NAS-29 would not hold, so the field check logs through `logRequestRefusal`.
3. The closed-file answer (`NODE_FILE_CLOSED_TO_PHONE`) is a domain answer and is not logged; QR-001 forbids logging the
   path.
4. I wrote the E2E tests: design step 1 and AC-002 ask for failing tests first.
5. `registerTestOwnerAccess` (test helper) gives a request with no credential the launch credential, for suites that
   register GraphQL without a gate and are now refused.
6. `phone-access-running-routes.e2e` had a test-only route `/rest/protected-probe`. It is unlisted, so the probe route
   moved to the listed `/rest/node-desktop`.

**Module cycle review (IMP-07).** No new reciprocal folder pair. Three review findings, one per depth: `node-files`
joins the existing folder group (79 to 80, 246 to 247, 280 to 281) through
`phone-file-access.ts -> config/app-config-provider.ts`. Disposition: accepted. It is the dependency the design specifies
(the rule must know the data folder and its content folders), and it adds no new pair.

## Important Assumptions

- A GraphQL request reaches a resolver only with an owner or phone identity: the gate permits `/graphql` to no other
  client kind. A request without an identity is refused at the field.

## Known Risks

- A phone screen that misses a list entry is the most likely defect. The equality test covers GraphQL operations only and
  does not find a wrong reason in the web's file; REST and WebSocket entries rest on IMP-08 and the unrun screens below.
- What stays reachable with a phone is unchanged from the requirements: an agent started from a phone can still read the
  vault (autobyteus-441), and a phone can control the node's desktop (`follow-ups.md` FU-782-01).

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Bug Fix` (security)
- Reviewed root-cause classification: `Duplicated Policy Or Coordination`; second, `Missing Invariant`
- Reviewed refactor decision: `Refactor Needed Now`
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: one owner answers "may this client do this?"; `requireOwner` and the owner-action lists are removed.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes`
- Dead code found elsewhere, added to `follow-ups.md`: None (FU-782-02 is a failing probe case, not dead code)
- Shared structures remain tight: `Yes`
- Shared design guidance reapplied: `Yes`
- Deviations from a design principle: `None`
- Source-file size guardrails: `Yes` (no changed source file above 219 non-empty lines; no changed-line delta above 220)

## Persisted Data Transition Check

- Approved decision: `Not Affected`
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows the approved decision: `Yes`
- Migration: none. Deviation: `None`

## Environment Or Dependency Notes

- No new dependency. The mobile bundle and server must be built before the phone probe and the built-server suites.
- The application cases of the phone probe also need `pnpm -C autobyteus-application-frontend-sdk build`; without it the
  run stops when it reaches them.
- Runs were made on a shared Mac at load 10 to 45; each evidence header records it.
- A scan message `Failed to scan directory ...local-control.sock/caller.sock ENOTDIR` appears on the base too; not from
  this change.

## Test Impact Plan

Written before changing code, from `TEST-CATALOG.md`; updated after implementing.

Picked groups:

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `node-access` | Who may call what on a node changes; a new route rule | — |
| `remote-access` | What a paired phone reaches changes | — |
| `phone` | No phone screen may lose anything (AC-005); the web's `sentByPhone` record | — |
| `others` | Architecture rules, the new source files, module cycles; always run | — |
| `file-explorer` | `fileContent`, `folderChildren`, `searchFiles` and the live view learn the phone file rule | — |
| `workspaces` | Workspace file routes answer through the changed reply; phone search test | — |
| `user-files` | `sendUserFile` refuses closed files | — |
| `context-files` | Phone attachment routes are now listed one by one | 3 |
| `app-pages`, `app-catalog`, `app-runtime` | Owner-only application rows and `requireOwner` calls are removed; phone application and page routes are listed one by one | 3 |
| `remote-collaboration` | `requireOwner` removed from pairing and private network; node files | 3 |
| `extensions` | `requireOwner` removed; refusal now from the central check | 3 |
| `settings`, `agent-definitions` | Person picture and avatar routes are phone routes read with a phone credential | — |
| `collaboration` | One integration test registers GraphQL without the gate (refused now) | 5 |

Unaffected areas:

- No route, GraphQL field, file reply or phone screen of theirs changes; the desktop app and agents use an owner
  credential, which every list change leaves as it was: every runtime group, `agent-runs`, `agent-tools`,
  `mcp-and-tool-lists`, `streaming`, `conversation-view`, `run-history`, `teams`, `orgs`, `memory`, `projects`,
  `computers`, `skills`, the other groups.
- `server-lifecycle`, `migrations`: no startup order, stored data or migration changes.

Search (run in `autobyteus-server-ts` unless said):

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `requireOwner` | `grep -rn "requireOwner" tests` | none by name (the hits are the vault's `requireOwners`); by behavior the resolver tests below |
| Resolver methods that lose the `@Ctx` argument | `grep -rln 'kind: "phone"' tests` | `application-packages-resolver`, `application-listing-resolver`, `pairing-settings-resolver`, `application-resolver-unavailable` |
| `PHONE_WEBSOCKET_ROUTES` | `grep -rn "PHONE_WEBSOCKET_ROUTES" tests` | `node-route-permissions`, `node-access-boundaries`, `request-origin-and-phone-routes` |
| `isOwnerAction`, `OWNER_APPLICATION_ACTIONS` | `grep -rn` over `tests` | none |
| `registerGraphql` (now refuses a request without identity) | `grep -rln "registerGraphql(" tests` | `search-content-http.e2e`, `team-communication-api.integration`, `run-file-changes-api.integration`, `extensions-routes` |
| Phone credentials in any test | `grep -rlnE 'mra_\|pairPhone\|pairing-exchanges' tests` | the files below that drive a phone |
| `sentByPhone`, `unreachable-operations.json` | `grep -rln` over `autobyteus-web` and `scripts` | `mobileBuildChecks.spec.ts`, `demoImportBoundary.spec.ts` |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `tests/e2e/node-access/phone-owner-boundary.e2e.test.ts` | node-access | Add | AC-002, AC-006, AC-008; NAS-86, NAS-94..97 | Written first, failing on the base |
| `tests/e2e/node-access/phone-list-surface.e2e.test.ts` | node-access | Add | AC-001, AC-003 | Every unlisted operation from the schema and every unlisted registered route; nothing covered a whole surface |
| `tests/architecture/others/phone-permissions-match-phone-page.test.ts` | others | Add | AC-004 | The list and the phone page must not drift |
| `tests/architecture/others/node-access-boundaries.test.ts` | others | Needs Update | AC-010 | The list's new home; import rules for the new files |
| `tests/unit/node-access/node-route-permissions.test.ts` | node-access | Needs Update | REQ-001 | Deny by default for phones replaces the owner-action rows |
| `tests/e2e/node-access/node-access-model.e2e.test.ts` | node-access | Needs Update | NAS-86 | Its vault case named no scenario |
| `application-packages-resolver`, `application-listing-resolver`, `pairing-settings-resolver`, `private-network-resolver` (the phone cases), `peer-node-offer-resolver` (context argument) | app-catalog, remote-collaboration | Replace | NAS-61, NAS-08, AC-009 | The refusal leaves the resolver method; the same cases run over `/graphql` |
| `search-content-http.e2e`, `team-communication-api.integration`, `run-file-changes-api.integration` | file-explorer, collaboration, user-files | Needs Update | REQ-001 | They sent GraphQL with no identity; now they register test owner access |
| `request-origin-and-phone-routes.e2e` | remote-access | Needs Update | REQ-001 | Imports the phone WebSocket list from its old owner |
| `context-file-size-limits-built-server.e2e` | context-files | Needs Update | AC-003 | A phone's request to an unregistered path is now 403, not 404 |
| `phone-access-running-routes.e2e` | remote-access | Needs Update | REQ-001 | Its test-only probe route was unlisted |
| `mcp-gateway-owner-routes.integration` | mcp-and-tool-lists | Needs Update | — | A comment named the removed rule |
| `mobileBuildChecks.spec.ts` | phone | Needs Update | AC-004 | `sentByPhone` and `phoneOperations` |
| `extensions-routes`, `voice-input-routes`, `application-owner-actions-route`, `application-page-*`, `application-package-files-route`, `application-resolver-unavailable`, `person-picture-access`, `definition-avatars`, `node-files.e2e`, `search-files-through-gate.e2e`, `private-network-two-server.e2e`, `application-owner-actions-and-link-trust.e2e`, `application-listing-lifecycle.e2e`, `application-listing-contract-cut.e2e`, `application-agent-conversation.e2e`, `user-file-replies` | several | Still Valid | AC-009 | The same answers are expected from the new rule; run to show it |
| The phone probe (`autobyteus-web/tests/e2e/phone`, `test:e2e:mobile-shell`) | phone | Still Valid | AC-005 | No phone screen changes. It runs built `dist/app.js` nodes, so their logs show any refusal |

- Selected to run: IMP-03 to IMP-08 below.

## Checks Run

Environment unless said: macOS (Darwin 25.5.0 arm64), Node v22.23.1, pnpm 10.28.2, clean environment. Evidence files are
in `evidence/`, with the home and temp folders replaced by `<home>` and `<temp home>`.

| Check ID | Command Or Steps | Commit Tested | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `vitest run tests/e2e/node-access/phone-owner-boundary.e2e.test.ts` (server) | `c03f4586ad` (base, with the test) | the base's gate and file replies | AC-002, AC-006 | `Fail`, as intended | `IMP-01-base-failing-tests.log` | `Tests  7 failed (7)` |
| IMP-02 | `vitest run` of the probe copied as `IMP-02-base-probe.ts.txt` | `c03f4586ad` | workspace above the data folder, skill file operations | UC-004, REQ-005 | `Pass` (the gaps exist) | `IMP-02-base-workspace-and-skill-paths.log`, `IMP-02-base-probe.ts.txt` | the `PROBE` lines |
| IMP-03 | `vitest run` of 240 server files: groups `node-access`, `remote-access`, `file-explorer`, `workspaces`, `user-files`, `extensions`, `app-catalog`, `others`, the phone-credential tests and every changed test (full list in the evidence header); then the 2 failed files after fixing their test setup | `ad5b04f6dd` | whole server side of the change | AC-001 to AC-004, AC-006, AC-008, AC-009 | `Pass` after rerun | `IMP-03-server-affected.log` | first run `3 failed` in `phone-access-running-routes` and `team-communication-api`; rerun `8 passed (8)` |
| IMP-04 | (a) the two new E2E suites, `node-access-boundaries`, `extensions-routes`; (b) 7 suites that assert a GraphQL refusal | (a) `ad5b04f6dd` plus the uncommitted log line that became `79bd8d7bae`; (b) `79bd8d7bae` | `graphql-operation-permissions.ts` | AC-001, AC-002, NA-13 | `Pass` | `IMP-04-phone-refusal-tests.log` | `Tests  23 passed (23)`; `Tests  45 passed \| 88 skipped (133)` |
| IMP-05 | `pnpm -C autobyteus-server-ts typecheck`; `pnpm -C autobyteus-server-ts build` | typecheck: content of `79bd8d7bae` before its commit; build: `79bd8d7bae` | server | — | `Pass` | `IMP-05-server-typecheck.log` | `production errors: 0; test-file errors: 773 in 265 files (baseline ...)`; both smoke checks |
| IMP-06 | `pnpm -C autobyteus-web typecheck`; `vitest run mobileBuildChecks.spec.ts demoImportBoundary.spec.ts` | `79bd8d7bae` | web scripts and the demo record | AC-004 | `Pass` | `IMP-06-web-typecheck-and-specs.log` | `production errors: 0`; `Tests  12 passed (12)` |
| IMP-07 | `scripts/check_licensing.py`, `scripts/check_repository_artifact_hygiene.py`, `pnpm check:test-catalog`, `pnpm check:module-cycles --ticket` | `79bd8d7bae` | the committed tree | — | `Pass` (cycles: see the disposition above) | `IMP-07-gates.log` | `new reciprocal folder pairs: 0` |
| IMP-08 | `pnpm -C autobyteus-web test:e2e:mobile-shell` on built nodes, in three runs: the full probe (stopped at MSP-112 by an application restart), then the cases that had not passed with `--cases=` (the second run ended at the application cases until `autobyteus-application-frontend-sdk` was built); then MSP-111 to 114 against the base server; then every node log searched for refusals | `79bd8d7bae` | the phone bundle against the node's new rules | AC-005, UC-001 | `Pass` for the node's rules; 1 probe case failed (below) | `IMP-08-phone-probe.log`, `IMP-08-phone-probe-refusals.log` | 175 cases passed; `lines with NODE_ROUTE_NOT_PERMITTED or NODE_FILE_CLOSED_TO_PHONE: 0` in each run |

- Base merged this round: `No`. `origin/personal` has moved to `8a5a843427` (release bump) since the base `dd3f17beb8`.

- Not run, and why:
  - AC-007, a Docker node: needs a test-owned container from the branch's image (API/E2E).
  - AC-006 on Linux: only macOS here.
  - Fresh-start build: `autobyteus-web/scripts/` changes, and `RELEASE.md` gives that proof to API/E2E before the merge.
  - Suites gated on a live CLI or a container engine, among them `remote-delegation-two-server.e2e`,
    `computer-desktop-live.e2e`, `application-computers-live.e2e`.
  - The full server and web suites.
  - Phone probe cases MSP-98, MSP-106 and MSP-107: they need a real model.
  - No probe case opens the node's desktop screen (`/ws/node-desktop`), and that screen is unavailable on macOS.

**What IMP-08 proves and does not.** No node refused a phone request for the route list or the file rule while 175 cases
drove the phone page, first open of an application after a page load included. It does not show each listed route being
used: successful requests are not logged at the probe's log level. The browser answers `GET /rest/voice-input` (dictation
cases) and, in MSP-39-1, the transcription and agent-conversation requests itself, so those calls did not reach a node
there.

**The one failing case, MSP-114.** A video referenced in a Team's messages never shows as a `video` element in the
reference viewer. It is the desktop window with the owner's credential, not a phone screen. It failed twice on this branch
and the same way on the base server (the 15 changed server sources at `dd3f17beb8`, rebuilt, then restored), so this
change did not cause it. Recorded as FU-782-02, urgent (a test that also fails on the base).

## Frontend Rendered-Result Check

`Not Applicable` for rendered change: no page, component or style changes; the two web files are a build check and a
demo record. That the phone screens still work against the new node rules is IMP-08.

## Downstream Coverage Hints / Suggested Scenarios

Each is a way the owner or a holder of the phone credential reaches the node today.

- A Docker node (AC-007): its data folder and default workspace sit elsewhere than on a desktop, so the content-folder
  list is worth a real container run.
- The phone screens IMP-08 does not drive (listed there), with the node's refusal log open: a missed entry shows only on
  the screen that uses it.
- Opening an application for the first time after a full page load on a real phone: `GetApplicationById` was hidden by a
  wrong reason in the web's record once.
- A phone opening a file an agent names in each content folder of a node with real history (agent memory, Task files,
  attachments, media).

## API / E2E / Executable Coverage Investigation And Execution Still Required

API/E2E owns independent coverage: AC-005 on its own terms, AC-006's Linux half, AC-007, the fresh-start build and its
own group pick.
