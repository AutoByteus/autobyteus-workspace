# Implementation Handoff (autobyteus-782)

## Test Impact Plan

Written before changing code, from `TEST-CATALOG.md`.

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

- No route, GraphQL field, file reply or phone screen of theirs changes; the desktop app and agents use an owner credential,
  which every list change leaves as it was: every runtime group, `agent-runs`, `agent-tools`, `mcp-and-tool-lists`,
  `streaming`, `conversation-view`, `run-history`, `teams`, `orgs`, `memory`, `projects`, `computers`, `skills`, the other
  groups.
- `server-lifecycle`, `migrations`: no startup order, stored data or migration changes.

Search (run in `autobyteus-server-ts` unless said):

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `requireOwner` | `grep -rn "requireOwner" tests` | none by name (the hits are the vault's `requireOwners`); by behavior the three resolver tests below |
| Resolver methods that lose the `@Ctx` argument | `grep -rln 'kind: "phone"' tests` | `application-packages-resolver`, `application-listing-resolver`, `pairing-settings-resolver`, `application-resolver-unavailable` |
| `PHONE_WEBSOCKET_ROUTES` | `grep -rn "PHONE_WEBSOCKET_ROUTES" tests` | `node-route-permissions`, `node-access-boundaries`, `request-origin-and-phone-routes` |
| `isOwnerAction`, `OWNER_APPLICATION_ACTIONS` | `grep -rn` over `tests` | none |
| `registerGraphql` (now refuses a request without identity) | `grep -rln "registerGraphql(" tests` | `search-content-http.e2e`, `team-communication-api.integration`, `run-file-changes-api.integration`, `extensions-routes` |
| Phone credentials in any test | `grep -rlnE 'mra_\|pairPhone\|pairing-exchanges' tests` | the files below that drive a phone |
| `sentByPhone`, `unreachable-operations.json` | `grep -rln` over `autobyteus-web` and `scripts` | `mobileBuildChecks.spec.ts`, `demoImportBoundary.spec.ts` |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `tests/e2e/node-access/phone-owner-boundary.e2e.test.ts` | node-access | Add | AC-002, AC-006, AC-008; NAS-86, NAS-94..97 | Written first, failing on the base. The design step 1 and AC-002 ask implementation for these E2E tests |
| AC-001 and AC-003 cases: every unlisted GraphQL operation from the schema, every unlisted registered REST route | node-access | Add | AC-001, AC-003 | Nothing covers a whole surface today |
| `tests/architecture/others/phone-permissions-match-phone-page.test.ts` | others | Add | AC-004 | The list and the phone page must not drift |
| `tests/architecture/others/node-access-boundaries.test.ts` | others | Needs Update | AC-010 | The list's new home; import rules for the new files |
| `tests/unit/node-access/node-route-permissions.test.ts` | node-access | Needs Update | REQ-001 | Deny by default for phones replaces the owner-action rows |
| `tests/e2e/node-access/node-access-model.e2e.test.ts` | node-access | Needs Update | NAS-86 | Its vault case says GraphQL is not proven and names no scenario |
| `application-packages-resolver`, `application-listing-resolver`, `pairing-settings-resolver` (the phone cases) | app-catalog, remote-collaboration | Replace | NAS-61, NAS-08, AC-009 | The refusal leaves the resolver method; same cases over `/graphql` |
| `search-content-http.e2e`, `team-communication-api.integration`, `run-file-changes-api.integration` | file-explorer, collaboration, user-files | Needs Update | REQ-001 | They send GraphQL with no identity: now refused; register the node access gate |
| `request-origin-and-phone-routes.e2e` | remote-access | Needs Update | REQ-001 | Imports the phone WebSocket list from its old owner |
| `context-file-size-limits-built-server.e2e` | context-files | Needs Update | AC-003 | A phone's request to an unregistered path is now 403, not 404 |
| `mobileBuildChecks.spec.ts` | phone | Needs Update | AC-004 | `sentByPhone` and `phoneOperations` |
| `extensions-routes`, `voice-input-routes`, `application-owner-actions-route`, `application-page-*`, `application-package-files-route`, `application-resolver-unavailable`, `person-picture-access`, `definition-avatars`, `node-files.e2e`, `search-files-through-gate.e2e`, `private-network-two-server.e2e`, `phone-access-running-routes.e2e`, `application-owner-actions-and-link-trust.e2e`, `application-listing-lifecycle.e2e`, `application-listing-contract-cut.e2e`, `application-agent-conversation.e2e`, `user-file-replies` | several | Still Valid | AC-009 | The same answers are expected from the new rule; run to show it |
| The phone probe (`autobyteus-web/tests/e2e/phone`, `test:e2e:mobile-shell`) | phone | Still Valid | AC-005 | No phone screen changes. It drives a mocked node, so AC-005's refusal log needs a real node (below) |

- Selected to run: the Check IDs in Checks Run.
