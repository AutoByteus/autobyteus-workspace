# Investigation Notes: switch provider accounts from the phone

## Investigation Meta

- Package: `phone-account-switch-902`; Task `autobyteus-902`
- Worktree / branch: `/Users/normy/autobyteus_org/autobyteus-worktrees/phone-account-switch-902`, `codex/phone-account-switch-902`
- Base: `origin/personal` @ `e19bc82c07` since 2026-12-22 (requirements phase: `2adb47d78c`); finalization target: `personal` on `origin`
- Current solution revision: SR-013
- Authorities read: requirements-engineering.md, ticket-scope.md, finding-the-cause.md, project-documents.md, handoff.md; for the design: design-principles.md, design-examples.md, `DESIGN.md`, `TESTING.md` except its last part (2026-12-22)
- Status: design phase. E-01 to E-11 were read in the code at the base revision; only the two prototypes in `evidence/design/` were run. No product test was run

## Evidence

| ID | Source | Finding |
| --- | --- | --- |
| E-01 | `autobyteus-web/components/mobile/**` | No phone component reads or shows runtime accounts. |
| E-02 | `autobyteus-server-ts/src/api/graphql/types/agent-runtimes.ts`, `runtime-management/agent-runtimes/agent-runtime-status-service.ts` (`useAccount`), `autobyteus-web/composables/settings/useAgentRuntimes.ts`, `AgentRuntimeAccounts.vue` | The server has all that a switch needs: the list with `accountsMode`, `active`, `email`, `organization`, `state`; `useAgentRuntimeAccount` checks the sign-in live, writes the choice, then stops the running agents of that runtime and returns how many were at work and how many did not stop. Refusals: `ACCOUNT_NOT_SIGNED_IN`, `ACCOUNT_SIGN_IN_UNREADABLE`, `AGENT_RUNTIME_BUSY`, `AGENT_RUNTIME_NOT_INSTALLED`, `ACCOUNTS_UNREADABLE`, `ACCOUNT_NOT_FOUND`. The desktop page polls every 2 s while busy, otherwise every 10 s. It asks nothing before a switch. |
| E-03 | `components/conversation/segments/TurnFailureSegment.vue` | The failed-turn card is shared. On the phone "Open Agent Runtimes" of the signed-out card is hidden, because the phone has no such page. After a switch the signed-out card says "Agents now use {email}. Continue to use it."; the limit card then says "Switch the model, or continue later." (#498 design, L-16). |
| E-04 | `src/api/security/node-route-permissions.ts`, `src/api/graphql/owner-access.ts`, `agent-runtimes.ts` | GraphQL as a route is open to phones, and the agent runtimes' operations have no owner check. A phone credential can therefore already switch, and can also add, sign in, end a sign-in and remove. `requireOwner` refuses such calls elsewhere (application packages, extensions, pairing). The sign-in terminal's WebSocket is not among the phone's routes. |
| E-05 | `useAgentRuntimes.ts` (`accountResult`) | When the request throws, for example because the connection dropped, the result is `ACCOUNT_ACTION_FAILED` ("That didn't work. Try again.") and the list is not read again at once, although the node may have switched. |
| E-06 | `autobyteus-web/docs/remote_access.md`, `components/mobile/{runList/MobileRunList,connection/MobileConnectionSheet,MobilePairedShell}.vue`, `composables/mobile/useMobileNavigation.ts` | The phone's main screen is the run list. Its bar has the node's name (opens the node sheet: state, Switch node in the apps, Unpair), Applications, and a ⋮ menu for this phone's own settings. Screens are entries of `/mobile`'s query, so Back walks them. Tablets show two panes. The demo has sample data and leaves Applications out. A run on another node keeps that node's chip. |
| E-07 | Same document | The node serves the phone page, so a node update brings this feature to the apps without a new app build. |
| E-08 | `runtime-account-actions.ts` (`change`), `agent-runtime-status-service.ts` (`useAccount`, `checkAll`, `list`) | `row.changingAccount` is set in the same step that accepts a switch, before the first wait, and cleared in `finally` before the answer. A check skips a row that is changing. `list()` doesn't report the flag. Before the first check a row has `installed = false`, `checkedAt = null` and states `notApplicable`; a version-only check sets `checkedAt` without a sign-in state. |
| E-09 | `agent-runtimes.ts` (`agentRuntimes`), `provider-relay-access.ts`, `autobyteus-ts/src/secrets/{shared-vault-client,shared-vault-https}.ts` | The list awaits the DeepSeek key's description for every reading. With a connected shared Key Vault that is off and no key held, that takes up to 5 s. |
| E-10 | `graphql/queries/agentRuntimesQueries.ts`, `agent-runtimes.ts` (`toOperation`, `toKey`) | The desktop's query returns installer commands and output (which can name folders), the key's label and the vault's address. |
| E-11 | `plugins/30.apollo.client.ts` | The Apollo client has no retry. The first conclusion, "a request is sent once", was wrong: it left out the browser, see E-16. A request's signal is passed on (`useBackgroundTaskPanelView.ts` uses it). |
| E-12 | `evidence/design/settle-rule-prototype.{mjs,txt}` | The settle rule in simulated time: 16 of 16 cases true (four added for AR-002); without the new field the control case ends with a wrong note. |
| E-13 | `evidence/design/lazy-key-prototype.{cjs,txt}` | With the installed GraphQL libraries, a field resolver that alone defines `key` isn't called by a query that leaves `key` out. |
| E-15 | `evidence/design/screen-bar-placement.{sh,txt}`; the review's `planned-imports.sh` | `MobileScreenBar.vue` has 10 users in `applications` and `views` and none in its own folder. In `components/mobile/common/` it makes no new two-way folder pair. |
| E-16 | `evidence/api-e2e/API-13-*`; `code-review-report.md`, CR-002; `evidence/design/repeated-switch-prototype.{mjs,txt}` | Chromium sends a request again by itself, a POST too, when a connection it had used before breaks without an answer. On the Android app it did so in 6 of 6 runs opened again after about 15 to 75 s; in the 5 of them where the computer had chosen meanwhile, that choice was replaced. In none of 2 after about 5 min; iOS not tried. The switch was held at 15 s for these runs; how long a real one takes was not measured. Without a second choice in that minute the repeat changes nothing: the account is in use already, and only runs on another account are stopped. In the prototype an ID per tap handles a repeat of what the node heard, and only ending the request in the page handles one the node never heard; both together give the right account in all three breaks. |
| E-17 | `runtime-status-row.ts`, `agent-runtime-status-service.ts` (`useAccount`); callers of `useAgentRuntimeAccount` | The operation has two callers, `useMobileAccounts.ts` and the desktop's `useAgentRuntimes.ts`. A repeat during the switch meets `changingAccount` and is refused `AGENT_RUNTIME_BUSY`; the phone could say so until its next reading, at most about 3 s later, removes the note. No operation of the node's GraphQL API recognizes a repeat today. |
| E-14 | `components/mobile/runList/{MobileRunList,MobileOnThisPhoneMenu}.vue`, `localization/messages/*/mobileOnThisPhone.ts` | The run list's ⋮ holds only Text size; Applications is a button in the bar, hidden in the demo. |

## Structural And Payload Surface Inventory

- Structural surfaces: the runtimes' GraphQL operations (one new field, the key on request), the phone's navigation, the shared card, the shared reading of runtimes.
- Persistence: none. Security boundary: unchanged (E-04; FU-902-01).

## Product Design Request Context

- Request: Present. Ryan: "I don't know how the UI will look like on the phone … send a message to the product team again to work on it."
- Request artifact: `product-design-request.md`
- Sent 2026-12-22 to a new Product Team run: team `product_team_95c2c98ac1ee4401966e25a26ad63274`, designer `product_ui_ux_designer_180db3ff45414e9991f27f8b10baf357`. The #498 designer's run was closed with that Task and could not take it.
- Design repository: `/Users/normy/autobyteus_org/autobyteus-web-design`; final design `e4da8253` on `personal`, 2026-12-22

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Resolution | Status |
| --- | --- | --- | --- | --- |
| R-1 | Risk | The phone loses the answer of a switch (E-05) | REQ-004, AC-004; design-spec.md, the settle rule | Designed |
| R-2 | Unknown | Whether checks on two real accounts are possible for all four providers | With the user, at validation; never his accounts without him | Open |
