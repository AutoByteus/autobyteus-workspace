# Implementation Handoff (autobyteus-782)

A paired phone may now do only what one list says (GraphQL, REST, WebSocket). AutoByteus's own secrets are closed to
it: the data folder except the content folders, the system's process information, and a Docker or WSL node's server
packages. Branch `codex/autobyteus-782-phone-owner-boundary`, code at `4c7de0e943`, local only:
**the repository is public, so push nothing before the fix is on `personal`** (the branch's upstream is
`origin/personal`; take care with a plain `git push`).

## Upstream Artifact Package

All paths are in `tickets/in-progress/autobyteus-782-phone-owner-boundary/`.

- Upstream review applicability and handoff-rule result: architecture review selected (Medium / High); ARCH-REV-004 Pass for the design, ARCH-REV-005 Pass for SR-006.
- Requirements doc: `requirements-doc.md` (SR-006)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec: `design-spec.md`
- Supplemental task artifacts: `evidence/` (the Solution Designer's probes), `follow-ups.md`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report: `code-review-report.md`, `code-review-revision-record.md` (CRR-001; CRR-003 for IR-003)

## Current Implementation Summary

IR-003 changes no code. SR-006 says the node's existing request log is not part of QR-001's promise (CR-003); a refused
file request writes no log line of its own, so `4c7de0e943` meets the new text. What is below is IR-002 and still
stands. The open work is API/E2E's case API-13.

- `api/security/phone-permissions.ts` is the one list: registered REST routes as `METHOD pattern` (HEAD counts as GET),
  WebSocket routes, 44 queries and 16 mutations.
- `node-route-permissions.ts`: a listed route is open to owner and phone, every other to the owner only. The owner-action
  lists are gone.
- `api/security/graphql-operation-permissions.ts` checks every `Query` and `Mutation` field of the served schema before
  its resolver runs. The 31 `requireOwner` calls are gone. Each refused field is one log line naming it.
- `node-files/phone-file-access.ts` decides which file is closed to a phone (file-system identity, not path text). Its
  callers are the user-file reply, `fileContent`, `folderChildren`, `searchFiles` and the file explorer WebSocket.
  Since IR-002 it judges the file that opens: a path whose real path is missing or names another file is closed, as is
  anything on the process file system (`statfs` type `0x9fa0`) and in `/home/autobyteus/server-packages`. Only the
  `stat` of the given path may answer "not closed" for a missing file; every later error closes. A node without the
  server packages folder looks for it once, not for every file (`4c7de0e943`, see judgment call 11).
- Web: `unreachable-operations.json` says which operations the phone page sends; `mobile-build-checks.mjs` reads it, and a
  server architecture test keeps it equal to the server's list.
- Docs: node access model (NA-2, NA-7, NA-15, NAS-94 to NAS-98, what stays reachable), remote access, application docs,
  glossary, the backend authorization future ticket; six places that still described the old rule (CR-002).

- Implementation cycle: `Rework`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-003`
- Related solution revision IDs: `SR-003`, `SR-004`, `SR-006`
- Related architecture-review revision IDs: `ARCH-REV-004`, `ARCH-REV-005`
- Related code-review revision IDs: `CRR-001`, `CRR-002`, `CRR-003`
- Related API/E2E / delivery revision IDs: `API-REV-001`
- Triggering finding IDs: `CR-001`, `CR-002`; IR-003: `CR-003`

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `High`
- Design classification section / evidence reference: design spec, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: it changes the security boundary of every node and the default for phones. IR-002 changes one
  source file's behavior (`phone-file-access.ts`), two comments and docs.
- Selected route: `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Every phone screen works as before | Listed routes and root fields pass both checks | See IMP-16, IMP-19 and "Not run" |
| UC-002 | A phone credential cannot run an operation the phone page does not have | `graphql-operation-permissions.ts`, `phone-permissions.ts` | Refused before the resolver; proven for every unlisted field of the schema, alias, fragment and mixed request |
| UC-003 | An unlisted REST or WebSocket route is refused | `node-route-permissions.ts` | 403 `NODE_ROUTE_NOT_PERMITTED` for every unlisted registered route and for unmatched paths |
| UC-004 | The data folder's own files cannot be opened | `phone-file-access.ts` and its callers | 403 / `NODE_FILE_CLOSED_TO_PHONE`; link, `..`, letter case, other folder name; workspace at, in and above |
| UC-005 | Content folders inside the data folder stay readable | `CONTENT_FOLDERS`, default workspace, `applications/<id>/workspace` | One test per folder, each path taken from the code that owns it |
| UC-006 | Files outside the data folder open as before | Same reply path | Tested |
| UC-007 | The desktop app works as before | Owner passes both checks first; no phone file rule for an owner | Existing suites plus owner cases |
| UC-008 | A mentioned log of AutoByteus shows the viewer's existing message | The refusal goes through the existing reply shapes | No phone screen changed |
| UC-009 | A phone cannot read the process information or a Docker or WSL node's server packages (CR-001) | `phone-file-access.ts`; the four callers unchanged | On Linux containers: refused by path, link, workspace and a deleted file held open (AC-011, AC-012; IMP-09 fails before, IMP-13 passes). WSL not run |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- `autobyteus-server-ts/src/api/security/{phone-permissions,graphql-operation-permissions,node-route-permissions}.ts`
- `autobyteus-server-ts/src/node-files/phone-file-access.ts`, `src/api/rest/user-file-reply.ts`,
  `src/api/graphql/types/file-explorer.ts`, `src/api/websocket/file-explorer.ts`
- `autobyteus-web/scripts/mobile-build-checks.mjs`, `autobyteus-web/demo/graphql/unreachable-operations.json`
- `autobyteus-server-ts/tests/e2e/node-access/{phone-owner-boundary,phone-list-surface}.e2e.test.ts`,
  `tests/architecture/others/phone-permissions-match-phone-page.test.ts`
- IR-002: `src/node-files/phone-file-access.ts`, `tests/unit/node-access/phone-file-access.test.ts`,
  `tests/e2e/node-access/phone-closed-system-files-docker.e2e.test.ts` (gated: Docker)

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

IR-002:

7. **The REST file routes send nothing for a process file.** `/proc/<pid>/environ` reports size 0, so the three routes
   answer 200 with `content-length: 0`, to the owner too (IMP-17). `fileContent` reads it to its end, and that is where
   the phone got the credential. So AC-011's "the owner still reads them" holds there and for the deleted file, not on
   the REST routes for a size-0 file: the test asserts status 200 for the owner on those. CRR-001 recorded a REST reply
   with the credential in its body; I did not reproduce that on a running node. The new rule refuses all of them.
8. **AC-011's search is checked on `/proc/self/attr`, not `/proc/self`.** A search of `/proc/self` answers nobody, the
   owner included: the tree walk follows `root` into the whole file system (FU-782-04). The test asserts that the owner
   finds the file in `attr` and the phone does not.
9. The unit test reaches "no real path" and "another file at the real path" by spying on `fs.realpathSync.native`; the
   real case needs Linux and is the Docker test's deleted file.
10. The server packages path is a constant of the rule, as the design says; the unit test keeps it equal to the starter's.
11. **The folder's absence is remembered; please check this one.** The design says to compare with the folder "when it
    exists". Looking for it each time cost 15 to 20 ms on macOS (`/home` is mounted on demand; every other call of the
    rule takes about 0.005 ms, IMP-21). `statSync` blocks the node for that long: on every file a phone asks for, and
    once per result of a phone search (up to 50, about 1 s). Three phone probe cases failed because of it (IMP-20).
    A node that has the folder still looks it up every time. A folder that appeared after the first look would not be
    closed until a restart: the images create it at build (`docker/Dockerfile.monorepo:167`) and the WSL start script
    uses it before the server starts, and nothing else creates it.

**Module cycle review (IMP-07, IMP-14).** No new reciprocal folder pair. Three review findings, one per depth: `node-files`
joins the existing folder group (79 to 80, 246 to 247, 280 to 281) through
`phone-file-access.ts -> config/app-config-provider.ts`. Disposition: accepted. It is the dependency the design specifies
(the rule must know the data folder and its content folders), and it adds no new pair.

## Important Assumptions

- A GraphQL request reaches a resolver only with an owner or phone identity: the gate permits `/graphql` to no other
  client kind. A request without an identity is refused at the field.
- `statfs` gives `0x9fa0` for the process file system: shown in a Docker container (AC-011), not on WSL.

## Known Risks

- A phone screen that misses a list entry is the most likely defect. The equality test covers GraphQL operations only and
  does not find a wrong reason in the web's file; REST and WebSocket entries rest on the phone probe (IMP-16, IMP-19),
  which does not reach everything (below).
- What stays reachable with a phone is unchanged from the requirements: an agent started from a phone can still read the
  vault (autobyteus-441), and a phone can control the node's desktop (`follow-ups.md` FU-782-01).
- The two closed places outside the data folder were found by search; a third one would have to be added to the rule.
- Per the design, any error other than "nothing there" closes. So on a node where the server packages path cannot be
  looked at (for example `/home/autobyteus` belonging to another account that the node's user may not enter), a phone
  would be refused every file. Safe, and not tried.
- How long the rule takes on a WSL or Linux desktop node was not measured. On an ordinary Linux `/home` a missing name
  costs microseconds; a server packages folder that exists is cheap to look up.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Bug Fix` (security)
- Reviewed root-cause classification: `Duplicated Policy Or Coordination`; second, `Missing Invariant` (IR-002: the
  judged file is the opened file)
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
- Source-file size guardrails: `Yes` (no changed source file above 219 non-empty lines; no changed-line delta above 220;
  `phone-file-access.ts` is 112 lines)

## Persisted Data Transition Check

- Approved decision: `Not Affected`
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows the approved decision: `Yes`
- Migration: none. Deviation: `None`

## Environment Or Dependency Notes

- No new dependency. The mobile bundle and server must be built before the phone probe and the built-server suites.
- The application cases of the phone probe also need `pnpm -C autobyteus-application-frontend-sdk build`; without it the
  run stops when it reaches them.
- Runs were made on a shared Mac at load 10 to 46; each evidence header records it.
- A scan message `Failed to scan directory ...local-control.sock/caller.sock ENOTDIR` appears on the base too; not from
  this change.
- The Docker test needs Docker, the server image and this worktree's server package for the image's platform (command in
  the file's header). It uses its own containers on a free loopback port and removes them.
- Known red, not from this ticket: `server-package-contents.test.ts` fails in a checkout with a built `dist/`
  (`npm pack` output over `spawnSync`'s 1 MB). It already has a Task, autobyteus-894.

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

IR-002 adds: the change is in `src/node-files` (`remote-collaboration` owns that folder; its `node-files` suite ran) and
is proven by `node-access` tests. No name is renamed or removed; `isClosedToPhone`'s four callers are unchanged
(`grep -rn isClosedToPhone src`).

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
| `tests/e2e/node-access/phone-closed-system-files-docker.e2e.test.ts` | node-access | Add | AC-011, AC-012; NAS-98 | Needs Linux and a real process file system; written first, failing |
| `tests/unit/node-access/phone-file-access.test.ts` | node-access | Add | NAS-98, NAS-39, NAS-96 | The rule's answers that no route test reaches, and the path constant; ungated |
| `tests/unit/api/rest/extensions/voice-input-routes.test.ts` | extensions | Needs Update | CR-002 | A title named the removed rule |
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

- Selected to run: IMP-03 to IMP-21 below.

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
| IMP-09 | the gated Docker suite against the server package of the merged code before the rule changed | `397e94a79a` (test); package of `329d3e853a` | IR-001's file rule on Linux | AC-011, AC-012, NAS-98 | `Fail`, as intended | `IMP-09-docker-before.log` | `Tests  4 failed (4)`; `"leaked": true` on `fileContent` of `/proc/self` |
| IMP-10 | `pnpm -C autobyteus-server-ts typecheck` | `4c7de0e943` (content, before its commit) | server | — | `Pass` | `IMP-10-server-typecheck.log` | `production errors: 0; test-file errors: 773 in 265 files (baseline ...)` |
| IMP-11 | `vitest run` of `tests/architecture`, every suite with a phone credential, the `node-files` and `file-explorer` tests and the rule's unit test | `4c7de0e943` | the file rule and its callers | AC-001, AC-006, AC-008, AC-009 | `Pass`; 1 file failed for a known reason | `IMP-11-phone-and-architecture.log` | `341 passed \| 31 skipped`; the failed file is `server-package-contents` (autobyteus-894) |
| IMP-13 | the gated Docker suite against the server package of `4c7de0e943` (`docker buildx build ... --target server-package`) | `4c7de0e943` | IR-002's rule on Linux, both node kinds | AC-011, AC-012, NAS-98 | `Pass` | `IMP-13-docker-after.log` | `Tests  4 passed (4)` |
| IMP-14 | the four repository gates, as IMP-07 | `4c7de0e943` | the committed tree | — | `Pass` | `IMP-14-gates.log` | `no new reciprocal folder pair`; `check:test-catalog: ... OK` |
| IMP-15 | `pnpm -C autobyteus-server-ts build` | `4c7de0e943` (content) | server | — | `Pass` | `IMP-15-server-build.log` | `Sanitized built-module/bootstrap smoke passed`; `exit 0` |
| IMP-16 | `test:e2e:mobile-shell` on built nodes in two runs (run 1 stopped by an application restart after 72 cases; run 2 the other 104), with a preload that records every refusal the phone's browsers receive (`IMP-16-phone-refusal-tap.cjs.txt`) | `397e94a79a` | the phone bundle against the node's rules | AC-005, UC-001 | `Pass` for refusals; 3 cases failed, cause found and fixed (IMP-19) | `IMP-16-phone-probe.log`, `IMP-16-phone-refusals.log` | 173 passed; `refusalsByCode": 0` |
| IMP-17 | a throwaway node with a made-up launch credential: each file route on `/proc/<pid>/environ`, as the owner | package of `329d3e853a` | the file replies for a size-0 file | AC-011 | measurement | `IMP-17-route-probe.log` | `0 bytes` on the three REST routes; `fileContent holds credential: true` |
| IMP-18 | `vitest run tests/unit/node-access/phone-file-access.test.ts`, without and with the fix | `4c7de0e943` (content) | `phone-file-access.ts` | NAS-98 | `Pass` with the fix | `IMP-18-unit.log` | `expected 3 to be less than or equal to 1` without; `Tests  6 passed (6)` with |
| IMP-19 | MSP-08, MSP-109, MSP-117 three times over on the fixed build (`IMP-19-phone-cases-fixed.sh.txt`) | `4c7de0e943` (content) | the file rule on the phone's Files screens | AC-005 | `Pass`, 9 of 9 | `IMP-19-phone-cases-fixed.log` | three lines `MSP-08 Pass;MSP-109 Pass;MSP-117 Pass` |
| IMP-20 | the same three cases, alternating the rule of `397e94a79a` and the same build answering "never closed" | `397e94a79a` | the cause of IMP-16's failures | — | rule on: 8 of 9 failed; off: 9 of 9 passed | `IMP-20-phone-cases-compare.log`, `.sh.txt` | the six `round` lines |
| IMP-21 | time each call of the rule, 20 times each (`IMP-21-stat-timing.mjs.txt`) | — | macOS file system | — | measurement | `IMP-21-stat-timing.log` | `stat /home/autobyteus/server-packages        median 15.385 ms` |

- IMP-03 to IMP-05 and IMP-07 above are the first round's. For what the rule change and the merge reach, IMP-10, IMP-11
  and IMP-14 replace them; IMP-06 (web code) stands, only web docs changed since. IMP-08 counted refusals in node logs,
  and a node does not log a closed file, so its "no file refusal" proved nothing; IMP-16 replaces it.
- Base merged this round: `Yes`, `329d3e853a` merges `origin/personal` at `5d5d110536` (validated before: `3b9fae4914`).
  No conflicts and no file changed on both sides. Rerun plan: the whole-tree checks (IMP-10, IMP-14); no hand-resolved
  file; my suites that run an application worker are in IMP-11; the four incoming tests import only the application
  engine, so none runs code this ticket changed and none was rerun. `origin/personal` has since moved to `9705dc1c2d`
  (the v1.5.20 release records: release notes and a done ticket); not merged.

- Not run, and why:
  - WSL: that `statfs` names the process file system there is unproven (no WSL here); shown in a Docker container only.
  - AC-006's Linux half (the data folder cases on Linux) and AC-007 (a Docker node's main paths): API/E2E. The Docker
    suite covers the NAS-98 places and an ordinary file, not the data folder cases.
  - Fresh-start build: `autobyteus-web/scripts/` changes, and `RELEASE.md` gives that proof to API/E2E before the merge.
  - Suites gated on a live CLI or a container engine other than the new one, among them
    `remote-delegation-two-server.e2e`, `computer-desktop-live.e2e`, `application-computers-live.e2e`.
  - The full server and web suites.
  - Phone probe cases MSP-98, MSP-106 and MSP-107: they need a real model.
  - No probe case opens the node's desktop screen (`/ws/node-desktop`), and that screen is unavailable on macOS.

**What IMP-16 and IMP-19 prove.** In run 2 the phone's browsers (38 contexts) received 13,029 answers, and none carried
`NODE_FILE_CLOSED_TO_PHONE`, the closed-file message or `NODE_ROUTE_NOT_PERMITTED`; its 29 answers `403` were all
`REMOTE_ACCESS_DEVICE_REVOKED`, from cases that revoke a phone. Run 1 was killed before its summary: it recorded 67
answers `403` on `/graphql`, none with either code (the codes they did carry were not recorded). A refused WebSocket is
not seen by the tap; the node logs those, and run 2's node logs have no line with either code. All 176 cases passed once:
173 in IMP-16 and the other three in IMP-19, after the fix. The fix changes no answer, only how often a folder is looked
for, so the 173 stand. The probe does not show each listed route being used, and the browser itself answers
`GET /rest/voice-input` (dictation cases) and, in MSP-39-1, the transcription and agent-conversation requests, so those
calls did not reach a node.

**How the slow rule was found.** MSP-08, MSP-109 and MSP-117 passed in the first round and failed in IMP-16. The node's
answers were correct and nothing was refused, and I first took it for load. Turning the built rule off made them pass
(IMP-20), which led to the 15 to 20 ms lookup (IMP-21). What the screen does with a slow answer is FU-782-05.

**MSP-114.** A video referenced in a Team's messages did not show as a `video` element in the reference viewer in the
first round (IMP-08). It is the desktop window with the owner's credential, not a phone screen. It failed twice on this
branch and the same way on the base server (the 15 changed server sources at `dd3f17beb8`, rebuilt, then restored), so
this change did not cause it. Recorded as FU-782-02, urgent (a test that also fails on the base). It passed in IMP-16, so
it may be intermittent.

## Frontend Rendered-Result Check

`Not Applicable` for rendered change: no page, component or style changes; the two web files are a build check and a
demo record. That the phone screens still work against the new node rules is IMP-16.

## Downstream Coverage Hints / Suggested Scenarios

Each is a way the owner or a holder of the phone credential reaches the node today.

- A Docker node (AC-007): its data folder and default workspace sit elsewhere than on a desktop, so the content-folder
  list is worth a real container run.
- A Docker node after a real server update: `data-copy/` is then there with real content; the Docker suite makes its own.
- A Linux desktop node: the same process information cases as the Docker suite, on a node the desktop app started.
- A WSL node: read `/proc/self/environ` as a phone; `statfs` there is from the manual only.
- Reproducing CR-001 on a running node: use `fileContent`. The REST file routes send 0 bytes for a process file.
- A search of `/proc/self` does not answer for anyone (FU-782-04); use a smaller process folder to check the filter.
- The phone calls the probe does not send to a node (under "What IMP-16 and IMP-19 prove") and the node's desktop
  screen: a missed entry shows only on the screen that uses it. The node's log shows a refused route; a closed file is
  not logged, so look for it in what the phone receives.
- Opening an application for the first time after a full page load on a real phone: `GetApplicationById` was hidden by a
  wrong reason in the web's record once.
- A phone opening a file an agent names in each content folder of a node with real history (agent memory, Task files,
  attachments, media).

## API / E2E / Executable Coverage Investigation And Execution Still Required

API/E2E owns independent coverage: AC-005 on its own terms, AC-006's Linux half, AC-007, the fresh-start build and its
own group pick.
