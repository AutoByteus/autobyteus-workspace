# Delivery evidence — autobyteus-685 (followups-685), Round A, round DR-001

Checks the Delivery Engineer ran for Round A on the ticket commit `f28a43f145` (the implementer's `5b0a723b0d` and API/E2E's validation commit, which changes no code), in a **separate delivery worktree** (`followups-685-delivery`, its own install): the ticket's own worktree is shared with the implementer's Round B work, which was running e2e processes in it, and a typecheck there would rebuild the shared packages' `dist/` under those runs. `origin/personal` `b835c56f5c` had not moved since bootstrap, so there was no integration refresh and nothing merged into the ticket branch.
macOS arm64, Node v22, pnpm 10.28.2; machine load 30 to 70 during the checks. API/E2E's evidence is in `../api-e2e/` (API-001 to API-003), the implementation's in `../implementation/` (`IMP-A1-01` to `IMP-A4-02`).

| File | Check | Command | What it shows |
| --- | --- | --- | --- |
| `DEL-01-web-typecheck.log` | the web typecheck: Round A changes a web test file (`languageDetector.spec.ts`), and the implementation handoff lists only the server typecheck | `pnpm -C autobyteus-web typecheck` | at baseline: `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)`, `exit 0` |
| `DEL-01-server-typecheck.log` | the server typecheck, which covers the two changed server test files (the implementation's own run is on the same test code) | `pnpm -C autobyteus-server-ts typecheck` | at baseline: `production errors: 0; test-file errors: 971 in 298 files (baseline 971 in 298 files)`, `exit 0` |
| `DEL-02-language-detector-spec.log` | the one cheap spec of the round, run on delivery's own tree | `NUXT_TEST=true pnpm -C autobyteus-web exec vitest run utils/highlighting/__tests__/languageDetector.spec.ts` | `Tests 38 passed (38)` at load 70 |

What delivery opened itself (not only the report's summary):

- **AC-A1** (`../implementation/IMP-A1-01-red-base-under-load.log`, `IMP-A1-02-green-load-and-quiet.log`; `../api-e2e/API-001-a1/`): on the base at load 273 to 322 the spec's hook fails with `Hook timed out in 10000ms` and 38 tests are skipped; the changed spec passes 38 of 38 at load 290 to 378 (55 s, which is why the hook's 120 s is the right size) and quiet; API/E2E's own runs pass at load 222 and 54.
- **AC-A4** (`../api-e2e/API-002-a4/`): PRS without the delay `2 passed`; with the 600 ms CLI delay `2 passed` (PRS-01 3320 ms, so the delay applied); the base's test file with the same delay `PRS-01 … the Antigravity agent answered: expected false to be true` at `:359`, which is 677's reproduction. The first delayed attempt (a copy of the CLI under `/tmp`) failed because of the copy's location, not the branch: `a4-delayed.txt` and the report's deviation say so; the passing delayed run used a copy beside the original.
- **AC-A2 and AC-A3** (`../api-e2e/API-003-rc/`): the whole `remote-delegation-two-server` file `62 passed (62)` in 742 s at load 82 falling to 18; the receipt's RC-50 shows `ownLog 59`, `ownLogTies 46`, `mateRowTies 36`, pages 50 + 9, so the ties the old assertion could not survive were present and the new one (the full order against the node's own log, by the product's rule) passed; RC-12's `teamLiveAtStart` and `teamLiveAtBusy` are both live (the premise assertion held); RC-31, RC-35 and RC-37 are recorded.
- **AC-A5**: `git diff --name-only b835c56f5c f28a43f145 -- . ':!tickets'` lists exactly the three test files; `git diff 5b0a723b0d f28a43f145 -- . ':!tickets'` is empty (API/E2E changed no code).
- The test diffs themselves, read by delivery: RC-50's expectation is stronger than before (the whole order, not three rows); RC-12 gains a premise assertion; RC-37 names its precondition; PRS-01 waits for the trace it asserts on (`until`, 30 s, labelled); both server files refuse to start a node on data under `~/.autobyteus`. No assertion was weakened. PRS-02's two other reads after a `receives` assert the switch marker and segments, written when the switch starts, so they were rightly left alone (the design's own condition for A-4).

Not run, with the reason:

- the two-server e2e files, whole (about 13 minutes with the heaviest case 90 s of waiting) and PRS on delivery's tree: the base is unchanged, the test code is the code API/E2E ran (PRS twice, without and with the delay; the RC file once, 62 of 62) and the implementer ran (PRS with and without the delay; the RC file four times), and delivery's own build in a second worktree would add no information. RELEASE.md: delivery audits and does not redo what the evidence already proves;
- the server unit, integration and web suites, the guards, the demo and the builds: no product code, no GraphQL document, no shared foundation changed (TESTING.md "Rerun by impact");
- the fresh-start build: no build input changed;
- Round B: not delivered here.

---

# Delivery evidence — Round B, round DR-002

Checks the Delivery Engineer ran for Round B on `f5806d302b`: the ticket commit `fc1295007e` (implementation `e470f42603`, handoff `5ea653f641`, API/E2E's validation commit) with `origin/personal` `373d9e42cd` merged in (40 commits: Round A's merge, autobyteus-684, autobyteus-43 and the v1.5.15-beta.6 release; no conflict, no file in common with Round B), in a **separate delivery worktree** (`followups-685-delivery-b`), because the ticket's own worktree is shared with Round C's implementer. macOS arm64, Node v22, pnpm 10.28.2. API/E2E's Round B evidence is in `../api-e2e/` (`API-B01` to `API-B05`), the implementation's in `../implementation/` (`IMP-B1-00` to `IMP-B4-02`).

The PM's machine-load rule (one heavy run at a time, `--maxWorkers=2`, wait while the 1-minute load is 40 or more) arrived while the first chain ran. `DEL-B01` ran before it (the two typechecks; nothing heavy was running beside them); the first chain's unit stage was stopped as it started, and `DEL-B02` to `DEL-B04` ran after it, each log recording the load at its start and the seconds it waited.

| File | Check | Command | What it shows |
| --- | --- | --- | --- |
| `DEL-B01-typechecks.log` | both typechecks after the merge (TESTING.md "Rerun by impact" step 5) | `pnpm -C autobyteus-server-ts typecheck`; `pnpm -C autobyteus-web typecheck` | at baseline: `production errors: 0; test-file errors: 969 in 298 files (baseline 969 in 298 files)`; `85 in 35 files (baseline 85 in 35 files)`; `exit 0` |
| `DEL-B02-unit-targeted.log` | the unit areas Round B and the base's runtime-availability change reach, plus the architecture tests (they read source by path) | `vitest run tests/unit/projects tests/unit/agent-org-execution tests/unit/available-agent-runtimes tests/architecture --maxWorkers=2` | `Test Files 65 passed (65)`, `Tests 501 passed (501)` |
| `DEL-B03-org-five-journeys.log` | Round B's core proof on the merged tree: the five Org-root journeys (in-process server from `src`, scripted AGY CLI) | `vitest run` the five files, `RUN_AGY_FAILURE_E2E=1`, `--maxWorkers=2` | `Test Files 5 passed (5)`, `Tests 22 passed \| 2 skipped (24)` (the file's own skips, as API/E2E's), 1615 s |
| `DEL-B04-fresh-start.log` | the fresh-start check, because Round B changes `autobyteus-server-ts/typecheck-baseline.json`, a build input in TESTING.md's list | a fresh `git clone --no-local` of `f5806d302b`; `pnpm install --frozen-lockfile`; server `typecheck`; server `build`; web `typecheck` | all `exit 0`; typechecks at baseline (969 in 298, 85 in 35). The desktop packaging is not part of it (see below) |

What delivery opened itself (not only the report's summary):

- **AC-B3** (`../api-e2e/API-B03-org-delete/`): with the fix reverted, "Agent Org root" `Error: Timed out waiting for own ad-hoc Tasks deleted` (the Agent and Team roots pass) and the unit spec `2 failed` (`the units' ad-hoc Tasks go with the Org…`, `a unit's cleanup failure is logged and never fails the Org delete`); with the fix `13 passed` and the journey passes.
- **AC-B4** (`../api-e2e/API-B02-section-5-3/`): §5.3 passes with the receiver check; wrong receiver `qa_… sees: … expected false`; O2 sending nothing: the **old** check passes, the **new** fails (`dev_lead_… sees … expected false`); O5 expecting the Org as the delegating run `expected { kind: 'agent' } to deeply equal { kind: 'agent_org' }`.
- **AC-B2** (`../api-e2e/API-B04-live-claude/`): `22 passed` with the vault and the gate; `1 passed / 21 skipped` without a vault or without the gate; `21 failed` with a fake key and with a vault lacking the Anthropic key; `home-claude-check.txt`: no `~/.claude/projects` folder added in any run, and the CLIs' own folders under the throwaway config.
- **AC-B1 and AC-B5**: the five files 22 passed, 2 skipped; `git diff --stat f28a43f145 fc1295007e -- . ':!tickets'` lists 11 files, the only product file `agent-org-run-service.ts` (+8 −3), plus the new `tests/helpers/live-claude-home.ts`, the four Org journey files, the unit spec, the three live suites and the baseline number (41 to 39). No project rule file is among them.
- **The trace notes** (`../implementation/IMP-B1-00-trace-notes.md`): each journey's first divergence, the Collaboration Model section that judges it, and §5.3's step-by-step coverage map.

Not run, with the reason:

- the three live Claude suites on the merged tree (the base changed Codex runtime code only; API/E2E ran them with the isolation proof, and a run costs real tokens);
- the whole server unit, integration and web suites (Round B changes no web code and one service; the typechecks cover the merge);
- the desktop packaging of the fresh-start build (`build:electron:mac`), signing and the other operating systems: the change touches no web, Electron, Prisma or packaging input; the release runners cover the rest;
- the two-server remote files (Round A's);
- Rounds C and D.

---

# Delivery evidence — Round C, round DR-003

Checks the Delivery Engineer ran for Round C on the delivery branch: the ticket branch up to `7655314faf` (code `1e65bd1989`, handoff `700ed967d8`, DEC-C2 `dcc2d33854`), API/E2E's report commit applied as `bc9e6fa451` (the ticket branch's `3a90f79594`, `tickets/` files only), and `origin/personal` `aa6427ed70` merged in (Round B's merge and record; no conflict, no file in common with Round C), in a **separate delivery worktree** (`followups-685-delivery-c`). Round D1's code (`da270178b0`) and handoff (`3fabaf9827`) sit between those commits on the ticket branch and are **not** part of this delivery. macOS arm64, Node v22, pnpm 10.28.2. API/E2E's Round C evidence is in `../api-e2e/` (`API-C01` to `API-C06`), the implementation's in `../implementation/` (`IMP-C1-01` to `IMP-C4-01`).

Under the PM's machine-load rule every heavy run started at a 1-minute load below 40, one at a time, `--maxWorkers=2`; each log records the load at its start and the seconds it waited.

| File | Check | Command | What it shows |
| --- | --- | --- | --- |
| `DEL-C01-typecheck-guards.log` | the web typecheck after the merge, and the web guards and the localization literal audit (the add-node band is a component) | `pnpm -C autobyteus-web typecheck`; `guard:web-boundary`; `guard:localization-boundary`; `audit:localization-literals` | at baseline: `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)`; `Passed`; `Passed`; `Passed with zero unresolved findings` |
| `DEL-C02-web-whole-summary.log` | the whole web suite on the merged tree (the full log is not kept); it holds the seven Round C spec files and `AddNodePanel.spec.ts` | `pnpm -C autobyteus-web test:nuxt --run --maxWorkers=2` | `Test Files 836 passed (836)`, `Tests 6515 passed \| 2 skipped (6517)`, `exit 0` (API/E2E's API-C02: the same counts) |

What delivery opened itself (not only the report's summary):

- **Specs, red and green** (`../api-e2e/API-C01-specs/`): the seven files `148 passed`; with the seven product and fixture files at `1e65bd1989^` (the new error module kept) `13 failed`, named: three `projectTaskStore` (C-3), one `runHistoryStore`, four `openTeamMemberRunFromHistory` and two `openTeamRun` (C-1's race points, desktop, mobile, at start, a rejected inspection), one `workspaceNavigationService`, one `delegatedRunsStore`, one `stop-generation wire log` (C-4).
- **AC-C2** (`../api-e2e/API-C03-add-node-form/`): `NP-C2-facts.json` `result: Pass` with the measured input and form widths, `oneLine` and overflow facts per window, Display size and language; I looked at the smallest window, Extra Large, zh-CN, **after** (this ticket's `C2-add-node-smallest-extra-large-zh-CN.png`: both inputs full width and readable, the capsule and Add node on the line beneath) and **before** (`../implementation/IMP-C2-01-add-node-form-before/`, the same name: the two inputs are slivers beside the switch and the button).
- **AC-C3 and AC-C4** (`../api-e2e/API-C04-projects-probe/`, `API-C05-stop-probe/`, `API-C06-phone/`): the projects probe 17 of 17 with `backgroundTaskReadsInWindow: 0`; MSP-82's wire log with 160 `ROOT_EXECUTION_EVENT` entries each `{at, dir, link, url, type, eventKind}` and no content (a temporary dump in the probe's harness, reverted and `cmp`-checked by API/E2E); the desktop stop probe's first run 7 of 8 with SGD-06 (b) failing, classified as a fixed-300 ms sampling race (the reconnect finished at 263 ms; 0 `ROOT_EXECUTION_EVENT` on those sockets, so not C-4), then SGD-06 alone 3 of 3 and a whole run 8 of 8.
- **DEC-C2** (`../../requirements-doc.md`): AC-C1's load clause not run, AC-C3's load clause accepted from the implementer's recorded run; delivery checked it covers exactly these.
- **The round's content**: `git show --stat 1e65bd1989` lists 18 files (8 web source files, one of them the new `teamMountedElsewhereError.ts`; 7 specs; the stop probe's fixture; two probes), none a build input, rule file or doc.

Not run, with the reason:

- the web probes (nodes, projects, stop, phone) on the merged tree: API/E2E ran them on `700ed967d8`, on the same beta.6 base, and the merge added only Round B's server test code and one service, which they do not exercise;
- the server suites and the fresh-start build: Round C changes no server code and no build input;
- the "about 100" load clauses: `DEC-C2` and the PM's load rule;
- a physical phone; Round D1.

---

# Delivery evidence — Round D1, round DR-004

Checks the Delivery Engineer ran for Round D1 on the delivery branch: the ticket branch up to `3fabaf9827` (code `da270178b0`, handoff `3fabaf9827`), `origin/personal` merged in twice (`a337db18e7` as `037e097a44`, then `fd23fe4326`, autobyteus-688 Part A, as `4ae9a04b9f`; no conflict), and API/E2E's commit applied as `e7b8eb6800` (the ticket branch's `9703e726de`), in a **separate delivery worktree** (`followups-685-delivery-d1`). The Solution Designer's Round D2 design commits and Round D2's uncommitted code are **not** part of this delivery. macOS arm64, Node v22, pnpm 10.28.2. API/E2E's Round D1 evidence is in `../api-e2e/` (`API-D01` to `API-D04`), the implementation's in `../implementation/` (`IMP-D1-01` to `IMP-D1-03`).

Under the PM's machine-load rule every heavy run started at a 1-minute load below 40, one at a time, `--maxWorkers=2`; each log records the load at its start and the seconds it waited.

| File | Check | Command | What it shows |
| --- | --- | --- | --- |
| `DEL-D01-typecheck-codegen-guards.log` | install, both typechecks, the generated GraphQL types (D1 regenerated them), the web guards and the literal audit, the demo coverage spec; first merge | `pnpm install --frozen-lockfile --offline`; both `typecheck`; `codegen:check`; the three guards; `mobileBuildChecks.spec.ts` | at baseline (`969 in 298`, `85 in 35`, production 0); `generated/graphql.ts is current`; `Passed` ×3; `Tests 8 passed (8)`; the only tracked file changed afterwards is delivery's own uncommitted doc edit |
| `DEL-D02-server-targeted.log` | the projection's unit tests, the recent-run projection GraphQL e2e (it queries the new union member) and the architecture tests | `vitest run tests/unit/run-history tests/e2e/run-history/recent-run-projection-graphql.e2e.test.ts tests/architecture --maxWorkers=2` | `Test Files 80 passed (80)`, `Tests 457 passed (457)` |
| `DEL-D03-web-whole-summary.log` | the whole web suite on the first merged tree (the full log is not kept); it holds `AgentConversationFeed.spec.ts` (19 tests, API/E2E's case among them) and the browse presentation spec (8) | `pnpm -C autobyteus-web test:nuxt --run --maxWorkers=2` | `Test Files 836 passed (836)`, `Tests 6518 passed \| 2 skipped (6520)`, `exit 0` |
| `DEL-D04-demo-build.log` | the demo build, the authority for the phone demo's operations (D1 changes a GraphQL query and the generated types) | `pnpm -C autobyteus-web build:mobile-web --demo` | `The demo answers all 266 compiled operations (handled or listed as unreachable).`, `exit 0`; the generated `dist-mobile-demo/` was removed |
| `DEL-D05-second-refresh-summary.log` | the second base refresh (autobyteus-688 Part A), rerun by impact | both typechecks; the three guards; the server targeted run; the whole web suite | at baseline; `Passed` ×3; `Tests 457 passed`; `Test Files 837 passed (837)`, `Tests 6522 passed \| 2 skipped (6524)` |

What delivery opened itself (not only the report's summary):

- **The specs** (`../api-e2e/API-D02-specs/`): server `23 passed`, web `26 passed`; with the seven D1 product files at `700ed967d8` `8 failed` and `2 failed`; the new feed case `feed-new-green.txt` (green) and `feed-new-red.txt` (`TypeError … 'phase'`: the old feed draws the notice as a compaction row), its diff in `my-feed-spec-case.diff`.
- **The rendered probe** (`../api-e2e/API-D03-probe/`): I looked at the first page after the change, desktop zh-CN (`MSP-685-1-desktop-first-page-zh-CN.png`: "新任务" as the first row, the packet body, then the agent's "OK") and phone (`MSP-685-1-phone-first-page-en.png`: "New task", the packet, the agent's "OK", then the fillers), and the red picture (`red-MSP-685-1-desktop-first-page-en.png`: only the web files reverted, the first page starts at the filler messages with no notice and no first "OK").
- **The fresh-start build** (`../api-e2e/API-D01-fresh-start/`): `build exit 0` (start load 39), `verify prisma exit 0` (`schema-engine-darwin-arm64 ok`, `libquery_engine-darwin-arm64 ok`), `verify terminal exit 0` (`resources ok`, `app ok`, the node-pty spawn probe ok). It covers the delivery tree: `git diff --name-only 3fabaf9827 <first merged tree> -- . ':!tickets' ':!*.md'` lists one file, API/E2E's `AgentConversationFeed.spec.ts`, and no build input differs.
- **The code**: `git show --stat da270178b0` lists 13 files (the server projection, its types and the GraphQL type; the feed, the browse presentation and their specs; the query and the generated types; the probe case and its hook), none a rule file.

Not run, with the reason:

- the probes on the merged tree (`MSP-685-1`, `MSP-102`): API/E2E ran them on `3fabaf9827`; the second base adds `MSP-688-1`, which is autobyteus-688's;
- the whole server unit suite (the targeted run and both typechecks cover the projection and the type; API/E2E ran the whole suite: 9406 passed);
- the desktop packaging of the fresh-start build (API/E2E's `API-D01` covers the tree);
- a rendered background-task notice (it needs a live Claude background task);
- Round D2.

---

# Delivery evidence — Round D2, round DR-005

Checks the Delivery Engineer ran for Round D2 on the delivery branch: the ticket branch up to `863bc94abd` (code, handoff and the implementer's doc edit, with the Solution Designer's design commits before it), `origin/personal` `ac389c4c3a` merged in as `0b2f72693e` (one conflict, the header comment of `mobile-shell-probe.mjs`, resolved keeping every side's lines), and API/E2E's commit applied as `c51e505802` (the ticket branch's `b35ca9c69b`; one more conflict in the same header, resolved the same way), in a **separate delivery worktree** (`followups-685-delivery-d2`). Round E's design commit and Round E's uncommitted work are **not** part of this delivery. macOS arm64, Node v22, pnpm 10.28.2. API/E2E's Round D2 evidence is in `../api-e2e/` (`API-E01` to `API-E04`), the implementation's in `../implementation/` (`IMP-D2-01` to `IMP-D2-05`).

Under the PM's machine-load rule every heavy run started at a 1-minute load below 40, one at a time, `--maxWorkers=2`; each log records the load at its start and the seconds it waited.

| File | Check | Command | What it shows |
| --- | --- | --- | --- |
| `DEL-E01-typecheck-guards.log` | install, both typechecks after the merge, the web guards and the localization literal audit | `pnpm install --frozen-lockfile --offline`; both `typecheck`; the three guards | at baseline (`969 in 298`, `85 in 35`, production 0); `Passed` ×3 (zero unresolved audit findings) |
| `DEL-E02-web-whole-summary.log` | the whole web suite on the merged tree (the full log is not kept); it holds the three D2 spec files and the mobile-shell case-ID guard spec, which checks the merged probe file's case IDs | `pnpm -C autobyteus-web test:nuxt --run --maxWorkers=2` | `Test Files 837 passed (837)`, `Tests 6529 passed \| 2 skipped (6531)`, `exit 0` |

What delivery opened itself (not only the report's summary):

- **The specs** (`../api-e2e/API-E01-specs/`): `35 passed` on the branch; with `UserMessage.vue`, `AgentConversationFeed.vue`, `AgentEventMonitor.vue` and `EventMonitorLatestRow.vue` at `9703e726de` `6 failed`, named: three D2 cases of the event monitor's message-sender spec ("a run another node runs: the message it marks is the person's own…", "a pending entry with `sender_peer_node` is "You"…", "in Chinese: the run's node's owner is named with the existing text") and three peer-run `UserMessage` cases (marked, unmarked, a blank mark).
- **The rendered probe** (`../api-e2e/API-E02-probe/`): `MSP-124`, `MSP-685-2`, `MSP-685-3` pass (`probe-3.txt`, `probe-3-cases.json`); `probe-red.txt` with D2 undone and the phone bundle rebuilt. I looked at `MSP-685-3-queued.png` (alpha's second-window message "You" with alpha's picture and "Queued"; beta's owner's "Owner of node beta-node" with the icon and "Queued") and `run2-MSP-685-3-queued-reloaded.png` (after a reload: the held turn, no queued rows).
- **OBS-D2-1** (`OBS-D2-1-snapshot-frames.json`): beta's `/ws/agent` snapshot carries `input_state` with the held entry (`forwarded`) and the queued entries; alpha's `/ws/peer-run` snapshot of the same run carries none. Recorded as FU-D2-1.
- **RC-35** (`../api-e2e/API-E03-rc35/rc35.txt`): the whole file `62 passed (62)`, RC-35 among them; alone, RC-35 `1 failed | 61 skipped` with "Remote collaboration is turned off on this node, so nothing was sent to another node."
- **The code**: `git show --stat 863bc94abd` lists the four components, two specs, `agent_management.md`, the probe cases and the ticket's own documents; none is a build input or a rule file.

Not run, with the reason:

- the probes on the merged tree: API/E2E ran them on `863bc94abd`; what the merge added since is not exercised by the peer-run cases, and the probe file's hooks of every round are present and pass the case-ID guard;
- the server suites and RC-35 (no server code changed in D2; API/E2E ran the whole RC file, 62 of 62);
- the fresh-start build and the demo build (no build input and no GraphQL document among D2's files);
- Round E.

---

# Delivery evidence — Round E, round DR-006

Checks the Delivery Engineer ran for Round E on the delivery branch: the ticket branch up to `c4fbff6be3` (E-1 to E-9, with the implementer's own merge of `origin/personal` `fb5ee68322`, `98530a1f99`) and API/E2E's report commit applied as `7e94075b4f` (the ticket branch's `1ea93b1ac6`), in a **separate delivery worktree** (`followups-685-delivery-e`). Round E2's code and tests (`c66b5f09a2`, `a6ce3141e1`, `1d7b13c589`) and its SR-015 note are **not** part of this delivery. No new base content came in (`origin/personal` was `fb5ee68322`, already contained). macOS arm64, Node v22, pnpm 10.28.2. API/E2E's Round E evidence is in `../api-e2e/` (`API-F01` to `API-F07`), the implementation's in `../implementation/` (`IMP-E-01`, `IMP-E2-01`, `IMP-E4-trace`, `IMP-E5-*`, `IMP-E6-*`, `IMP-E7-01`, `IMP-E78-02`, `IMP-E9-01`).

Under the PM's machine-load rule as corrected (one heavy run at a time, `--maxWorkers=2`, `uptime` looked at first, no wait loops) every run started at a 1-minute load of 17 to 42; each log records its start load.

| File | Check | Command | What it shows |
| --- | --- | --- | --- |
| `DEL-F01-typechecks.log` | install and both typechecks (after a merge: the implementer's) | `pnpm install --frozen-lockfile --offline`; both `typecheck` | at baseline (`969 in 298`, `85 in 35`, production 0) |
| `DEL-F02-server-targeted.log` | the process-table and AGY Stop units, the remote-collaboration unit folder (the peer connector) and the architecture tests | `vitest run tests/unit/utils/process-tree.test.ts tests/unit/agent-execution/backends/antigravity/agy-stream-process.test.ts tests/unit/remote-collaboration tests/architecture --maxWorkers=2` | `Test Files 48 passed (48)`, `Tests 359 passed (359)` |
| `DEL-F03-stop-spec.log` | the stop probe's wire-log and sequence-judge spec | `NUXT_TEST=true pnpm -C autobyteus-web exec vitest run tests/e2e/__tests__/stop-generation-wire.spec.ts --maxWorkers=2` | `Tests 12 passed (12)` |

What delivery opened itself (not only the report's summary):

- **The process-table cause** (`../api-e2e/API-F01-ps-cause/`): `e27-green.txt` `33 passed`; `e27-red.txt` (the two product files at `b35ca9c69b`) `10 failed`, named: the three causes (timeout, non-zero exit, cannot start), a first timeout then an answer, two timeouts, an exit and a spawn error not retried, a timeout told apart from the others, and the named timeout and spawn error.
- **The E-9 trace, counted by delivery** (`../api-e2e/API-F07-e9-connector/trace-e9.txt`): with the client's event loop blocked across the restart (`graceful` and `kill`, 12 trials each) the global `fetch` failed 5 and 6 (11 of 24), the pooled `http` client 12 and 12 (24 of 24), the built `PeerConnector` 0 and 0; unblocked, nothing failed. The connector's spec: `e9-green.txt` `7 passed`, `e9-red.txt` `4 failed` with `peer-connector.ts` and `peer-run-observation-client.ts` at `c4fbff6be3^`.
- **The RC file** (`../api-e2e/API-F02-rc-file/`): `Tests 61 passed (61)` in 829 s, RC-57 ✓, RC-33 ✓ (`coordinatorLiveAtStart: true`), RC-60 ✓ (`answeredAfterRestart: ["200 beta"]`).
- **The live Claude suites and the stop probe** (`../api-e2e/API-F04-live-claude/`, `API-F05-stop-probe/`): the skips naming the capability, the 22 passes with the key, the stop probe 8/8 in four runs; the judge's mutated recordings.
- **The product diff**: `git diff origin/personal c4fbff6be3 -- autobyteus-server-ts/src` (four files: `agy-stream-process.ts`, `process-tree.ts`, `peer-connector.ts`, `peer-run-observation-client.ts`), read against the requirements.

Not run, with the reason:

- the whole `remote-delegation-two-server` file, the whole server unit suite, the live Claude suites and the desktop stop probe: API/E2E ran them on this code, and no new base content came in;
- the fresh-start build: no build input among Round E's 15 non-ticket files;
- Round E2.

---

# Delivery evidence — Round E2, round DR-007

Checks the Delivery Engineer ran for Round E2 on the delivery branch: the ticket branch up to `770cc00f6f` (E2-1 to E2-6, with the implementer's merge of `origin/personal` `9c8ed2856e`, `fb2e509887`) and API/E2E's report commit applied as `e42d12375b` (the ticket branch's `4ed2fe446a`), in a **separate delivery worktree** (`followups-685-delivery-e2`). Round E3's design (`3a185a81a3`), code (`8754accb99`) and note (`31dc73d22f`) are **not** part of this delivery. No new base content came in (`origin/personal` was `9c8ed2856e`, already contained). macOS arm64, Node v22, pnpm 10.28.2. API/E2E's Round E2 evidence is in `../api-e2e/` (`API-G01` to `API-G07`), the implementation's in `../implementation/` (`IMP-E2-01`, `IMP-E2-1-01` to `IMP-E2-6-01`).

Under the PM's machine-load rule as corrected (one heavy run at a time, `--maxWorkers=2`, `uptime` looked at first, no wait loops) every run started at a 1-minute load of 34 to 52; each log records its start load.

| File | Check | Command | What it shows |
| --- | --- | --- | --- |
| `DEL-G01-typechecks.log` | install and both typechecks (they also generate the Prisma client and `web/.nuxt/tsconfig.json` that a fresh worktree lacks) | `pnpm install --frozen-lockfile --offline`; both `typecheck` | at baseline (`969 in 298`, `85 in 35`, production 0) |
| `DEL-G02-server-targeted.log` | the sandbox expiry, the liveness helper, the isolation spec, the registry-order test (BASE-E1's test) and the architecture tests | `vitest run tests/unit/sandboxes/sandbox-manager.test.ts tests/unit/e2e-helpers/process-liveness.test.ts tests/unit/test-setup/test-environment-isolation.test.ts tests/unit/app-data-migrations/app-data-migration-registry-order.test.ts tests/architecture --maxWorkers=2` | `Test Files 18 passed (18)`, `Tests 96 passed (96)`; the first attempt, before the Prisma client existed in the fresh worktree, failed to load two files (no test failing), and is recorded |
| `DEL-G03-case-ids-spec.log` | the mobile-shell probe's case-ID guard spec (E2-3 changed the probe) | `NUXT_TEST=true pnpm -C autobyteus-web exec vitest run tests/e2e/__tests__/mobile-shell-case-ids.spec.ts --maxWorkers=2` | `Tests 4 passed (4)`; the first attempt, before `nuxt prepare`, did not load the spec, and is recorded |

What delivery opened itself (not only the report's summary):

- **The tests** (`../api-e2e/API-G01-sandbox/`, `API-G02-liveness/`, `API-G05-registry-order/`, `API-G06-strict/`): the sandbox file `10 passed` ×5; the liveness spec `5 passed` under `PATH=<node dir>:/usr/bin:/bin`; the registry-order file `6 passed`, `1 passed | 5 skipped` with `20271231_api685_future_release` appended to a temporary copy of the order file, `1 failed | 5 passed` for the old file; strict mode with a key-less vault `21 failed | 1 passed` ("LIVE_PROVIDER_UNAVAILABLE: missing capability provider.anthropic.api-key (test vault …)"), not strict `1 passed | 21 skipped`, strict without the allowlist line `1 passed | 21 skipped`, the isolation spec `2 passed`. The one passing test in the suites is the fake-client test.
- **The test diffs** (`git diff origin/personal 770cc00f6f`): the sandbox case waits with `vi.waitFor(… toEqual([]), { timeout: EXPIRY_REMOVAL_LIMIT_MS, interval: 5 })` and keeps its folder assertion; the registry-order rule cases keep the same five assertions on a released list defined in the test; `AUTOBYTEUS_LIVE_STRICT` joins `TEST_ENVIRONMENT_ALLOWLIST` and the `requireLiveClaudeKey` comment is corrected.
- **The doc** (`private_network.md`, `../api-e2e/API-G04-docs-citations/cited-lines.txt`): the new subsection's 18 citations match the fetched lines (36 lines of evidence); delivery re-fetched `relay.go:104`, `tsnet.go:1349` and `magicsock.go:2354` at `25f22aa` and `v1.106.1`; REQ-014 in autobyteus-661's `requirements-doc.md` carries the dated clarification and its original text.
- **The two reuse claims** (API/E2E's `Reused`): `git diff c66b5f09a2 770cc00f6f` over the server's `src`, `tests/e2e`, `tests/fixtures` and `tests/helpers` lists only `live-claude-home.ts`, which the RC file does not import; `git diff a6ce3141e1 770cc00f6f -- autobyteus-web` is empty.
- **No product source, no rule file, no build input**: `git diff --name-only origin/personal 770cc00f6f -- . ':!tickets'` lists 11 files (a doc, the liveness helper and its spec, the two-server file, the live helper, the test setup and its spec, the sandbox and registry-order tests, two probe files).

Not run, with the reason:

- the whole server unit suite, the RC file under the minimal PATH, the live Claude suites and the phone probe: API/E2E ran them on this code, and no new base content came in;
- the whole web suite (no web source changed);
- the fresh-start build (no build input);
- Round E3.

---

# Delivery evidence — Round E3, round DR-008 (the ticket's last round)

Checks the Delivery Engineer ran for Round E3 on `f40297fd0f`: the ticket branch up to `31dc73d22f` (E3's design `3a185a81a3`, code `8754accb99`, note `31dc73d22f`) with `origin/personal` `5dd41fbd33` (Round E2's delivery) merged in (`8d69321301`; it brought only ticket documents) and API/E2E's report commit `6c4092c4d5` applied on top (`f40297fd0f`, clean). The non-ticket tree is identical to the code API/E2E validated: `git diff 8754accb99 f40297fd0f -- . ':!tickets'` is empty. Delivery worktree `followups-685-delivery-e3`, its own install. macOS arm64, Node 22, pnpm 10.28.2.

The PM's machine-load rule (one heavy run at a time, `--maxWorkers=2`, `uptime` looked at first, no wait loops): the load was 60 to 90 during these runs, so delivery ran only what the merge and the changed files call for (the typechecks and targeted specs, a few minutes in all) and **deferred** the heavy ones (the whole web suite, a browser probe, the packaged desktop), which API/E2E ran on this very code (see "Not run"). Each log records its start load.

| File | Check | Command | What it shows |
| --- | --- | --- | --- |
| `DEL-H01-typechecks.log` | both typechecks after the merge (TESTING.md "Rerun by impact", the merge step) | `pnpm -C autobyteus-server-ts typecheck`; `pnpm -C autobyteus-web typecheck` | at baseline: `969 in 298 files (baseline 969 in 298 files)`, `85 in 35 files (baseline 85 in 35 files)`, production errors 0, both `exit 0` |
| `DEL-H02-server-targeted.log` | the node-update route E3-2 changes, its neighbours that read the same settings or routes (`node-desktop`, `node-route-permissions`, the sandboxes, which read `AUTOBYTEUS_RELEASE_VERSION`) and the architecture tests (they read source by path) | `vitest run tests/unit/node-update tests/unit/node-desktop tests/unit/node-access/node-route-permissions.test.ts tests/unit/sandboxes tests/architecture --maxWorkers=2` | `Test Files 21 passed (21)`, `Tests 146 passed (146)` |
| `DEL-H03-electron-targeted.log` | the electron specs E3-1 touches: the removal's revocation through the IPC (`ElectronNodeRemovalRevocation.spec.ts`), `nodeConnectService`, `platformServerEnvironment`, plus the whole node-access folder | `vitest run --config ./electron/vitest.config.ts … --maxWorkers=2` | `Test Files 5 passed (5)`, `Tests 29 passed (29)` |
| `DEL-H04-web-targeted.log` | the web specs E3 touches (the Remove/Unpair dialog, the connector, the node store, server update, auto update, add with access code) and their folders (`components/settings/nodes`, `services/nodeCollaboration`) | `NUXT_TEST=true vitest run components/settings/nodes services/nodeCollaboration composables/__tests__/useAddWithAccessCode.spec.ts stores/__tests__/nodeStore.spec.ts --maxWorkers=2` | `Test Files 14 passed (14)`, `Tests 144 passed (144)` |
| `DEL-H05-guards.log` | the guards E3's messages and files fall under, and the changed probe's syntax | `guard:web-boundary`; `guard:localization-boundary`; `audit:localization-literals`; `node --check autobyteus-web/tests/e2e/remote-nodes-page-probe.mjs` | all three `Passed` (zero unresolved literals), `probe syntax ok`, `exit 0` |

The fresh worktree needed no second attempt this time: the typechecks (DEL-H01) ran first and generated the Prisma client and `web/.nuxt/tsconfig.json` the targeted runs load.

What delivery opened itself (not only the report's summary):

- **The product diff** (`git show 8754accb99`, 15 product files, `+484 −57` with the tests and the doc): `node-update-routes.ts` answers `version: embeddedVersion` (from `AUTOBYTEUS_RELEASE_VERSION`, trimmed, null when absent) in its existing `unavailable` answer, the shape unchanged; the desktop's `commitNodeRegistrySnapshot` returns the removed entries and `revokeRemoved` awaits `nodeConnectService.nodeRemoved`, which now answers `revoked`, `noCredential`, `refused` or `unreachable` and still forgets the credential either way; the `upsert-node-registry` IPC answers `{ snapshot, revocation? }` (the only caller is `nodeStore.upsertRegistry`, and `preload.ts` forwards the call unchanged); the connector treats `PEER_NOT_FOUND` on a removal step as done and adds the `revokeAccess` step only in the desktop app (`window.electronAPI?.upsertNodeRegistry`); the dialog's summary names a refusal with its reason and says "could not be reached" only for `PEER_UNREACHABLE`; en and zh-CN messages added for both new texts.
- **No data, contract or rule change**: the 27 non-ticket files (15 product, 11 spec and probe files, `settings.md`) include no `package.json`, lockfile, tsconfig, `typecheck-baseline.json`, `scripts/`, generated file, GraphQL document or migration, and none of `TESTING.md`, `DESIGN.md`, `RELEASE.md`, `AGENTS.md`. C1 (frozen, DESIGN.md rule 9) gains no field: `version` already existed and was `null` in this answer.
- **API/E2E's red runs** (`../api-e2e/API-H01-specs/e3-red-*.txt`, with `product-reverted-for-red.diff`): with exactly the 15 product files reverted (checked: the diff's files equal `e3-product-files.txt`) the six web files fail `9 failed | 72 passed`, the electron files `9 failed | 13 passed`, the server file `2 failed | 11 passed`; on the change they pass `81`, `22`, `13`.
- **The pictures and facts** (`../api-e2e/API-H03-desktop-remove/`, `API-H02-nodes-probe/`):
  - `unreachable-node/remove-result.png` (packaged desktop, node B stopped): the dialog titled "Remove nodeb from this AutoByteus?" lists "✓ Remove nodeb from your list" and "✗ Revoke this app's access on nodeb — Nothing answers at that address and port.", with "Not everything could be done. What was done stays done."; `remove.json` has `rowStillListed: false`.
  - `run3-paired-then-removed/facts.json` (packaged desktop, real access code, real pairing): before the removal B lists the desktop as a paired peer and holds one credential row (`owncred_c280…`, "MacBookPro"); after it B's `peerNodes` is `[]`, the desktop's `peerNodes` is `[]`, B's credential rows are `[]`, and the row is gone. `observedSteps` is `[]` and `dialogClosedAfterMs` is 765: the dialog closed without listing steps (follow-up FU-E3-1, below).
  - `embedded-node-update.txt` (packaged desktop 1.5.15-beta.7): `GET /rest/node-update` on its embedded server answers `{"inPlaceUpdate":"unavailable","version":"1.5.15-beta.7"}`, and `autobyteus-web/package.json` says `1.5.15-beta.7`.
  - `API-H02-nodes-probe/summary.txt`: the whole nodes probe, 11 cases `Pass` (MN-E3-2 and MN-06 included) at start load 52; `MN-E3-2-desktop-node-version.png` shows beta (started with `AUTOBYTEUS_RELEASE_VERSION=9.9.9-probe`) as "Server 9.9.9-probe" with no update button and gamma as "Server version unknown".
- **E3-2 is proven in two halves, not as one run**: the packaged desktop's server answers its version over HTTP (the app really sets the variable), and a browser probe renders that answer from a real server started the way the desktop starts its own. No picture shows a packaged desktop's node listed by another node. The two halves meet at a route and a field, both covered by specs.
- **Not produced**: a node that actively refuses a removal (no way to make one refuse from the UI). The "refused: <reason>" wording is covered by specs that stage a refusal.

Not run by delivery, with the reason:

- the whole web suite (API/E2E: `6617 passed | 3 skipped`, started at a 1-minute load of 100, which API/E2E reported as a slip of its own; a pass at high load is still a pass), the whole electron suite (576 passed), the whole server unit suite (9533 passed), the nodes probe, the packaged desktop runs: API/E2E ran them on the code this tree holds (`git diff 8754accb99 f40297fd0f -- . ':!tickets'` is empty), and the merge brought in only ticket documents;
- the fresh-start build: no build input among E3's files; API/E2E nonetheless built the packaged desktop from the same code (`build:electron:mac -- --arm64`, ENV-H2).

## Round H (2026-12-07, `DR-009`)

Run on the delivery worktree at merge commit `ffc81e87d8` (ticket head `0c5847def1` + `origin/personal` `7a1ae3d340`). Each log starts with its commit, time, load and command and ends with its exit code. The 1-minute load was about 8 to 10.

| File | Check | What it shows |
| --- | --- | --- |
| `DEL-I01-install.log` | `pnpm install --frozen-lockfile --offline` | exit 0 |
| `DEL-I02-server-typecheck.log` | server typecheck | `PASS`; production errors 0; test-file errors 924 in 291 files, equal to the baseline |
| `DEL-I03-web-typecheck.log` | web typecheck | `PASS`; production errors 0; test-file errors 85 in 35 files, equal to the baseline |
| `DEL-I04-contract-dist.log` | `pnpm check:contract-dist` (the base changed a contract package) | `PASS`: the tracked `dist/` of 3 contract packages matches their source |
| `DEL-I05-contextual-default-spec.log` | the ticket's own spec | 14 of 14 passed |

