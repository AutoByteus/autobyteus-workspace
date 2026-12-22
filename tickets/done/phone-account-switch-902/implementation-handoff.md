# Implementation Handoff

`T/` is this ticket's folder, `W/` is `autobyteus-web/`, `S/` is `autobyteus-server-ts/src/`.

Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/phone-account-switch-902`, branch `codex/phone-account-switch-902`,
base `origin/personal` `e19bc82c07`. Nothing is pushed or merged.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: independent architecture review selected (Medium / High) and passed, ARCH-REV-002.
- Requirements doc: `T/requirements-doc.md`
- Investigation notes: `T/investigation-notes.md`
- Solution revision record: `T/solution-revision-record.md` (SR-010)
- Design spec: `T/design-spec.md`
- Supplemental task artifacts: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/phone-account-switch-902/ui-ux-spec.md` (normative for what is visible); `T/evidence/design/settle-rule-prototype.mjs`; `T/follow-ups.md`
- Design review report: `T/design-review-report.md`
- Architecture review revision record: `T/architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence: `N/A`

## Current Implementation Summary

- **No release (for delivery):** this ticket makes no release, neither beta nor stable. Delivery ends with the merge into
  `personal`; do not plan a beta. The user's decision of 2026-12-22, `requirements-doc.md` DEC-004 (SR-011). It replaces
  the earlier decision for a beta and changes nothing in the implementation.
- **Phone:** a screen **Accounts** (`/mobile?screen=accounts`) with the paired node's provider accounts and a switch, asked
  first, to another account already signed in on the computer. One menu on the run list: Applications, Accounts, Text size
  (demo: Text size only). `useMobileAccounts` owns the reading (3 s, given up after 5 s) and the settle rule.
- **Failed-turn cards** (phone and window): "Agents now use …" once another account is in use; on the phone a signed-out
  card says to sign in on the computer and offers **Open Accounts**.
- **Node:** `AgentRuntime.accountChangeInProgress`; `key` became a field resolver, so the phone's query never looks it up.
- **Demo:** the three account operations are listed as unreachable.
- **AR-003:** both wording fixes made in `design-spec.md`.
- Implementation cycle: `Initial`
- Implementation revision record: `T/implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-010`; `SR-011` (the release decision only, carried after IR-001)
- Related architecture-review revision IDs: `ARCH-REV-002`
- Related code-review, API/E2E and delivery revision IDs: `N/A`
- Triggering finding IDs: `AR-003` (Low, wording)

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `High`
- Design classification section: `T/design-spec.md`, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: one new contract field (read only), no change in `useAccount`, nothing stored on the phone, no new
  folder cycle. The risk stays in the settle rule (concurrency over an unreliable link) and in a credential-adjacent screen.
- Selected route: `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | The phone shows the node's accounts | `MobileMenu` → `useMobileNavigation.openAccounts` → `MobilePairedShell` → `accounts/MobileAccounts.vue`, `MobileRuntimeAccounts.vue`; `useMobileAccounts` (`CheckAgentRuntimes`, `AgentRuntimeAccounts` every 3 s) | Done |
| UC-002 | A switch by hand, asked first | Line → `MobileSwitchConfirm` → `switchTo` → `useAgentRuntimeAccount` → a reading begun after the answer → note; `forgetNodeRuntimeReading` | Done |
| UC-003 | Next message runs on the account in use | #498, untouched | Preserved |
| UC-004 | From a stopped chat to the accounts and back | Card → list → menu → Accounts → chat; `TurnFailureSegment` reads again on `nodeRuntimeReadingVersion` | Done |
| UC-005 | Refusal or lost answer: nothing claimed until the node says | `useMobileAccounts` `noteOf`, `take`, `miss`; `accountChangeInProgress` in `agent-runtime-status-service.list()` | Done |
| UC-006 | No Switch without another signed-in account | `MobileRuntimeAccounts.canSwitch`; closing line in `MobileAccounts` | Done |
| UC-007 | A signed-out card leads to the accounts | `TurnFailureSegment` → `openAccounts()` | Done |
| UC-008 | A choice made on the computer shows | Every opening reads afresh; a note never contradicts the list | Done |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- `W/composables/mobile/useMobileAccounts.ts` (new): read this first.
- `W/components/mobile/accounts/` (new, 3 files); `W/components/mobile/runList/MobileMenu.vue` (was `MobileOnThisPhoneMenu.vue`);
  `W/components/mobile/common/MobileScreenBar.vue` (moved, DD-9); `W/components/mobile/MobilePairedShell.vue`.
- `W/components/conversation/segments/TurnFailureSegment.vue`; `W/services/runContinuation/nodeRuntimeReading.ts`.
- `W/components/settings/agent-runtimes/agentRuntimesPresentation.ts` (look and name of an account, shared with the desktop).
- `S/runtime-management/agent-runtimes/`, `S/api/graphql/types/agent-runtimes.ts`.
- `W/tests/e2e/phone/mobile-accounts-902-cases.mjs` (new).

## Important Assumptions

- The node marks one listed account of a runtime active (verified in the status service), so a switch always has a "from".
- The node serves the phone page, so both are one version; the new field is not optional.

## Known Risks

- No real vendor account was used. Every account is a stand-in program's (K-5); a check with two real accounts needs the user.
- The iOS UI test was changed to open Applications through the menu and only parse-checked; it needs a simulator and a real node.
  The design's K-3 list did not name it.
- Neither phone app shell was run on a device.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Feature`
- Reviewed root-cause classification: `Missing Invariant`
- Reviewed refactor decision: `Refactor Needed Now` (DD-2, DD-6, DD-9 only)
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Notes: found on the way and fixed, inside a file this ticket changes: the card decided "on the phone" from `route.path`,
  which is `/` in the phone build (base `/mobile/`), so a real phone offered "Open Agent Runtimes" / "Open Key Vault", pages
  it does not have. It now asks `isMobileRemoteAccessRuntime()`; MSP-902-6 checks it on the built page.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes`
- Dead code found elsewhere, added to `follow-ups.md`: `None`
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied, and file-level design weaknesses were routed upstream when needed: `Yes`
- Deviations from a design principle: `None`
- Changed source implementation files stayed within size guardrails: `Yes`. Largest: status service 434 non-empty lines.
  One file delta over 220: the new `useMobileAccounts.ts` (235 lines added), one responsibility (reading loop and settle rule).
- Notes: test IDs `mobile-on-this-phone-*` are now `mobile-menu*`; `MobileMenu` emits `open-applications` and `open-accounts`.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows the approved decision: `Yes` (the choice stays in #498's accounts file; the phone stores nothing)
- Migration implementation and focused checks: `N/A`
- Deviation: `None`

## Environment Or Dependency Notes

- No new dependency. Two icons added to the phone's icon bundle (`bars-3`, `user-circle-20-solid`).
- The worktree has untracked SDK `dist/` folders from the install and from the probe's prerequisite build; they are not committed.
- Testing-guide discrepancy: the Applications phone cases (MSP-781, 789) need
  `pnpm -C autobyteus-application-frontend-sdk build` in a fresh worktree. Neither `TESTING.md` nor the probe says so;
  without it the run stops at "Build failed with 1 error: ... Could not resolve ... application-frontend-sdk/dist/index.js".
- `agent-runtimes-running-agents.e2e.test.ts` needs `pnpm -C autobyteus-server-ts test:integration:prepare` first.
  `codegen:check` rebuilds the server, so it must not run while another command uses the server's `dist/`.
- Tooling on this Mac: with the system Google Chrome as `--browser-executable`, the probe's `browser.close()` sometimes
  never resolves (Chrome's updater and crash handler keep its pipes). Playwright's bundled headless shell
  (`~/Library/Caches/ms-playwright/chromium_headless_shell-1208/...`) did not hang. The probe's own final `browser.close()`
  has no time limit.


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

## Checks Run

Evidence files are in `T/evidence/`. Product sources are the same from `91e736eb7c` on; later commits change only the
902 probe case module and the ticket's documents.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `vitest run` on the server-unit files of `runtime-management` and `others` (87 files) | 22476be607 | macOS arm64, Node 22 | status service, GraphQL types, repository scans | AC-003, AC-004, AC-008 | **Fail** (2, both outside this change) | `IMP-01-server-unit.log`, `IMP-01-base-scans.log` | `Tests  2 failed \| 723 passed (725)`; see "Red on the base" below |
| IMP-02 | `vitest run` on the 14 `runtime-management` server e2e files; one rerun after `test:integration:prepare` | 22476be607 | macOS arm64, Node 22, real studio server, stand-in vendor programs | GraphQL over HTTP, account switch paths | AC-002, AC-003, AC-008 | Pass | `IMP-02-server-e2e.log` | `83 passed \| 22 skipped` (2 gated files), then `Tests  4 passed (4)` |
| IMP-03 | `test:nuxt <232 files> --run --maxWorkers=2`: the web-nuxt files of the picked groups | 22476be607 | macOS arm64, Node 22 | phone, menu, cards, shared helpers, localization, demo coverage | AC-001 to AC-010 | **Fail** (2, red on the base) | `IMP-03-web-specs.log`, `IMP-03-base-font-audit.log` | `Tests  2 failed \| 1953 passed \| 1 skipped`; `useMobileAccounts.spec.ts (33 tests)`: the prototype's 16 cases, one more (no answer at all during a 40 s stop) and its control |
| IMP-04 | `pnpm -C autobyteus-web typecheck`; `pnpm -C autobyteus-server-ts typecheck` | c82531e2f3 | macOS arm64, Node 22 | both packages and what they reach | — | Pass | `IMP-04-typecheck.log` | twice `[typecheck] PASS`, production errors 0, test errors at baseline (85, 773) |
| IMP-05 | `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals`, `icons:check`, `codegen:check` | 22476be607 | macOS arm64, Node 22 | web sources, `generated/graphql.ts`, icon bundle | — | Pass | `IMP-05-guards.log` | five times `exit 0`; "zero unresolved findings" |
| IMP-06 | `check_licensing.py`, `check_repository_artifact_hygiene.py`, `check:test-catalog`, `git diff --check e19bc82c07 HEAD`, `check:module-cycles --ticket` | ee6d2b6f55 | macOS arm64, Node 22 | the whole tracked tree; folder dependencies | — | Pass | `IMP-06-repo-checks.log` | `no new reciprocal folder pair (exit 0)`; 2 review findings, disposed below |
| IMP-07 | `autobyteus-ios/scripts/prepare-demo-web.sh --build`; fresh clone, `pnpm install --frozen-lockfile`, hygiene, licensing, unsigned `build:electron:mac -- --arm64` and its two verify steps | `c82531e2f3` | macOS arm64, Node 22 | demo list, `generated/graphql.ts`, the web and desktop build | DEC-010 | Pass | `IMP-07-demo-build.log`, `IMP-07-fresh-build.log` | `The demo answers all 284 compiled operations`; `FRESH PASS` |
| IMP-08 | phone probe `test:e2e:mobile-shell --cases=...`: MSP-902-1 to 10, 60 to 66, 74, 83-1 to 6, 816-1, 2; then 781-1 to 8, 789-1, 2; then 902-5 again | `22476be607`; 902-5 on `c82531e2f3` | macOS arm64, headless Chromium 1208, production phone bundle, real node, stand-in vendor programs | the whole phone change on the built page | AC-001 to AC-010 | Pass (36 cases) | `IMP-08-phone-probe.log`, `IMP-08-phone-probe-applications.log`, `IMP-08-phone-probe-limit.log`, `IMP-08-phone-wire.json` | every case `Pass`; the first log ends in `Fail` because the Applications cases stopped at a missing SDK build (see Environment), and the second log is their run |
| IMP-09 | screenshots from IMP-08, looked at and compared with the references | as IMP-08 | 390 and 360 px, tablet width | screens and cards | AC-001, AC-002, AC-005, AC-009 | Pass | `IMP-09-MSP-902-*.png` (15) | menu with three different "A"; question; note; busy refusal; neutral lines while unknown; "Can't reach"; both cards before and after; tablet; Largest; Chinese |

- Module-cycle review findings (gate exit 0, no new reciprocal pair): the two edges the design accepted,
  `components/mobile` → `components/settings` and `composables/mobile` → `services/runContinuation`. At depth 3 the second
  finding also lists `components/settings/agent-runtimes` and `components/workspace/tools` as newly inside the cyclic group.
  Their parent folders are in it already at depth 2 (unchanged, 95 members). The design's wording, "cyclic already", is
  exact at depth 2 only; for the reviewer to judge.
- Red on the base (do not investigate again):
  - `node-access-boundaries.test.ts`: on the current base `08e2a74b86` it fails for exactly `[ 'NAS-86' ]`, on purpose
    until autobyteus-782 (DEC-014 of autobyteus-910; already reported as FU-910-06). On `e19bc82c07` it names NAS-83 to 89.
  - `team-stream-clients-wait-for-connected.test.ts` (two e2e files of this group) and `app-font-size-fixed-px-audit`
    (2 cases): red on `e19bc82c07`, pass on `08e2a74b86`.
  - `follow-ups.md`: FU-902-04 and FU-902-05 are closed by the Solution Designer.
- Base merged this round: `No`. `origin/personal` is at `08e2a74b86` (1.5.20-beta.10), ahead of this branch's base.
  A trial merge (`git merge-tree`) of `c82531e2f3` with it is clean, and no file is changed on both sides.
- Not run, and why:
  - the server Docker image and the builds for other operating systems (signing needs the runner); Android does not read
    `generated/`;
  - the iOS UI test `ApplicationsRealNodeUITests.swift` (needs a simulator build and a real node; only parse-checked);
  - either phone app shell on a device or simulator;
  - anything with a real vendor account (needs the user, K-5);
  - the desktop's failed-turn probes (`turn-failure-desktop-probe.mjs`, `turn-failure-demo-probe.mjs`): the window's card is
    covered by `TurnFailureSegment.spec.ts` only;
  - the runtime-management client integration tests and `agent-runtimes-settings-probe.mjs` (vendor clients and the
    desktop page's behavior are unchanged; the page's spec `AgentRuntimesManager.spec.ts` ran in IMP-03).

## Frontend Rendered-Result Check

- Affected surfaces / journeys: the phone's run list menu, the Accounts screen (one pane and two), the question sheet, the
  failed-turn cards (UXJ-001 to 007).
- Approved references: `ui-ux-spec.md` (VIS-01 to 51, "Rules", "Visual Language"), `requirements-doc.md`.
- Reused: `MobileScreenBar`, the phone's sheet pattern, the desktop page's account looks and words
  (`agentRuntimesPresentation`), the card's buttons.
- Surface used (`TESTING.md`, phone probe): the production phone bundle served by a real node with stand-in vendor
  programs, headless Chromium, 390 and 360 px and a tablet width.
- Inspected on screen: the menu (standard and Largest, three different "A"); the list at 390 and 360 px and Largest text
  (long emails wrap, nothing cut); the question (phone, tablet, Largest); the switched note; refusals (busy, couldn't
  check); the lost answer; not reachable with Retry; the signed-out card before and after a switch; the limit card before
  and after; Chinese; the tablet's two panes with the marked row and no back arrow.
- Compared with VIS-02, 07, 09 and 30: the list's layout, "Switch" after the email, and the card's account and reset
  line before and after a switch match.
- Found and corrected: the phone card chose its wording by `route.path` (wrong in the built phone app); on the signed-out
  card the third button squeezed the other two, so, in the phone's stylesheet only, `.tf-actions` buttons do not wrap their words and the third takes its
  own full-width row (VIS-25).
- Check IDs: IMP-08, IMP-09.
- Not looked at on screen: the sentence on the window's (desktop) card, a relayed node's lines and "–" for no sign-in,
  and the first opening before the node has checked ("Checking…", grey bars). These are covered by component specs only.
  Neither app shell was run on a device or simulator.

## Downstream Coverage Hints / Suggested Scenarios

- A real link that drops during a switch (Wi-Fi off, app put in the background for longer than the switch takes): the
  probe drops requests in the browser, not on a network.
- Two phones, or a phone and the window, switching the same runtime at once.
- A node behind a relay, to see the lines without emails and without Switch on a built page.
- The window's failed-turn card after a switch ("Agents now use …") in the desktop app.
- With the user only: a switch between two real accounts, then a message to a stopped agent (K-5).
- `MSP-902-10-wire.json` in a probe run holds everything the phone sent and received.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Everything above is implementation self-checking. API/E2E still owns independent coverage: the acceptance criteria
AC-001 to AC-010, the iOS UI test on a simulator, the app shells, and the confidence score. Source review comes first.
