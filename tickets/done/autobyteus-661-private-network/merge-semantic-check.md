# Merge semantic check — autobyteus-661

Workspace: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-661-private-network`. At `2ef65ec167` (merge parent `5b4e3d5c56`, incoming `918f75425c`); local commits not pushed. The conflicting generated `autobyteus-web/generated/graphql.ts` was regenerated. Demo coverage conflict followed by inventory correction; font audit correction has equivalent rem values.

Checks recorded by implementation (not independent API/E2E sign-off):
- Server typecheck: pass, 0 production errors; 972 test errors/299 files baseline. Web typecheck: pass, 0 production errors; 85/35 baseline.
- Web full suite: 836 files, 6467 tests pass. `pnpm codegen:check` passes. Electron suite: 561 pass, 3 fail in existing `appUpdateErrorClassifier` (FU-661-08).
- Server unit: 1130 files pass, 5 skipped, one fails; 9392 tests pass, 9 skipped, 2 time out in OS file-event probe. Its isolated rerun passes 4/4. The full run is **not a pass**.
- Server build and integration preparation passed. Restore-helper and private-network selection: 35 pass / 160 skipped; scripted-AGY clean environment selection: 117 pass / 2 skipped, including remote delegation 61/61, delegated-copy 8/8, own-stream 2/2, live-refresh 10/10 and work-journal restore transport 1/1. Skips include gated live-provider and additional timing cases. No provider keys used.
- Full raw logs at `/tmp/web-all.log`, `/tmp/el-all.log`, `/tmp/srv-unit.log`, `/tmp/osfe.log`, `/tmp/srv-e2e.json`, `/tmp/srv-agy.json` (temporary, not durable). Reviewers should independently assess semantic integration and remaining gated cases; these results do not replace their sign-off.

## Merge 2 — origin/personal to b835c56f5c (v1.5.15-beta.5), 2026-12-01

Workspace head **426d1b06e8** (merge; parents 7e06a756f2, our PC-F2 round, and **b835c56f5c**, origin/personal fetched 05:40Z, unchanged since the Solution Designer's 05:25Z fetch). 161 incoming commits; 27 files changed on both sides; 10 textual conflicts. Local, not pushed. Every command ran under `env -i` with an allowlist (PATH, HOME = a fresh temp folder or this agent's own home for tools, TMPDIR); no `DATABASE_URL`, `ENABLE_*` or `*_API_KEY` from the shell, no test vault, nothing under `~/.autobyteus`.

### Conflicts and overlaps, and how each was resolved

| Area | Resolution |
| --- | --- |
| `app-data-migration-registry.ts` + the three registry-order lists in the migration tests | 677's `20261130_message_sender_marks` is **released** (last entry of `released-migration-order.json`), so ours is appended **after** it, and its ID is re-dated **`20261201_peers_to_node_keys`** (data_migration_guideline.md §4: "a new migration goes at the end of the registry, and its ID's date is later than the last released entry's"). Ours is unreleased (no installation has run it), idempotent ("a second run skips both items and changes no byte"), and reads only `peers.json` and `.env`; 677's reads only run traces under `memory/`. Either order gives the same data; each runs once under its own ID. 677's own test said it "is registered last"; it now checks that it runs after its prerequisites with every earlier entry classified (the guideline makes "last" stale once anything is appended after a release). Docs that name the ID updated (`node_access_model.md`, `remote_collaboration.md`). **Ticket documents (design-spec, earlier handoffs, API/E2E reports) still name `20261127_…` as history; the Solution Designer decides whether the design spec changes.** |
| autobyteus-675 (usage-limit switch removed) | 675's side everywhere: `server-settings-service.ts`, `settings.md`, `model-routing-decisions-probe.mjs`, the GraphQL schema. None of the removed names (`USAGE_LIMIT_SWITCH_ENABLED_SETTING_KEY`, `setUsageLimitSwitchEnabled`, `usageLimitSwitchEnabled`, `SetUsageLimitSwitchEnabled*`, `readUsageLimitSwitchEnabled`, …) is left except in 675's own docs and assertions that say they are gone. `usage-limit-switch-peer-run.e2e.test.ts`: 675's Model Routing step kept; pairing by grant (661). |
| `generated/graphql.ts` | Regenerated with `codegen:local` from the merged server, never hand-merged; `codegen:check`: current. Has both sides' operations (`GetPrivateNetworkMachines`, `SetPersonAvatar`, …), none of 675's removed ones. |
| `NodeRow.vue` | 654 P (the founder's DEC-002) changed only the row layout: one 48rem breakpoint, a two-line compact grid, instead of 661's 38/64rem layouts. Kept the founder's grid and placed 661's paired line in it (`'name name collab actions' 'paired paired paired paired' 'server offer offer offer'`; stacked below 48rem with the paired line under the name); an empty collaboration cell (paired: no Pair) stays hidden. |
| `docs/settings.md` | 654's layout text described the pre-661 page (two cards, the collaboration switch capsule). Kept 661's sections and controls and described the row with 654's compact grid and the paired line. |
| `remote-nodes-page-probe.mjs` | 661's rewrite (MN-01…08) kept; 654's old NP-case edits dropped with the NP cases. Carried over from 654: the `probe-locale` setting, the `text` reader that does not wait 30 s for a line that just ended, and **NP-P as MN-P** (two window widths × three Display sizes × en/zh-CN; expected grid areas now include the paired line). |
| `nuxt.config.ts`, `tsconfig.cross-package-tests.json` | Both sides' cross-package tests listed (661's one-click pairing test, 654's server-setting descriptions test). |
| Suites from personal written against the removed collaboration switch and invites | `peer-runtime-switch-two-server.e2e.test.ts` (autobyteus-18), `message-sender-built-server.e2e.test.ts` (677), `message-sender-probe.mjs` (677, web): pair by grant like every 661 suite. `message-sender-upgrade.e2e.test.ts` (677): the **released** build writes the data, so it keeps the released build's own pairing (switch + invite, inline); the helper it imported is 661's now. It compares only `memory/` and 677's ledger, so 661's migration (peers.json, .env) does not touch its assertions. |
| 654 K2 server setting descriptions (en, zh-CN) | `ENABLE_REMOTE_COLLABORATION` removed (661 removed the setting); `PRIVATE_NETWORK_VISIBLE` and `LOCAL_NETWORK_VISIBLE` added: the server's English text, the zh-CN in the Nodes page's approved wording. The catalog test (exact match with the server) passes, 2/2. |
| Additive, merged without conflict | `owner-credential-service.ts` / `node-access-composition.ts` (654 I3: `settled()`, the node waits for last-seen writes at stop), `rest/index.ts` (application configuration routes), `peer-run-nodes.ts` (comment), ExtensionCard, messages, GLOSSARY, mobile probes, `remote_collaboration.md`, `standalone-remote-delegation.test.ts`. |
| Peer runs (autobyteus-18 runtime switch, 681 response blocks, 677 peer owner messages) | No textual overlap with 661's signing or the peer-run observation. Exercised by the e2e selection below (remote delegation, peer runtime switch, message sender, usage-limit peer run) on this merge, all pairing by grant with signed requests. |

### Checks (results)

| Check | Result |
| --- | --- |
| Conflicts | 10 textual, all resolved as above; `git diff --diff-filter=U` empty before the commit |
| Secret Gate (`scripts/check_secrets.sh HEAD^1..HEAD`, 162 commits) | PASS |
| Server typecheck | PASS, 0 production errors; test-file errors 971 in 298 files (the baseline that came with personal) |
| Web typecheck (incl. cross-package tests) | PASS, 0 production errors; 85 in 35 (baseline) |
| `codegen:check` | `generated/graphql.ts is current` |
| Migrations: `tests/app-data-migrations`, `tests/unit/app-data-migrations` (incl. the registry-order rule), `peer-directory.test.ts` | 82 files, 706 tests pass |
| Server unit (`tests/unit`, `tests/app-data-migrations`, `tests/architecture`, `tests/agent-work-journal`, `--testTimeout=60000`) | 2,779 files; 9,477 tests: **9,468 passed, 0 failed**, 9 skipped |
| Server build | PASS |
| E2E (built servers, scripted AGY CLI, no provider key; `RUN_AGY_FAILURE_E2E=1`, `RUN_USAGE_LIMIT_PEER_E2E=1`) | private-network two-server **8/8** (PN-08 included); pairing requests **5/5**; peer-host-refused 1/1; list-running-agents 2/2; **peer-runtime-switch (autobyteus-18, ported to grant pairing) 2/2**; **usage-limit peer run (675) 2/2**; **remote delegation 61/61**; **message sender (677, ported) 4/4**; peer-background-task-status 1 skipped (its own gate) |
| One-click pairing E2E (661 PC-F2, `RUN_PRIVATE_NETWORK_E2E=1`) on the merged head | 1/1 |
| Server-setting descriptions catalog (654 K2, cross-package) | 2/2 |
| Demo operation coverage (`mobileBuildChecks.spec.ts`) | 8/8 |
| Web full suite (clean rerun: no stale build outputs, nothing else running) | 1,980 files; 6,565 tests: **6,562 passed, 0 failed**, 3 skipped. (The first run, beside the stale outputs, had the coverage failure above and two specs that timed out under load, `languageDetector` and `CollaborationMessagesOrgRoot`; alone 42/42, and in the clean rerun.) |
| Electron suite (`electron/vitest.config.ts`) | 158 files; 564 tests: 561 passed, 3 failed: `appUpdateErrorClassifier.spec.ts` only, the known FU-661-08 (fails in a checkout whose path contains "network") |

**Two false alarms on the way, both from this agent's environment, not the merge:**
- Remote delegation first gave 54/61 (also alone). The `env -i` allowlist PATH lacked `/usr/sbin`, where macOS keeps `lsof`; the suite's `processLive` (pgrep + `lsof` for the AGY processes' working directories) swallows the failure, so every "the run is live" check read false. With `/usr/sbin:/sbin` added: 61/61. (Suggestion for API/E2E, not done here: that helper should fail when `lsof` cannot run instead of answering "no process".) Message sender's MS-E2E-003 failed once on a race in the test's own file walk (`stat` of a temp file the server had just renamed, ENOENT); rerun: 4/4.
- The demo coverage check first reported `SetUsageLimitSwitchEnabled` unanswered: stale build outputs from this agent's phase C desktop build (`dist/renderer`, `dist-mobile`, `resources/server`, `electron-dist`, gitignored) still held 675's removed operation. Deleted (rebuilt for phase C round 2); 8/8.

## Merge 3 — origin/personal to aa6427ed70 (v1.5.15-beta.6), 2026-12-01

Workspace head **481e728729** (merge; parents 26a263f36e, the reviewed PC package, and **aa6427ed70**, origin/personal fetched 12:20Z; it is the tip the Solution Designer named). 59 incoming commits: v1.5.15-beta.6, autobyteus-685 Round A/B, 684, codex-client-cleanup-lock. Local, not pushed. **No conflicts.** Every command ran under `env -i` with an allowlist (PATH with `/usr/bin:/bin:/usr/sbin:/sbin`, plus `/opt/homebrew/bin` for ffmpeg in the mobile rerun; HOME a fresh temp folder; TMPDIR); no `DATABASE_URL`, `ENABLE_*` or `*_API_KEY`, no test vault, nothing under `~/.autobyteus`.

### Files changed on both sides (tests and TESTING.md only; no production source overlap)

| File | Personal's change | Meets 661 how |
| --- | --- | --- |
| `remote-delegation-two-server.e2e.test.ts` | 685 Round A: servers refuse data under `~/.autobyteus`; message order read as the product's (createdAt, then ID) instead of send spacing; RC-35 and RC-12 set up their own state; RC-37 names its dependency | 661's grant pairing and node keys untouched; merged cleanly; **61/61** |
| `peer-runtime-switch-two-server.e2e.test.ts` | the same `~/.autobyteus` refusal; waits for the agent's `CALLED:` trace before reading records | 661's port to grant pairing kept; **2/2** |
| `collaboration-contract-stories.e2e.test.ts` | 685 Round B validation; Org delete and Org-root journeys | no pairing in it; **3/3** |
| `mobile-shell-probe.mjs` | 684 MSP-684-1 (a fresh Org keeps a usable composer) | 661's pairing fixture untouched; see below |
| `TESTING.md` | "assert the product's order and wait for what an assertion reads" | additive |

No removed 661 API came back (`setRemoteCollaborationEnabled`, invites, `inviter:`), and no name 675 removed did either. The remaining `UsageLimitSwitch*` hits are `UsageLimitSwitchListener`, which 675 kept, plus the released build's pairing inside 677's upgrade suite, as in merge 2.

### Checks

| Check | Result |
| --- | --- |
| Secret Gate (`HEAD^1..HEAD`, 60 commits) | PASS |
| Server typecheck | PASS, 0 production errors; 969 test errors in 298 files (the baseline that came with personal) |
| Web typecheck (incl. cross-package tests) | PASS, 0 production errors; 85 in 35 (baseline) |
| `codegen:check` | `generated/graphql.ts is current` |
| Server build | PASS |
| Private-network two-server E2E | 7 passed, PN-08 skipped (its AGY gate was not set for this run) |
| Remote delegation (AGY gate) | **61/61** |
| Peer runtime switch (AGY gate) | **2/2** |
| Collaboration contract stories (AGY gate) | **3/3** |
| One-click pairing E2E (661 PC-F2, `RUN_PRIVATE_NETWORK_E2E=1`) | 1/1 |
| Mobile web build + `test:e2e:mobile-shell` | Full run (55 min): 114 cases passed, 7 failed. Five (MSP-89…92, MSP-114) were environment: `ffmpeg` (`/opt/homebrew/bin`) was not on the allowlist PATH, `spawnSync ffmpeg ENOENT`. Two (MSP-105, a Team run screen not open in time; MSP-120, a recovery notice) failed on timing in the long run. **Rerun of the seven with ffmpeg on PATH: 7/7 Pass.** MSP-105 and MSP-120 test personal's run screens, not 661 code; recorded as passing on rerun, not as a pass of the full run. |

## Merge 4 — origin/personal to fb362a7e57 (delivery's base refresh round 1), 2026-12-01

Workspace head **532a917b52** (merge; parents 92a48d602e, delivery's head, and **fb362a7e57**). 64 incoming commits: autobyteus-685 Rounds C, D1, D2 and autobyteus-688 Part A. Local, not pushed. Every command ran under `env -i` with an allowlist (PATH with `/usr/bin:/bin:/usr/sbin:/sbin`; HOME a fresh temp folder for tests, this user's for install and builds; TMPDIR), with no `DATABASE_URL`, `ENABLE_*` or `*_API_KEY`, no test vault and nothing under `~/.autobyteus`. One heavy run at a time, `--maxWorkers=2` for the specs.

### Conflicts and how each was resolved

| File | Resolution |
| --- | --- |
| `autobyteus-web/components/settings/nodes/AddNodePanel.vue` | 661's form (Address, Name, Access code, Add node; no collaboration switch; `NodeJoinFirstNotice`, `useAddWithAccessCode`). The Controlled nodes card (`.nodes-card`) stays the size container (F-PC-01). Kept: one column below 36 rem, two from 36 rem, one line from 56 rem, UI-001, and 685's `data-testid="add-node-grid"` on the grid. Dropped: 685's switch, `draft.collaborate` and its 48 rem grid areas (the Solution Designer: 48 rem applied to the old form with the switch). **685 C-2's intent holds for 661's form**: the band lays out by its container's width, not the window's; every input shows its whole placeholder wherever there is more than one column; nothing overflows. To meet the placeholder part, the new MN-C2 found 22 English cases where 661's own arrangement clipped the address placeholder ("Address, for example http://localhost:8003"): two columns, address beside name; and one line, address 1.4fr. Fixed within the same thresholds: from 36 rem the address takes the whole line, with name and access code beneath; from 56 rem `2fr 1fr 1.4fr auto`. No UI-001 change; the column counts are unchanged. |
| `autobyteus-web/tests/e2e/remote-nodes-page-probe.mjs` | 661's MN cases kept; the old NP cases are not brought back. 685's NP-C2 coverage is carried as **MN-C2**: every window width 800–2560 px in 40 px steps (the container queries follow a resize), Default / Large / Extra Large, en and zh-CN. At each width: the container is the Controlled nodes card; the column count follows its width; no grid child is clipped; the button and the band don't overflow; no sideways scroll; each input shows its whole placeholder, unless the band is one column (each input then takes the whole width; recorded, as NP-C2 recorded it). The grid is found by `add-node-grid`. |
| `autobyteus-web/docs/settings.md` | 661's "Add a node" text, plus the band's layout by the card's width (thresholds and arrangement). Delivery adds the further card-width / UI-001 passages at docs sync. |

Auto-merged, read:
- **`TESTING.md`:** one added row (688's conversation-order invariant).
- **`mobile-shell-probe.mjs`:** 685 D1/D2 and 688 cases added. They use the probe's existing `paired` / `PEER` fixture, which merge 2 ported to grant pairing.
- **`message-sender-built-server.e2e.test.ts`:** 688 MS-E2E-005.
- **`generated/graphql.ts`:** regenerated with `codegen:local`, with no change from the auto-merge.

### Semantic check (reading; targeted tests only where reading could not settle it)

| Overlap | Reading |
| --- | --- |
| 685 D2 "Owner of node <name>" (`UserMessage.vue`, `AgentConversationFeed.vue`, `agentStreamMessageProjector.ts`, `global-agent-run-message-runtime-builders.ts`) | D2 changes only how the web reads a mark: `otherOwnerNode` from the message's `peerOwnerNode` and the feed's `peerRunNode`. The marks are the server's (677, in merge 2/3: `raw-trace-to-historical-replay-events`, `historical-replay-events-to-conversation`); the node names come from the peer record's `name`, which 661's re-keyed `PeerStore` keeps (phase C round 2 saw "Embedded Node" in the Linux record). `admitsOwner` in `remote-run-links.ts` is unchanged by the merge. The incoming specs pass (below). The two-server and phone cases (RC-35 family, MSP-685-2/3) are left to API/E2E's rerun. |
| 685 Round C Team open (`teamRunOpenCoordinator.ts`, `teamMountedElsewhereError.ts`, `workspaceNavigationService.ts`, `delegatedRunsStore.ts`, `runHistorySelectionActions.ts`) | A client-side race: a Team mounted meanwhile by another caller is continued on (`connect(subject)`, `loadMember`). No change to how a node is reached; 661's route (the windows' proxy in the main process) is below it and not touched. The specs pass. |
| 688 Part A (one inter-agent origin `inter_agent_delivery`; the run list's time is the node's) | `direct_inter_agent_delivery` no longer exists anywhere; 661's code has no origin of its own. The run list's clock change is web-only. The specs pass; the `test-support/conversation-order` suite is left to API/E2E. |
| Names removed earlier | No 661-removed API (`setRemoteCollaborationEnabled`, invites, `NodeCollaborationSwitch`, `draft.collaborate`) and no 675-removed name came in. `UsageLimitSwitchListener` matches origin/personal's. |
| Root `package.json` | `pnpm install --frozen-lockfile` passes. |

### Checks (results)

| Check | Result |
| --- | --- |
| `pnpm install --frozen-lockfile` | PASS |
| Web typecheck | PASS (exit 0) |
| Server typecheck | PASS (exit 0) |
| `codegen:check` | PASS |
| Nodes component specs (`components/settings/nodes`) | 10 files, **96/96** (after the fix) |
| Incoming web specs (UserMessage, AgentConversationFeed, AgentEventMonitor.messageSender, agentStreamMessageProjector, teamRunOpenCoordinator, workspaceNavigationService, delegatedRunsStore, runHistorySelectionActions, runHistoryStore) with the Nodes specs | 19 files, **263/263** (before the layout fix; the fix touches only the add band) |
| remote-nodes-page probe | **Pass**: MN-01…MN-08, MN-P, **MN-C2 270/270**. Layout starts: two columns from 960 / 1080 / 1160 px window (Default / Large / Extra Large, container 36.7 / 37.9 / 37.8 rem); one line from 1320 / 1440 / 1560 px. Recorded, not asserted: at 800 px with Extra Large English the band is one column and the address placeholder is wider than the band can be. Screenshots `MN-C2-add-node-*` in `autobyteus-661-poc/merge4/remote-nodes-page/`. The first run, before the fix, failed MN-C2 on the 22 English address cases. |
| Secret Gate (gitleaks, staged) | no leaks |
| Left to API/E2E's rerun on the merged head (delivery's request) | two-server E2E (`message-sender-built-server`, `remote-delegation-two-server` RC-35 family), mobile cases MSP-685-2/3 and MSP-688-1, `pnpm test:conversation-order`, the add form at widths in the real page |
