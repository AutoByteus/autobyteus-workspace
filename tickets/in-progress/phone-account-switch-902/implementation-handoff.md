# Implementation Handoff

`T/` is this ticket's folder, `W/` is `autobyteus-web/`, `S/` is `autobyteus-server-ts/src/`.

## Test Impact Plan

Written before the first code change, from `TEST-CATALOG.md` at `e19bc82c07`.

Picked groups:

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `phone` | The Accounts screen, the run list's menu, navigation, the shell, `useMobileAccounts`, probe cases | 3: the Applications button and the ⋮ go |
| `runtime-management` | `AgentRuntime.accountChangeInProgress`, `key` looked up on request, the desktop's account lines use shared look and name helpers | 5: a shared GraphQL type gains a field |
| `conversation-view` | Both failed-turn cards say which account is used; Open Accounts | 3: a replaced sentence |
| `agent-runs` | `nodeRuntimeReading` gets a readable version (`services/runContinuation`); its failed-turn probes read the card | — |
| `web-shell` | New and renamed localization keys | 3: keys renamed |
| `build-release` | Three operations the demo must answer or list (TESTING.md, "GraphQL operations") | — |
| `ios-app` | Its real-node UI test taps the run list's Applications button, which goes (not in the design's K-3 list) | 3 |
| `others` | Every ticket; includes the codegen comparison | — |

Unaffected areas:

- How runs start, stop and stream is unchanged (`useAccount`, `stopOutdatedRuns` and run events are not touched): every `*-runtime` group, `runtime-switch`, `streaming`, `teams`, `orgs`, `collaboration`, `run-history`, `restart-resume`.
- No new route, permission, credential or stored data: `node-access`, `remote-access`, `migrations`, `server-lifecycle`.
- The Applications page itself is unchanged, only the way to it: `app-pages`, `app-catalog`, `app-runtime`.
- Nothing of theirs is touched: the other groups.

Search: every name the change removes or renames, and every owner it changes.

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `mobile-applications-button`, the accessible name of that button | `grep -rn` over tests, probes, iOS and Android | `MobileRunList.spec.ts`, `mobile-applications-{781,816}-cases.mjs`, `ApplicationsRealNodeUITests.swift` |
| `MobileOnThisPhoneMenu`, `mobile-on-this-phone-*`, `mobile.onThisPhone.*` | same | `MobileOnThisPhoneMenu.spec.ts`, `MobileRunList.spec.ts`, `mobileSettingsCatalog.spec.ts`, `mobile-run-settings-cases.mjs` |
| `turnFailure.signedOut.guidanceOther`, `…Unknown`, the card's guidance | same | `TurnFailureSegment.spec.ts` |
| `key` on the class `AgentRuntime` / `toAgentRuntime` | same | `agent-runtimes-resolver.test.ts` (reads `key` from the resolver's rows) |
| `lookOf`, `tellsApart`, `nameOf`, `MobileScreenBar`'s path, the variable `generation` | same | none |
| `UseAgentRuntimeAccount`, `CheckAgentRuntimes` (now also used by the phone) | same | `AgentRuntimesManager.spec.ts`, `useAgentRuntimes.readOnly.spec.ts`, `NotificationCenter.automation.spec.ts`, `mobileBuildChecks.spec.ts` |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `agent-runtimes-resolver.test.ts` | runtime-management | Needs Update; Add | AC-008 | `key` is now a field resolver; add: executed through the schema, `key` is not looked up unless selected, and the new field |
| `runtime-accounts.test.ts` | runtime-management | Add | AC-003, AC-004 | `accountChangeInProgress` in `list()` during a switch, a refusal and a removal |
| `runtime-accounts-graphql.e2e.test.ts`, `agent-runtimes-graphql.e2e.test.ts` | runtime-management | Still Valid | AC-008 | The same schema over real HTTP; run as regression |
| `AgentRuntimesManager.spec.ts` | runtime-management | Still Valid | REQ-001 | Must stay green unchanged after the extraction |
| `agentRuntimesPresentation.spec.ts` (new) | runtime-management | Add | REQ-001 | Look and name of an account |
| `useMobileAccounts.spec.ts` (new) | phone | Add | AC-001 to AC-005, AC-007 | Reading loop and settle rule with fake time: the prototype's 16 cases and its control |
| `MobileAccounts.spec.ts` (new) | phone | Add | AC-001, AC-002, AC-006 | Lines, bare lines, question, note, not reachable |
| `useMobileNavigation.spec.ts`, `useMobileSubjectRestore.spec.ts` | phone | Needs Update (add cases) | AC-005 | Screen `accounts`, its parent on reload, no run to restore |
| `MobileOnThisPhoneMenu.spec.ts` → `MobileMenu.spec.ts` | phone | Replace | AC-009 | Renamed; the rows Applications and Accounts, the mark, the demo, text-size letters |
| `MobileRunList.spec.ts` | phone | Needs Update | AC-009 | The Applications button is in the menu |
| `mobile-applications-{781,816}-cases.mjs`, `mobile-run-settings-cases.mjs` | phone | Needs Update | AC-009 | Open Applications and Text size through the menu |
| `MSP-902-<n>` (new case module) | phone | Add | AC-001 to AC-010 | The production phone bundle against a real node with stand-in vendor programs |
| `TurnFailureSegment.spec.ts` | conversation-view | Needs Update; Add | AC-005, DC-7 to DC-9 | The sentence on both cards, Open Accounts, reading again after a switch |
| `nodeRuntimeReading.spec.ts` | agent-runs | Needs Update (add case) | AC-005 | The version changes when readings are forgotten |
| `turn-failure-*.mjs`, `mobile-turn-failure-cases.mjs` | agent-runs, phone | Still Valid | AC-005 | No account is involved there; the phone cases run as regression |
| `mobileSettingsCatalog.spec.ts` | web-shell | Needs Update | AC-009 | Keys `mobile.menu.*` |
| Other `localization` specs | web-shell | Still Valid | AC-009 | zh-CN consistency over the new texts |
| `mobileBuildChecks.spec.ts` | build-release | Still Valid (list entries change) | DEC-010 | Fails until the demo lists the three operations |
| `ApplicationsRealNodeUITests.swift` | ios-app | Needs Update; not run here | AC-009 | Gated: needs a simulator build and a real node |
| `tests/architecture/others/*` | others | Still Valid | — | Codegen comparison and architecture rules |

- Selected to run: see Checks Run.
