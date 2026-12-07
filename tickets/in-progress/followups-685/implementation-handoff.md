# Implementation Handoff — followups-685 (autobyteus-685)

The newest round comes first (Round H's Local Fixes, Round H, then E3, …). Round A (IR-A1) was handed to API/E2E earlier; its section follows unchanged.

# Round H, SR-020 (IR-H4): a pick with no run shown holds for the next scope

- **Trigger:** the Solution Designer's SR-020 (`4224d6a118`), deciding IR-H3 as option (b). REQ-H1 and AC-H1 are revised.
- **The fix** (`0575203b85`, `useRightSideTabs.ts` only, no timers):
  - The open tracking is removed: `openInProgress`, `explicitTabOpen`, `pickedScopeKey`, `followOpen`, `settleOpen`, `shownRunKey`, `followShownRun`, both watchers and the `agentSelectionStore` import. The file is the base (`f40cb87d18`) plus one flag.
  - `selectTabExplicitly` sets `pickHeldForNextScope = contextualScopeKey.value === null`.
  - On a new non-null key, `applyContextualDefault` keeps the tab when the flag is set and clears the flag; otherwise it applies the default as before. A null key still changes nothing.
  - **One line beyond the design's list:** when a pick made with no host mounted is applied at mount to a scope already shown, the flag is cleared. Without it, that pick would also hold for the following scope. `pendingExplicitTab` itself is unchanged. A spec case covers it.
  - The module comment and `docs/chat.md`'s tab paragraph state the rule.
- **Tests** (`useRightSideTabs.contextualDefault.spec.ts`, by behavior, per AC-H1):
  - **Kept:**
    - the B-008 order (X1), now with a host remount for "the same run keeps it";
    - X3;
    - "open C";
    - the D-17 cases: the same-scope reopen, Projects, and the pick with no host mounted.
  - **Added:**
    - a pick with no run shown, through a `null` interim;
    - a pick with a run shown, then another scope → its default, during an open too (the accepted residual);
    - H-17, committed: a click on the selected Team, a pick, Back to a chat → Activity;
    - an empty workspace, a pick, then a run opened → the pick stays;
    - a pick with no host mounted, applied at mount to a run shown, is not held.
  - **Replaced:** X4, X5 and S-H4. As token cases they no longer apply: no token is read.
  - The spec cases still set the selection token, to replay the real order. The composable does not read it.
  - **Results:**
    - 14/14 at the fix (H-20).
    - On `f40cb87d18`'s composable, 4 cases fail: the B-008 order, X3, the null interim and the empty workspace (H-21).
    - On `74465ba2f2`'s composable, 4 cases fail, among them H-17 (H-21).
  - Every spec file that references `useRightSideTabs`: 9 files, 121/121 (H-22).
  - `pnpm typecheck`: PASS, production 0, test files at the baseline (H-23).
  - **The real stack**, under env -i, with a fresh synthetic seed under `/tmp/imp685h`, removed after: B-003, B-008 and B-009 Pass (H-24, H-25; load 8.8).
- **Rerun plan for API/E2E** (the reviewer's CRR-002, as SR-020 revises it):
  - the spec cases above, the contextual-default spec, the specs that reference `useRightSideTabs`, and the web typecheck;
  - on the real stack: B-008, B-009 and B-010 (Back → the Org's default);
  - the forced-gap variant now expects the base's behavior.
  - The whole web suite and the phone probe stand: the change stays in `useRightSideTabs.ts`.
  - After a pass, B-009 (and B-010, if it becomes durable) need the code reviewer's test-code review.

# Round H, Local Fix CR-H-002 (IR-H3): returned as a Design Impact

- **Trigger:** the code reviewer's CRR-002 (`code-review-report.md`, CR-H-002). At `79b4426c67`, an open that settles with no pick (X4), never clears its token (X5), or brings no scope change (S-H4) stays "in progress". A later ordinary pick then latches onto it, and Back (a scope change with no token) skips the default (B-010).
- **The fix** (`74465ba2f2`, `useRightSideTabs.ts` only, no timers):
  - An open settles at the first scope applied after it began, picked or not. A `null` key is not a scope.
  - It also settles when another run is shown in the same scope: another member of the Org already shown (S-H4, through a watch on the shown run).
  - Its end no longer depends on the token being cleared, and `openCommitted` is gone. After it settles, a pick is ordinary, and the next different scope gets its default.
  - The scope of a picked open keeps the pick when it comes back; another scope releases it.
  - The module comment states this rule.
- **Tests:**
  - X4, X5 and two S-H4 cases (the pick after, and before, the other member is shown) are durable. All four fail at `79b4426c67` (H-16) and pass at `74465ba2f2`, 14/14 (H-15).
  - The interim case now uses a `null` interim, the evidenced shape (rule 11).
  - X1–X3, "open C began and committed", the same scope reopened, Projects and the pick with no host mounted stay green.
  - Every spec file that references `useRightSideTabs`: 9 files, 121/121 (H-18).
  - `pnpm typecheck`: PASS, production 0, test-file errors at the baseline (H-19; the load was 31 at the start).
  - The real stack was **not run** this round. The design may change, so B-008, B-009, the forced gap and B-010 wait for that decision.
- **Why this goes to the Solution Designer, not to API/E2E** (the reviewer's condition: "If neither works within `useRightSideTabs`, return it to the Solution Designer rather than widening the fix"):
  - An open that changes nothing on screen never settles. Neither its token nor the scope or run shown says it is over.
  - A real path: a click on the row of the Team already selected. `onSelectTeam` (`useWorkspaceHistorySelectionActions.ts`) begins a token, then only toggles the tree: no route push, no target change. `onOpenTeamRun` on the selected Team does the same.
  - After that click, a pick latches onto the open. Back to a chat keeps the pick, where the base shows Activity. H-17 is a throwaway spec case (not committed): `artifacts`, expected `progress`. This is a D-17 regression on that path; it is also present at `79b4426c67`.
  - Inside `useRightSideTabs`, nothing tells this open apart from X5's (a token, never cleared, with its scope still to come) or from a pick in the gap of an open from Org A to Org B (another scope shown at the pick). The open's target, or its root run, is known only to the click handlers that begin the token.
  - **The options I see:**
    - (a) The open carries its target: for example, `beginSelectionIntent` takes the target's root run, or a no-change open ends its own token. This widens the fix to the token's callers (about 25 call sites, or only the ones that change nothing).
    - (b) A pick made while a scope is shown is ordinary; only a pick with no scope shown (a `null` key, as in B-008) belongs to the open. This fixes the no-change opens inside the composable. But it loses a pick made in the gap of an open from Org A to Org B, unless the key passes through `null` in between. That is not established on the real stack.
    - (c) Accept the no-change path as a residual of REQ-H1, and record it as a follow-up.

# Round H, Local Fix CR-H-001 (IR-H2)

- **Trigger:** the code reviewer's failure-origin review CRR-001 (`code-review-report.md`, CR-H-001), after API/E2E's API-REV for Round H. Under load, B-008 fell back to Messages in 3 of 9 runs, and API/E2E's X3 spec reproduced it every time at `19d57ba0d5`.
- **The cause** (the reviewer's, from the code and the d2 trace):
  - The open's route push clears its selection token in `onBeforeRouteUpdate` (`useWorkspaceRouteSelection`) before the route, and so the scope, updates.
  - A pick in that gap read no token, so the Org's default took the tab back.
  - My IR-H1 comment and first spec case assumed the token clears when the scope arrives. That assumption was wrong.
- **The fix** (`79b4426c67`, `useRightSideTabs.ts` only, no timers):
  - The composable tracks the open itself, in `followOpen` (a sync watch on the selection's token, before the scope watch). The open begins at a new token, is committed when that token is cleared, and ends when a scope arrives after that.
  - A scope that arrives before the commit (none, or an interim view) does not end it.
  - A pick records the open in progress, not the live token.
  - Once the open's scope applies, that scope coming back keeps the pick, and another scope releases it and gets its default. This closes OBS-H-1 (X2).
  - The module comment now states this, replacing the wrong one at lines 27–30.
- **Tests:**
  - X3 is durable in `useRightSideTabs.contextualDefault.spec.ts`, with a second case: an interim scope before the commit keeps the pick, and then another scope releases it.
  - At `19d57ba0d5` both new cases fail (H-13); at `79b4426c67` the spec passes 10/10.
  - API/E2E's X1–X3 (`useRightSideTabs.apiProbe.spec.ts.txt`) pass 3/3 on the fix (run from a temporary copy, not committed).
  - Every spec that touches `useRightSideTabs`: 9 files, 117/117. `pnpm typecheck`: PASS, production 0, tests at the baseline.
  - The real stack under env -i (a fresh synthetic seed under /tmp): B-008 and B-009 Pass in 3 of 3 runs (H-14). The load was 8–13, so those runs were not under load; the repeated run under load is in API/E2E's rerun plan.
- **Rerun plan for API/E2E** (the reviewer's): X3 (now durable), the contextual-default spec, `RightSideTabs.spec.ts`, the web typecheck; B-008 repeated under load and B-009 on the real stack. The phone probe and the whole web suite stand, since the change stays in `useRightSideTabs.ts`.

# Round H (IR-H1)

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Small / Low, direct. Next: `/api_e2e_engineer`. No release.
- **Requirements:** REQ-H1, REQ-H2; AC-H1…H3. **Design spec:** "Round H" (SR-019, `16bb02751e`).
- **Base:** origin/personal `f40cb87d18`, as the branch was cut. No merge this round.

## Current Implementation Summary

**H1 (FU-751-04): a tab picked while an Org opens at a member stays.**
- **The cause, confirmed on the real stack** (temporary logging, not committed):
  - The member click begins a run-tree selection, with a new intent token.
  - The user picks Artifacts 83 ms later. There is no target yet: the scope key is `null`, the route and the selection subject are empty. The pick records the key `null`.
  - The Org's scope `agent_org:<id>` arrives 47 ms later, differs from `null`, and the contextual default re-applies Messages (H-03, H-04).
  - The designer's likely cause was right.
- **One more fact** (H-08, H-09): the selection clears its intent token as it commits, which is when the scope arrives. So "the pick's token equals the current token", my first fix (`b1c9836c3c`), still failed B-008 on the real stack.
- **The fix** (`19d57ba0d5`, in `useRightSideTabs`, no timers):
  - At an explicit pick, the composable records the open in progress, the selection's intent token.
  - It tracks the latest open begun: a sync watch on the selection's intent while a tabs host is mounted, registered before the scope watch.
  - When a scope arrives, the pick stands if its open is still the latest begun, and the key is taken as applied.
  - A newer open, whether or not it has committed, applies its own default.
- **Unchanged (D-17):**
  - the default applies when nothing was picked, or when the pick was made with no open in progress;
  - the same scope reopened keeps its tab;
  - Projects is kept;
  - a pick made with no mounted host wins at the next mount.
- **`docs/chat.md`** gains one sentence on picks made during an open.
- **The probe:** `owner-scoped-file-reads-probe.mjs` gains case **B-008**: a member click, then Artifacts at once; the panel is checked at 0.3 s, 3 s and 15 s. B-003's comment now points to B-008.

**H2 (FU-738-005):** the last bullet of "Live Run Stream Reconnection" (`docs/agent_execution_architecture.md`) said the agent run is caught up from stored state before its socket opens. It now says what `agentRunStreamReconnection.ts` and the section's table say: the attempt opens the socket, and the stream's first snapshot is the catch-up. No other line in the web, server or root docs repeats the old claim. ("while `waiting`, it catches up now" stays: that catch-up is the attempt.)

## Routing Classification

- Small / Low: confirmed. One composable, its spec, a probe case and docs. No server, stored-data, contract or rule-file change (AC-H3).

## Implementation Trace

| Behavior | Path | Result |
| --- | --- | --- |
| REQ-H1 / AC-H1 | `composables/useRightSideTabs.ts` (`explicitTabIntent`, `latestIntent`, the sync intent watch, the check in `applyContextualDefault`) | spec red on the base (1 of 8, H-05), green after; B-008 on the real stack: Fail on the base (H-03/H-04), Pass after (H-10) |
| REQ-H2 / AC-H2 | `docs/agent_execution_architecture.md` | the bullet rewritten |

## Self-Review

- **No timers.** The intent token is the one the selection already makes.
- **The open's identity:** the selection store's own token, read and watched in the one owner. `agentSelectionStore` is unchanged.
- **The guards** are in the spec:
  - a pick with no open in progress;
  - a pick during an earlier open;
  - a newer open that begins and commits before its scope arrives;
  - the existing D-17 specs, all green.
- The temporary logging is gone (`git grep "H1 TEMP"` finds nothing).

## Checks Run

| Check | Commit | Environment | Result | Evidence (`evidence/round-h/`) |
| --- | --- | --- | --- | --- |
| H-00…H-02: install, the server build, `nuxi prepare`, the probe's seed | `16bb02751e` | env -i for the seed; synthetic root under `/tmp/imp685h` | Pass | `H-00-install.log`, `H-01-setup.log`, `H-02-seed.log` |
| H-03, H-04: B-008 on the base, with the temporary logging | base composable | env -i, real stack (server dist, `nuxi dev`, headless Chrome) | Fail (the panel back on Messages at 0.3/3/15 s); the key sequence | `H-03-b008-base.log`, `H-04-b008-base-route.log`, `H-04-base-probe/` |
| H-05: the contextual-default spec on the base composable | `f40cb87d18` composable | macOS | 1 Fail (expected red) | `H-05-spec-red-base.txt` |
| H-08, H-09: B-008 on the first fix; the intent sequence | `b1c9836c3c` | env -i, real stack | Fail: the token is cleared at commit | `H-08-probe-fixed.log`, `H-09-b008-intent.log` |
| H-10: B-003 and B-008 | `19d57ba0d5` | env -i, real stack | **Pass**: Artifacts at 0.3/3/15 s, no browser errors; B-003 Pass | `H-10-probe-final.log`, `H-10-probe-final/` |
| H-11: every spec that touches `useRightSideTabs` (9 files; `RightSideTabs.spec.ts` included) | `19d57ba0d5` | macOS, `--maxWorkers=2` | 115/115 | `H-11-specs.txt` |
| H-12: the web typecheck (`pnpm typecheck`) | `19d57ba0d5` | macOS | PASS (production 0; tests at the baseline 85 in 35 files) | `H-12-web-typecheck.txt` |

- Not run: the whole web suite and other probes (API/E2E's).
- The load was 13–110 from other work; one probe ran at a time; `/tmp/imp685h` was removed.

## API / E2E Still Required

- The whole web suite; B-008 and B-003 as you choose; the Team case (a Team member click, then a tab at once) if you want the same check for a Team.

# Round E3 (IR-E3-1)

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Medium / Low, direct. Next: `/api_e2e_engineer`. This is the last build round.
- **Requirements:** REQ-E3-1, REQ-E3-2; AC-E3-1…3.
- **Design spec:** `design-spec.md`, "Round E3", SR-018 (`3a185a81a3`).
- **Base:** the branch after Round E2, `770cc00f6f` and its docs. No merge this round.

## Implementation Trace

| Item | Change | Files | Result |
| --- | --- | --- | --- |
| E3-1 removal steps | In `perform`, `removeHere` and `removeThere` treat `PEER_NOT_FOUND` as done: the step's goal, "the record is absent", is already met (`absentAlready`). No other code is softened | `services/nodeCollaboration/nodeCollaborationConnector.ts` | Connector spec: `PEER_NOT_FOUND` on both steps is done; another refusal fails with the node's code and words; an unanswered request is `PEER_UNREACHABLE` with its cause. An older case used `PEER_NOT_FOUND` as its example failure; it now uses a real refusal |
| E3-1 dialog | The summary of a failed "remove there" follows the failure's kind: no answer gives the existing "could not be reached"; a refusal gives the new "Removed here. <node> refused to remove this node (<reason>), …" (en, zh-CN). The step line already worded each kind: `failureText` gives "<node> refused the change: <reason>" or the cause | `components/settings/nodes/NodeChangeDialog.vue`, `localization/messages/{en,zh-CN}/nodesPage.ts` | Dialog spec: refused, unreachable, the revocation step, zh-CN |
| E3-1 revocation | The registry IPC (`upsert-node-registry`) now answers `NodeRegistryChangeResult { snapshot, revocation? }`. For a removal it commits the list change (saved and broadcast, as before), then **awaits** `nodeConnectService.nodeRemoved`. That now answers `revoked` (204, 404 or 401), `noCredential`, `refused {code, message}` or `unreachable {message, reason}`; before, it was fired and forgotten. `nodeStore.removeRemoteNode` returns the revocation (null in a browser). The connector plans a `revokeAccess` step after `removeFromList` when the list revokes access (the desktop app; `revokesAccess`). The step's status is that outcome, and the list change stands either way | `types/node.ts`, `electron/nodeRegistryTypes.ts`, `electron/nodeAccess/nodeConnectService.ts`, `electron/application/electronApplication.ts`, `electron/types.d.ts`, `types/electron.d.ts`, `stores/nodeStore.ts`, `services/nodeCollaboration/{nodeChangePlan,nodeCollaborationConnector,windowNodeCollaborationConnector}.ts` | Service spec: the outcomes, with the credential forgotten here either way. New application spec (`ElectronNodeRemovalRevocation.spec.ts`): the IPC answers the new list and the awaited revocation, after the save; with no service, `noCredential`; a rename answers the list only. The other specs that mock the IPC now answer `{ snapshot }` |
| E3-1 / E3-2 rendered | The nodes-page probe's MN-06 (a fresh pair, MN-02, then Remove) waits for the outcome. It asserts the dialog closes with no failed step and that **neither node keeps any record** of the other (not only "paired"). New MN-E3-2: beta is started as a desktop app starts its server, and its row shows its version | `tests/e2e/remote-nodes-page-probe.mjs` | IMP-E3-05, IMP-E3-06 |
| E3-2 | `GET /rest/node-update` without a starter answers `{ inPlaceUpdate: "unavailable", version: <the embedded server's version or null> }`. The version is read from **`AUTOBYTEUS_RELEASE_VERSION`**, which the desktop already sets to `app.getVersion()` in `buildServerEnv` (autobyteus-581, for sandboxes). So no new variable and no desktop change, only a comment there and in its spec. C1's field and type are unchanged; the route's doc comment is updated | `src/node-update/node-update-routes.ts`; `tests/unit/node-update/node-update-routes.test.ts`; `electron/server/baseServerManager.ts` (comment); `NodeServerUpdate.spec.ts` (a new case: a desktop app's node shows "Server <version>" and no button); `autobyteus-web/docs/settings.md` | Red on HEAD (2 fail), then green 13/13. Web 14/14; the desktop environment spec 4/4 (`IMP-E3-2-01`). The web needed no product change: `versionText` shows a non-null version, and only `available` offers an update |
| Docs | `settings.md`: the removal rule, the per-kind wording, the revocation step; the version line | `autobyteus-web/docs/settings.md` | — |

**Note for the designer, E3-2:** the design named `AUTOBYTEUS_SERVER_VERSION` as an example. The desktop already passes its version as `AUTOBYTEUS_RELEASE_VERSION` (`RELEASE_VERSION_SETTING`, autobyteus-581), so the route reads that variable rather than adding a second one with the same value.

## Checks Run (E3)

| Check ID | Command | Commit / tree | Code it exercises | Result | Evidence |
| --- | --- | --- | --- | --- | --- |
| IMP-E3-1-01 | the connector, dialog, node-access service and application specs, `--maxWorkers=2` (web and electron configs) | E3 working tree on `3a185a81a3` | the files in E3-1 | Red on HEAD's product files: 15 failed. Green: 32/32 (web) and 18/18 (electron) | `IMP-E3-1-01-remove-outcome.log` |
| IMP-E3-2-01 | the node-update route spec; `NodeServerUpdate.spec.ts`; `platformServerEnvironment.spec.ts` | same | E3-2 | Red: 2 failed. Green: 13/13, 14/14, 4/4 | `IMP-E3-2-01-node-version.log` |
| IMP-E3-03 | the web node-page specs (`components/settings/nodes`, `services/nodeCollaboration`, `nodeStore`, `NodeManager`, `useAddWithAccessCode`) | same | E3-1's callers and the changed IPC mocks | 154/154 | this table |
| IMP-E3-04 | typecheck, web and server; web guards and the literal audit | same | the whole tree | PASS at 85 and 969; guards pass | this table |
| IMP-E3-05 | `pnpm -C autobyteus-web test:e2e:remote-nodes-page`, isolated nodes under `env -i` (MN-06: a fresh pair, then Remove) | E3 working tree | E3-1 rendered | **Red** on HEAD's web code: MN-06 fails, showing "✗ Remove this node from gamma: gamma refused the change: No peer node '…' is paired" and "gamma could not be reached". That is the founder's report reproduced. **Green:** every case passes; MN-06 ends with every step done and no record on either side | `IMP-E3-1-02-nodes-probe/` (red and green screenshots, MN-06 facts) |
| IMP-E3-06 | the same probe, final run with the server rebuilt with E3-2; beta started with `AUTOBYTEUS_RELEASE_VERSION=9.9.9-probe` as the desktop starts its server (new case MN-E3-2) | E3 working tree | E3-2 rendered | All 11 cases pass. MN-E3-2: beta "Server 9.9.9-probe" with no update button; gamma "Server version unknown" | `IMP-E3-2-02-nodes-probe/` |

- Not run here, and why: the desktop app's own window (Electron) for the revocation step. The browser probe has no desktop credential, so it has no revocation step. The step's outcome is proven by the service and application specs; a rendered Electron check is left to API/E2E if its harness allows.

# Round E2 (IR-E2-1) and E-9 (IR-E3)

## Branch line (for delivery)

| Commit | What | Part of |
| --- | --- | --- |
| `71851cea6e`, `960a28f887` | Round E: E-1…E-8 | Round E |
| `8bd90ed4d4` | the designer's Round E2 design (docs) | (docs) |
| **`98530a1f99`** | **the base merge for E2**: `origin/personal` `fb5ee68322` (autobyteus-661, 688 and later) into the branch. One conflict, in the mobile-shell probe's header list; both sides' lines kept | E2's base |
| `3890401ff3` | fix after the merge: RC-57's declared piece (E-1) signs with the node key. 661 replaced the shared-secret signature | Round E on the merged line |
| `cac5eaadd1` | the designer's SR-014 (E-9) docs | (docs) |
| **`c4fbff6be3`** | **E-9**: direct peer requests without keep-alive | Round E. It needs 661's `PeerConnector`, so it can only sit after the base merge |
| `c66b5f09a2` | E2-1, E2-2 | Round E2 |
| `a6ce3141e1` | E2-3, E2-4 | Round E2 |
| `1d7b13c589` | E2-5 | Round E2 |
| `fb2e509887` | merge of `origin/personal` `9c8ed2856e` (Round E delivered), before E2's handoff | base |
| `fe3f7a5c1f` | E2-6 | Round E2 |
| (the next commit) | E2-5 refined (SR-017) | Round E2 |

**Round E without E2:**
- Round E on its own line ends at `960a28f887`, with SR-012's docs.
- E-9 cannot be applied there: `peer-connector.ts` exists only after 661, so E-9 needs the base merge.
- `3890401ff3` is needed on any line with the merge, for RC-57 to sign with node keys.

## E-9 (SR-014, REQ-E4's outcome, AC-E10)

| Item | Change | Files | Result |
| --- | --- | --- | --- |
| E-9 | `PeerConnector` gives every direct target one undici `Agent({ pipelining: 0 })`, so there is no keep-alive and each request opens its own connection. Before, direct targets used `dispatcher: null` (Node's shared pool). The connector closes it together with the relay's dispatcher in `close()`. Relayed targets are unchanged, and there is no retry. `PeerTarget`'s direct `dispatcher` is now a `Dispatcher` | `src/remote-collaboration/channel/peer-connector.ts` (and a comment in `peer-run-observation-client.ts`); `tests/unit/remote-collaboration/peer-connector.test.ts` | **Spec:** red on the old connector (4 fail), then green 7/7 three times (`IMP-E9-01`). It covers: one no-keep-alive dispatcher for every direct target, not a relay's; 3 requests open 3 connections, while Node's shared pool reuses (the control); a peer WebSocket opens directly through it; it closes with the connector. **Trace:** the E-4 script with the connector as a third client, 12 rounds per variant (`IMP-E4-trace/peer-restart-trace-e9.*`). With the client blocked through a same-port restart, the **connector fails 0 of 24**, while in the same run the global `fetch` fails 13 of 24 (`ECONNRESET`) and the `http` agent 24 of 24. **The whole RC file:** `IMP-E9-02` |

My E-4 finding, that "fetch never reuses a stale socket", was wrong: 6 blocked trials were too few. The trace notes are corrected.

## Round E2 (SR-013)

| Item | Change | Files | Result |
| --- | --- | --- | --- |
| E2-1 (661 FU-04) | The expiry case waits for the record's final state with `vi.waitFor` and a named 5 s limit (`EXPIRY_REMOVAL_LIMIT_MS`), not 200 `setImmediate` ticks. The removal promise is internal to the timer, so the case cannot await it. The folders are still asserted kept | `tests/unit/sandboxes/sandbox-manager.test.ts` | The case passes 5/5; the file passes 10/10; no `setImmediate` is left (`IMP-E2-1-01`) |
| E2-2 (661 FU-11) | `liveProcessCwds` (`tests/e2e/helpers/process-liveness.ts`) calls `pgrep` and `lsof` by absolute path (macOS, then Linux). Only `pgrep` exit 1 means "no process"; `lsof` exit 1 means some pids ended, and the rest are listed. A missing or failing tool throws, naming the tool. The two-server file uses it | the helper, its spec `tests/unit/e2e-helpers/process-liveness.test.ts`, the two-server file | **Red:** under `PATH=/usr/bin:/bin` the old helper reports a live process as not live. **Green:** the spec passes 5/5 under that PATH, including a missing `lsof`, a missing `pgrep` and a failing tool (`IMP-E2-2-01`). The whole file under a minimal PATH: see Checks |
| E2-3 (661 FU-15) | One shared start step, `startFromRunList` in `mobile-shell-probe.mjs`: a fresh load of `/mobile` (the list), then the visible run tree. MSP-124, MSP-685-2 and MSP-685-3 start with it instead of `reload`, which kept the open run in the address (`?run=`), leaving the tree hidden: the 661 failure | `mobile-shell-probe.mjs`, `mobile-person-avatar-cases.mjs` | See Checks |
| E2-5 (SR-015, SR-017, AC-E2-6) | The registry-order test's rule cases (AC-009) call `orderProblems` with a released list defined in the test (`["20200101_a" … "20200105_e"]`) and new entries dated relative to it. Before, it hard-coded `20261130_a`, which beta.7's released `20261201_peers_to_node_keys` overtook. Only the cases on the real registry read the real `released-migration-order.json`. Every assertion stays. Test code only. (SR-015's first version derived the dates from the newest released entry; SR-017 replaced that, and its helper is gone) | `tests/unit/app-data-migrations/app-data-migration-registry-order.test.ts` | Red on the merged branch (1 fail), then green 6/6. With a later released entry appended to a temporary copy of the order file, AC-009 still passes; the file was restored (`IMP-E2-5-01`) |
| E2-6 (SR-016, FU-E1, AC-E2-7) | `AUTOBYTEUS_LIVE_STRICT` joins `TEST_ENVIRONMENT_ALLOWLIST`, so strict live mode reaches the live suites in the isolated folders (unit, integration, app-data-migrations), as TESTING.md says. The comment on `requireLiveClaudeKey` is corrected: under the old setup, strict mode skipped | `tests/setup/test-environment-isolation.ts`, `tests/helpers/live-claude-home.ts`; new spec `tests/unit/test-setup/test-environment-isolation.test.ts` | With a synthetic key-less vault, strict mode: before, 5 skipped; now **5 failed** with "LIVE_PROVIDER_UNAVAILABLE: missing capability provider.anthropic.api-key (test vault …)". Without strict mode: 5 skipped with the reason. Spec 2/2: the entry is allowed; the app's `AUTOBYTEUS_*`, the vault selector and credentials stay out (`IMP-E2-6-01`) |
| E2-4 (661 / 692 docs) | `private_network.md`: one subsection, "What the program opens…". It lists one loopback TCP listener, the tsnet-only port 8000, two magicsock UDP sockets on all interfaces (authenticated WireGuard, sealed disco, replies to its own STUN only), and outbound HTTPS to control and DERP. It says why REQ-014 holds. Each fact cites `AutoByteus/autobyteus-network` at `25f22aa` or its pinned `tailscale.com v1.106.1`, file and line. 661's archived REQ-014 gains the dated clarification line, unchanged otherwise | `autobyteus-server-ts/docs/modules/private_network.md`, `tickets/done/autobyteus-661-private-network/requirements-doc.md` | Diff and citations |

## Checks Run (E-9 and E2)

- **Merged tree:** after `pnpm install` (661 added `undici` and `bonjour-service`):
  - the server typecheck passes at baseline (969);
  - the web typecheck passes at baseline (85);
  - the phone bundle was rebuilt from the merged tree.
- **The whole two-server RC file** at `c66b5f09a2`, with the server built with E-9: 61/61, peer WebSockets included (`IMP-E9-02`).
- **E2-3:** 661's failing selection (MSP-105, MSP-688-1, MSP-124, MSP-685-2, MSP-685-3), in the probe's order, now passes 5/5. Each case alone passes too (`IMP-E2-3-01`).
- **E2-2:** the whole RC file under `env -i` with a minimal PATH (`<node dir>:/usr/bin:/bin`, so no `/usr/sbin`): see `IMP-E2-2-02`.
- **Each heavy run** started after a look at `uptime`, one at a time, with no wait loops (the PM's correction).

# Round E (IR-E1)

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Medium / Low, direct. Next: `/api_e2e_engineer`.
- **Requirements:** REQ-E1…E6 and AC-E1…E7 (FU-A1…A4, FU-B1, FU-C1).
- **Design spec:** `design-spec.md`, Round E (E-1…E-6), SR-011 (`0dbe78f161`).

## Current Implementation Summary

- Implementation cycle: `Initial` (Round E). Revision `IR-E1`.
- **One product change:** E-2, the AGY Stop's error names the process table's cause.
- E-4's trace found no product cause, so `peer-client.ts` is unchanged and there is no retry.
- The rest is test code.

## Routing Classification

- Task size: `Medium`. Architecture risk: `Low`, confirmed: E-4 needed no behavior change; E-2 changes an error's text only.
- Selected route: `Direct`.
- **New design impact: one new item for the designer** (below): E-2's named cause showed up live, with `ps` over the 2 s limit. The designer decided it in SR-012 (E-7), and also E-8.

## Implementation Trace

| Item | Change | Files | Result |
| --- | --- | --- | --- |
| E-1 (FU-A1) | RC-57's oversize piece goes as a raw request. It is signed for all 8 MiB + 1 KiB and declares that length, but writes only the first 64 KiB, then reads the answer with the write still open. Fastify 5 refuses on the declared `content-length` before reading the body (`content-type-parser.js` `rawBody`), after the gate's header checks. So no write races the early close. The assertion is now status **and** code (`413`, `FST_ERR_CTP_BODY_TOO_LARGE`) | `remote-delegation-two-server.e2e.test.ts` (`putDeclaredPiece`) | RC-57 passes (`IMP-E-01`) |
| E-2 (FU-A2) | `readProcessTable` throws a readable error with the original as `cause`: "ps did not answer within 2 s" (ETIMEDOUT), "ps could not start (<code>)", or "ps exited with <code or signal>". The Stop's `AggregateError` message ends with that cause: "AGY exact background ownership discovery remains unconfirmed: <cause>." The 2 s limit is unchanged | `src/utils/process-tree.ts`, `src/agent-execution/backends/antigravity/stream/agy-stream-process.ts`; specs in `process-tree.test.ts` and `agy-stream-process.test.ts` (the second runs the real `readProcessTable` on a mocked `spawnSync`) | Red on HEAD (5 fail), then green 28/28 (`IMP-E2-01`) |
| E-3 (FU-A3) | Before the live wait, RC-33 has beta's owner wake the studio coordinator and waits for the wake's own answer, then asserts the coordinator runs, as RC-12 does. The 30 s live wait is unchanged | `remote-delegation-two-server.e2e.test.ts` | RC-33 passes; its precondition is asserted and recorded (`coordinatorLiveAtStart`) |
| E-4 (FU-A4) | **Trace first** (`IMP-E4-trace/trace-notes.md`, deterministic, no load). Real Fastify peers were restarted on the same port and sent to at once: graceful and SIGKILL, each also with the client's event loop blocked through the restart. alpha's client (undici `fetch`) **never** reused a stale socket (12/12 ok). The RC file's capturing proxy (`http` global agent) **does**, when it has not read the close: `socket hang up`, which alpha sees as FU-A4's "fetch failed". **Design branch 3:** no product change; the candidate is closed as not reproduced. RC-60 now waits for beta to answer a signed peer request through the proxy before delegating (`betaAnswersThroughProxy`) | `IMP-E4-trace/*`; `remote-delegation-two-server.e2e.test.ts` | RC-60 passes; beta answered at the first attempt (`answeredAfterRestart: ["200 beta"]`) |
| E-5 (FU-B1) | The gate is `RUN_CLAUDE_E2E=1` alone. Each live test's `beforeEach` calls the shared `requireLiveCapability(ctx, "provider.anthropic.api-key")` (`requireLiveClaudeKey` in `live-claude-home.ts`): a vault without the key gives a skip with TESTING.md's reason, and `AUTOBYTEUS_LIVE_STRICT=1` gives a failure. `liveClaudeTestVault` is removed | `tests/helpers/live-claude-home.ts` and the three suites | **Red on HEAD:** a synthetic vault without the key fails 5/5 (SDK client suite). **Green with the same vault:** 21 skipped, each with "missing capability provider.anthropic.api-key (test vault <dir>)", plus 1 non-live pass. No gate: skipped. Gate without a vault: skipped with the run-database reason (`IMP-E5-01`). **With the key (paid):** 22/22 pass, `~/.claude` unchanged (`IMP-E5-02`) |
| E-6 (FU-C1) | SGD-05/06 (b) is judged on the recorder's button states from the press on (`lostStopSequence` in the wire fixture), not one read at 300 ms. "Stopping…" (busy, disabled) comes first; only "Stopping…" until Stop is offered again (enabled); the offer comes after the drop; no Send in between | `tests/e2e/fixtures/stop-generation-wire.mjs`, `stop-generation-probe.mjs`, `__tests__/stop-generation-wire.spec.ts` | Spec 12/12: three good recordings, including a 263 ms reconnect that the old sample failed, and **seven mutated recordings, each failing with its reason**. Probe, 3 runs each started below 40: **SGD-06 3/3 Pass**, and the sequence holds in all six (b) recordings (`IMP-E6-02`). SGD-05 failed once, on the follow-up Stop, not on the sequence: see below |

## E-7 and E-8 (SR-012, the designer's decisions on the two findings)

| Item | Change | Files | Result |
| --- | --- | --- | --- |
| E-7 (REQ-E7, AC-E8) | The AGY Stop's group discovery reads the process table **once more on a timeout**, with the same 2 s limit (`readProcessTableOnceMoreOnTimeout`). An exit or a spawn error is not retried; a second timeout is the named cause. The timeout is recognized by the error's cause code, ETIMEDOUT (`processTableTimedOut` in `process-tree.ts`), not by its text. The shutdown sweep and the limit are unchanged. **Note on the 5 s deadline:** as before E-7, the stop's 5 s deadline starts after discovery, so discovery can now take up to two `ps` limits (about 4 s) before it | `agy-stream-process.ts`, `process-tree.ts`; specs | Red on the old stop code (2 fail), then green 33/33 (`IMP-E7-01`): a timeout then an answer stops the groups the answer shows (two reads, each with the 2 s limit); two timeouts give the named cause; an exit or a spawn error is read once |
| E-8 (REQ-E8, AC-E9) | The RC file's capturing proxy forwards with `agent: false` (a new connection per forwarded request). RC-60's wait stays. FU-A4's product candidate is closed as not reproduced (`IMP-E4-trace`) | `remote-delegation-two-server.e2e.test.ts` | The RC file 62/62, built with E-7 (`IMP-E78-02`); server typecheck PASS at 969 |

Machine load: from SR-012 on, the PM's corrected rule applies. I look at `uptime` before each heavy run and run one at a time, with no wait loops. The host rebooted during the first E-7/E-8 check run, so typecheck and the RC file were run again (`IMP-E78-02`).

## New item for the designer: the 2 s `ps` limit (E-2's named cause, live)

In stop-probe run 3 (started at load 39.6, which other sessions raised to about 59), SGD-05's **follow-up** Stop was answered `failed: INTERRUPT_EXECUTION_FAILED`, with the toast "Could not stop Stopper 37af. Please try again.". The node log, now with E-2's message:

`AGY_EXACT_STOP_FAILED AggregateError: AGY exact background ownership discovery remains unconfirmed: ps did not answer within 2 s.`

- Right afterwards, ten `ps` reads took 23–27 ms (881 processes, load 58), so this was a rare stall over 2 s, not the usual speed.
- A user's Stop then fails and has to be pressed again.
- The design left the 2 s limit unchanged "unless E-2's named cause later shows otherwise; that would be a new item". It now has, once.
- Not changed here.

## Checks Run

- Server typecheck: PASS at baseline (969).
- Server build: rebuilt with E-2, before the e2e runs.
- The two-server RC file: **62/62** at load 20–25, no induced load (`IMP-E-01`).
- Specs: E-2 red, then green; E-5 red, then green; E-6 spec 12/12.
- The stop probe (`IMP-E6-02`) and the live Claude suites (`IMP-E5-02`): as above.
- Server `test:unit --maxWorkers=2`: 1127 files, 9413 passed (`IMP-E-03`).
- Web typecheck: PASS at baseline (85).
- Load: every heavy run started at `vm.loadavg` below 40, one at a time. The probe runs rose above 40 from other sessions' work.

## API / E2E Still Required

- RC-33's wake path, with the coordinator actually idle-stopped. In this run it was already running at the start (`coordinatorLiveAtStart: true`); the assertion holds either way.
- SGD-06 repeated further at load ≤ 40.

# Round D2 (IR-D2)

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Small / Low, direct. Next: `/api_e2e_engineer`.
- **Requirements:** REQ-D2 and AC-D2 (677 FU-002).
- **Design spec:** `design-spec.md`, Round D2 (D2-1…D2-3), SR-010 (`0c2eef3293`). SR-009's stored node ID is withdrawn (ARCH-REV-001).

## Current Implementation Summary

- Implementation cycle: `Initial` (Round D2). Revision `IR-D2`.
- Web only: the person-message label rule on a peer run, its node binding, specs, one product doc and the rendered check. No server, contract, stored-data or access-rule change.

## Routing Classification

- Task size: `Small`. Architecture risk: `Low`. Confirmed: the rule rests on the existing `admitsOwner` invariant; nothing on the wire changes.
- Selected route: `Direct`.
- New design impact: `None`.

## Implementation Trace

| Item | Change | Files | Result |
| --- | --- | --- | --- |
| D2-1 the label rule | `UserMessage.vue` takes `peerRunNode` (the run's node as this node labels it, when another node runs it) in place of `peerRun`. On a peer run a marked message (`peerOwnerNode`: stored, live, or the pending entry's `sender_peer_node`) is this node's person's: "You" with the picture; an unmarked one is "Owner of node <peerRunNode>" with the icon (existing `UserMessage.peerOwner` text, en and zh-CN). A blank mark counts as unmarked. This node's runs keep 677 W-2. The comment cites `admitsOwner` (`remote-run-links.ts:151`) and RC-35, and says the rule changes if the access model admits another poster. `AgentEventMonitor.vue` passes `peerRunNode = remoteRunFileNode(runId)` and always gives this node's picture; `UserMessage` decides where it shows. The feed and its latest row pass the prop through | `components/conversation/UserMessage.vue`, `components/workspace/agent/AgentEventMonitor.vue`, `AgentConversationFeed.vue`, `EventMonitorLatestRow.vue` (prop pass-through only) | Red on HEAD: 6 of 19 cases fail (`IMP-D2-01`). Green: 25 files, 151 tests (`IMP-D2-02`) |
| D2-1 specs | `AgentEventMonitor.messageSender.spec.ts`: 677's peer-run case ("rows show as before") is replaced by D2's: a marked message is "You" with the picture and an unmarked one "Owner of node studio" with the icon; pending entries built by the production `upsertPendingUserMessage` with and without `sender_peer_node`; the Chinese label. `UserMessage.spec.ts`: a table of the five cases (this node unmarked or marked; peer run marked, unmarked or blank). 674's `personAvatar` spec passes unchanged: its peer-run message is unmarked, so it keeps the icon and no picture is read | the two spec files | As above |
| D2-2 rendered | New `MSP-685-2` in `tests/e2e/mobile-person-avatar-cases.mjs` (mobile-shell probe; alpha's window, beta holds the run). Beta's owner writes into the run on beta. Alpha's phone (production bundle, 390×844) and desktop (Nuxt dev, 1440×1000) each send a message live; each then reloads. Synthetic pictures: alpha amber, beta teal. **MSP-124** (674) keeps its control and "beta's picture never requested", and now expects the peer run's rows alpha's owner wrote to be "You" with alpha's picture | `tests/e2e/mobile-person-avatar-cases.mjs`, `tests/e2e/mobile-shell-probe.mjs` (header, arguments) | Both Pass (`IMP-D2-04`: six pictures and the facts). On every view, live and after a reload, alpha's three messages are "You" with alpha's picture and beta's three are "Owner of node beta-node" with the icon. Only alpha's picture is requested. Run 1 failed on the probe's own desktop check (it expected a `blob:` address; the desktop draws the picture by its address); corrected (`IMP-D2-05`) |
| D2-3 doc | `autobyteus-web/docs/agent_management.md`: the peer-run rule, the invariant it rests on, and that it must change with the access model. `node_access_model.md` does not describe the back-link check, so it is unchanged (per D2-3) | `autobyteus-web/docs/agent_management.md` | — |

RC-35 is unchanged.

## Checks Run

See `IMP-D2-05` and `IMP-D2-03`:
- web typecheck: PASS at baseline (85);
- the guards and the literal audit: pass;
- the case-ID check: no duplicates;
- web `test:nuxt --maxWorkers=2`: 836 files, 6524 passed;
- the phone bundle was rebuilt before the probe;
- the probe: MSP-124 and MSP-685-2 Pass.

**Machine-load rule, one slip:** I started the whole web suite at 14:44 at load 53, straight after the typecheck, without checking `uptime` again. Every other run started below 40.

## Observation for the designer (not changed; outside D2)

Alpha's own rows on beta's run show the text beta stores for its agent: "From the owner of node "alpha-node": …" under "You". This is 677's stored content, and this node's runs show the same prefix for a peer owner's message. It may be worth a follow-up: hide the prefix where the label already names the writer.

## API / E2E Still Required

- Alpha viewing a peer **Team member** run (D2-2 names standalone and Team member). The rule is the same component; MSP-685-2 covers the standalone peer run.
- The queued or held step while beta's run is busy (D2-2 step 1). By the specs, the pending entry comes from beta's admission state carrying `sender_peer_node`.

# Round D1 (IR-D1)

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Small–Medium / Low, direct. Next: `/api_e2e_engineer`.
- **Requirements:** REQ-D1 and AC-D1 (677 FU-001).
- **Design spec:** `design-spec.md`, Round D1 (D1-1…D1-3), SR-004.

## Routing Classification

- Task size: `Small–Medium`. Architecture risk: `Low`. Confirmed: an additive contract between the web and server of one release, and no stored data change.
- Selected route: `Direct`.
- New design impact: `None`.

## Implementation Trace

| Item | Change | Files | Result |
| --- | --- | --- | --- |
| D1-1 server | `event-monitor-active-trace-page-projection.ts` turns the stored notice (the replay's `system_task_notification` event) into one `notice` visual `{ senderId, content, messageId }`. The visual type and `EventMonitorNoticeVisual` join the GraphQL union | `event-monitor-active-trace-page-projection.ts`, `event-monitor-active-trace-page-types.ts`, `api/graphql/types/event-monitor-active-trace-page.ts` | Unit spec: a delegation notice, a background-task notice and an older notice with no id or sender. GraphQL e2e (`recent-run-projection-graphql`): a stored notice comes back as `EventMonitorNoticeVisual` before the agent's answer. Red on HEAD (`IMP-D1-01`) |
| D1-2 web | The fragment gains the notice's fields (codegen run). The browse presentation makes a notice its own item `{ kind: 'notice', segment: SystemTaskNotificationSegment }` (a missing sender becomes `'system'`, as in the replay), and it ends the agent's run of visuals: the same turn continues in a new row with its own key. The feed renders it with the latest feed's `SystemTaskNotificationSegment` component | `graphql/queries/runHistoryQueries.ts`, `generated/graphql.ts`, `services/eventMonitor/eventMonitorActiveTraceBrowsePresentation.ts`, `components/workspace/agent/AgentConversationFeed.vue` (511 → 514 lines; it was already over 500 at HEAD) | Browse presentation spec and feed spec: red on HEAD, then green |
| D1-3 probe | New case `MSP-685-1` (`tests/e2e/earlier-page-notice-cases.mjs`, run by the mobile-shell probe). The Project Task Manager delegates with its real `delegate_task`; echo turns take the run past 100 events; the node's earlier page holds the notice visual; the desktop (en and zh-CN) and the phone browse to the first page, where the "New task" row is on screen before the agent's answer | `tests/e2e/earlier-page-notice-cases.mjs`, `tests/e2e/mobile-shell-probe.mjs` (registration) | Pass (`IMP-D1-03`: three pictures and the facts). MSP-102, the earlier-page tool cards, also passes with the change |

## Checks Run

Each run started at load below 40, with `--maxWorkers=2` (`IMP-D1-02`):
- server and web typecheck: PASS at baseline (969 / 85);
- guards, the literal audit and `codegen:check`: current;
- the mobile-shell case-id guard: 4/4;
- server `test:unit`: 9406 passed;
- web `test:nuxt`: 836 files, 6517 passed;
- probes `MSP-685-1` and `MSP-102`: Pass.

# Round C (IR-C1)

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Small–Medium / Low, direct. Next: `/api_e2e_engineer`.
- **Requirements:** REQ-C1…C3 and AC-C1…C3, plus C-4.
- **Design spec:** `design-spec.md`, Round C. Revisions:
  - SR-003 (C-1…C-3);
  - SR-006 (C-4);
  - SR-008: C-3, option (b), the product change in `projectTaskStore.ts`, and the PM's machine-load rule.
- **Base:** `origin/personal` `373d9e42cd` (v1.5.15-beta.6, autobyteus-684 and autobyteus-43) is merged into the branch (`f62076c4ad`). An earlier local merge, made before the release hold, was undone unpushed.

## Current Implementation Summary

- Implementation cycle: `Initial` (Round C). Revision `IR-C1`.
- Product changes are web only:
  - the Team open race (C-1);
  - the add-node form layout (C-2);
  - the Task list's error while a read is in flight (C-3).
- Test changes: the probes and the wire fixture (C-3, C-4).

## Routing Classification

- Task size: `Small–Medium`. Architecture risk: `Low`. Confirmed: existing owners, no store-shape, wire or data change.
- Selected route: `Direct`.
- New design impact: `None` open. C-3's cause question was reported and decided (SR-008).

## Implementation Trace

| Item | Change | Files | Result |
| --- | --- | --- | --- |
| C-1 (REQ-C1, 654 FU-007) | `openTeamRun` throws a typed `TeamMountedElsewhereError` (`code: TEAM_MOUNTED_ELSEWHERE`, `when: at_start / while_loading`, in its own module) at both race points. Callers that select continue once on the mounted Team under the same intent: the member open from history uses `inspectTeamMember` with its selection mode (also after a recovery retry); the Team-only link selects the Team; the delegated runs treat it as a loaded Team (connect, then load the member). The history sync ignores it without a warning. The open's own load is discarded | `services/runOpen/teamMountedElsewhereError.ts` (new), `teamRunOpenCoordinator.ts`, `stores/runHistorySelectionActions.ts`, `services/workspace/workspaceNavigationService.ts`, `stores/delegatedRunsStore.ts`, `stores/runHistoryLoadActions.ts`; specs in the five spec files | 9 new cases fail on the base: both race points, desktop and mobile, the Team-only link, delegated runs, the sync (`IMP-C1-01`). The superseded-intent cases pass both ways, as guards. 126/126 with the change (`IMP-C1-02`). Re-checked against 684 (its `agentOrgContextsStore.ts` submissions line): no shared file or path |
| C-2 (REQ-C2, 654 FU-005) | `AddNodePanel.vue` is a container (`container-type: inline-size` on the form) with named grid areas, in the style of `NodeRow.vue`. Below 48rem of the form's content: address and name full width, then the switch and Add node on one line. From 48rem: one line | `components/settings/nodes/AddNodePanel.vue`; probe case NP-C2 in `tests/e2e/remote-nodes-page-probe.mjs` | Before (`IMP-C2-01`): at the smallest window with Extra Large, the inputs are slivers. After (`IMP-C2-02`): wrapped and full width; one line in a very wide window. The whole nodes probe passes 15/15. **Measured threshold:** the query reads the form's content box in root rem. At Extra Large, the one-line layout starts at 48.25rem of content (a 1015 px form) in both languages, and there both inputs show their whole placeholders (en address 333 px text in a 373 px box; zh-CN 255 in 379). At an 800 px window with Extra Large, the English address placeholder (333 px) is wider than the full-width input (303 px); no layout can fit it there |
| C-3 (REQ-C3, DEC-C1, SR-008) | **Product:** `stores/projectTaskStore.ts` `read()` no longer sets `error: null` when a read starts. A loaded list keeps its status and error until the read's own outcome (success clears it, failure sets the new one). An initial load with no data keeps today's loading state. **Probe PT-E2E-008:** the failing route stays through the 3.2 s window, the `projectTasks(` reads in it are counted (`backgroundTaskReadsInWindow`), and the route comes off only before "Try again" | `stores/projectTaskStore.ts`; `stores/__tests__/projectTaskStore.spec.ts`; `tests/e2e/projects-feature-probe.mjs` | Three spec cases fail on the base: the error stays while a read is in flight, for a background success, a "Try again" and a background failure (`IMP-C3-02`). Green with the change, with the projects component specs, 157 tests (`IMP-C3-03`). The probe passed 17/17 without burners (machine load 166–335) and under burners (220–309), each with **0** background reads in the window (`IMP-C3-04`, `IMP-C3-05`). **The original under-load trigger is not reproduced** |
| C-4 (684 FU-01) | The stop probes' wire log keeps `ROOT_EXECUTION_EVENT` frames by `type` and `eventKind` (the event's `kind`) only, never content. Every case that counts from the log filters by the type it counts (`INTERRUPT_GENERATION`, `AGENT_COMMAND_ACK`, `SEND_MESSAGE`, snapshots), so no count changes | `tests/e2e/fixtures/stop-generation-wire.mjs`; new `tests/e2e/__tests__/stop-generation-wire.spec.ts` | Red on the old module, then green (`IMP-C4-01`) |

## Checks Run

- Web `test:nuxt` on the merged tree before SR-008: 836 files, 6514 passed.
- Guards pass.
- The specs above.
- The nodes probe: 15/15.
- The projects probe: 17/17 twice.
- After SR-008, each started at load below 40, per the PM's rule:
  - web typecheck: PASS at baseline (85);
  - `test:nuxt --maxWorkers=2`: 836 files, 6515 passed (`IMP-C-07`);
  - the projects probe with the SR-008 store: 17/17, PT-E2E-008 with 0 background reads (`IMP-C3-06`).

## Machine load (the PM's rule, binding since 2026-12-01)

- The probe runs under induced load (`IMP-C3-05`, and Round A's) came before the rule.
- Since the rule: no induced load, one heavy run at a time with `--maxWorkers=2`, and `uptime` below 40 first.

# Round B (IR-B1)

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Medium / Low, direct. Next: `/api_e2e_engineer`.
- **Requirements doc:** `requirements-doc.md`, Round B: REQ-B1…B4 and AC-B1…B5.
  - SR-002 designed B-1 and B-2.
  - SR-005 decided B-3 (the defect) and B-4 (§5.3).
- **Design spec:** `design-spec.md`, Round B (B-1…B-4). Commits `bb75067eb2` and `c49e1ffd72`.
- **Trace notes and the §5.3 coverage map:** `evidence/implementation/IMP-B1-00-trace-notes.md`.

## Current Implementation Summary

- Implementation cycle: `Initial` (Round B). Revision `IR-B1`. Solution revisions SR-002 and SR-005.
- The only product change is B-3: one loop in `agent-org-run-service.ts`. Everything else is test code and one test helper.

## Routing Classification

- Task size: `Medium`. Architecture risk: `Low`. Confirmed.
- Selected route: `Direct`.
- New design impact or escalation trigger: `None` open. The two Round B findings went to the Solution Designer and are decided (SR-005).

## Implementation Trace

| Item | Change | Files | Result |
| --- | --- | --- | --- |
| B-1 (REQ-B1) | Each expectation that changed cites CM-3, the Collaboration Model rule that settles it: the Org's delegating run is the `/manager` unit run; an Org's direct agents are runs of their own (their run-id surfaces answer as the Org's route does, while a Team member still gets nothing); and in an Org, `/helper` is another unit run ("not one of your task agents…"). §5.3's two direct reads follow CM-3 too | `project-change-feed`, `owner-scoped-member-file-changes`, `task-existing-copy-assignment`, `collaboration-contract-stories` (e2e) | The causes of all five journeys are traced in `IMP-B1-00`. All five files pass in full (22 passed, 2 skipped as before; `IMP-B1-03`) |
| B-3 (REQ-B3) | `AgentOrgRunService.deleteStoredRun` also calls `deleteAdHocTasksDelegatedFrom(unit)` for each deleted unit run, in the loop that already reports them to the episodic catalog. It stays best effort | `src/agent-org-execution/services/agent-org-run-service.ts`; spec `tests/unit/projects/ad-hoc-tasks.test.ts` (two cases with the real task service) | Red without the fix (`IMP-B3-01`). Green with it: the units' Tasks go, an outside run's stays, a failed cleanup is logged and the delete succeeds. The "Agent Org root" journey passes unchanged (`IMP-B3-02`) |
| B-4 (REQ-B4) | §5.3 drives its steps as before but compares nothing with `contract-states.json` (`runStory(…, { compareModel: false })`). Each O step asserts its result, refusal, receiver header and, for O5 and O8, the Task's delegating run, citing CM-2…CM-5. The S and U stories keep the model comparison | `collaboration-contract-stories.e2e.test.ts` | Passes (`IMP-B4-01`). A negative control proves the direct assertions run (`IMP-B4-02`). The map from each step to the CM-3 Org journey that covers it is in `IMP-B1-00` |
| B-2 (REQ-B2) | A new helper, `tests/helpers/live-claude-home.ts` (`startLiveClaudeHome`, `liveClaudeTestVault`): a throwaway HOME and `CLAUDE_CONFIG_DIR`, `CLAUDE_AGENT_SDK_AUTH_MODE=api-key` and `initializeLiveServerVault()`; it restores the variables and removes the folder. The three suites gate on `RUN_CLAUDE_E2E=1` plus a test vault. The SDK client's cancel-queued case uses api-key instead of `cli`, the CLI's own sign-in. The backend-factory builder gets what production supplies: `nativeCommandProcessScope` from `new NativeCommandShutdown().scope` (closed in teardown), plus the `createForExecution` dispositions of a host without a credential proxy, a node that is not relayed, and remote collaboration off (`integrationRunAccess: null`, `providerRelayAccess: null`, `OFF_DISCOVERY`). No production parameter was added | the three suites and the helper; `typecheck-baseline.json` (the factory suite's two fixed type errors: 971 → 969) | On the vault with haiku: the session manager passes 9/9, the SDK client 5/5 (both CLIs) and the backend factory 8/8 (`IMP-B2-01`). Without the gate, or with no vault, every live case skips (`IMP-B2-02`). `~/.claude` (names and modification times only): no new, removed or changed entry from the suites; only this agent's own session files changed (`IMP-B2-03`). No suite is retired: each covers a different layer |

## Checks Run

- Server typecheck: PASS (production 0; tests 969 = the new baseline).
- `pnpm -C autobyteus-server-ts test:unit`: 9381 passed. `tracked-imports` failed only while the new helper was untracked; it passes 2/2 staged.
- The five projects e2e files in full: 22 passed, 2 skipped.
- The three live Claude suites: 22/22 on the vault.

## Lessons for the project rule files (for the founder; nothing was changed)

- **TESTING.md § "Claude Code (`claude`)"** names only a built-server example. An in-process suite can now use `autobyteus-server-ts/tests/helpers/live-claude-home.ts`; the section could name it.
- **TESTING.md** could say a contract fixture generated from a ticket's executable model is frozen evidence. When the canonical model moves on (here CM-3), a story leaves the fixture and asserts the product directly, with a map to the journeys that cover it. It should not keep comparing against the frozen model.

# Round A (IR-A1)


## Upstream Artifact Package

Paths are relative to `<worktree>/tickets/in-progress/followups-685`.

- Upstream review applicability and handoff-rule result: Small / Low, direct implementation. Next: `/api_e2e_engineer`.
- Requirements doc: `requirements-doc.md` (SR-001 Round A: REQ-A1…A4, AC-A1…A5). SR-002 (Round B) is designed and starts after this handoff.
- Investigation notes: `investigation-notes.md`.
- Design spec: `design-spec.md` Round A (A-1…A-4), commit `32d1cfc3de`.
- Solution revision record: `solution-revision-record.md`.
- Design review report: N/A (direct route).

## Current Implementation Summary

- Implementation cycle: `Initial` (Round A).
- Implementation revision record: `implementation-revision-record.md`.
- Current implementation revision ID: `IR-A1`.
- Related solution revision IDs: SR-001.
- Commits on `codex/followups-685`: the Round A commit, which holds this handoff.

## Routing Classification

- Task size: `Small`. Architecture risk: `Low`. Classification confirmed: test code only (AC-A5: no product file in the diff).
- Selected route: `Direct` (API/E2E next).
- Lightweight self-review: `Yes` (below).
- New design impact or escalation trigger: `None`.
  - No case turned out to be a proven product defect.
  - Two product *candidates* are recorded as follow-ups: FU-A2 (Stop's process-table error) and FU-A4 (a peer request right after a peer restart).

## Implementation Trace

| Item | Change | File | Result |
| --- | --- | --- | --- |
| A-1 (REQ-A1) | The Monaco `beforeAll` gets its own hook timeout, `MONACO_COLD_IMPORT_TIMEOUT_MS = 120_000` (no shared constant exists; no global change) | `autobyteus-web/utils/highlighting/__tests__/languageDetector.spec.ts` | Red on base under load ("Hook timed out in 10000ms", load 274–322); green under the same load (38/38, the hook ~45 s) and without burners (38/38) |
| A-2 (REQ-A2) | RC-50: no 30 ms spacing, so ties are forced. The send-order check (`PAGE-55, 54, 53`) is replaced by the node's log sorted by the product's rule (`createdAt`, then message ID); the ties are recorded | `remote-delegation-two-server.e2e.test.ts` | Passes in all four load runs with 40 ties in the own log and 31–32 in the Team list |
| A-3 (REQ-A3) | RC-35 sets up its own remote run. RC-31 records its run as soon as it exists. RC-37 names its precondition. RC-12 wakes the studio coordinator, then asserts its premise (both members run when the busy task starts), and records diagnostics | same file | See `IMP-A3-00`. RC-12's cause was a dependence on earlier cases' timing (71.3 s > the 60 s grace in run 1), proven fixed with a forced idle (run 3) and a natural one (run 4). No wait was lengthened; the load-latency helper is unchanged (no wait proved to be load latency with a measured basis) |
| A-4 (REQ-A4) | PRS-01 waits (`until`, 30 s) for the `assistant` `CALLED:` trace before reading the records. PRS-02's reads after a `receives` (420→426, 436→446) assert the switch marker and segments, written when the switch starts; they are unchanged | `peer-runtime-switch-two-server.e2e.test.ts` | 677's 600 ms reproduction (extended to PRS-02's reply): base PRS-01 fails at line 359, PRS-02 passes; the change passes 2/2 with and without the delay |
| Isolation | Both two-server files' `NodeServer.start` refuse a root under `~/.autobyteus`. Their server environments were already explicit allowlists with their own data root, HOME and database, without inherited `DATABASE_URL`, `ENABLE_*` or keys | both e2e files | Every run under `env -i` |

## Self-Review

- **Product code:** no product file changed (`git diff --stat` lists only the three test files and the ticket).
- **Assertions:** no assertion was weakened.
  - RC-50 now asserts the full order against the node's own log, which is stronger than the first three rows.
  - RC-12 adds a premise assertion.
  - RC-37 adds a named precondition.
- **Wait windows:** no "does not happen" quiet window was touched.
- **Proof edits:** the uncommitted ones were reverted and compared:
  - the 90 s pause before RC-12 (`cmp` with the saved final file);
  - the CLI delay (`git status` clean under `tests/fixtures`).
- **Typecheck:** server PASS at baseline (production 0; tests 971 = baseline).

## Checks Run

| Check | Result | Evidence |
| --- | --- | --- |
| A-1 red, base under load | Hook timed out, 38 skipped | `IMP-A1-01-red-base-under-load.log` |
| A-1 green | 38/38 under load and without burners | `IMP-A1-02-green-load-and-quiet.log` |
| A-4 red, base with the 600 ms delay | PRS-01 fails at :359, PRS-02 passes | `IMP-A4-01-red-base-with-delay.log` |
| A-4 green | 2/2 with the delay, 2/2 without | `IMP-A4-02-green-with-and-without-delay.log` |
| The RC file under load, four runs | 60/62, 62/62, 62/62, 60/62, every failure classified | `IMP-A3-00-classification.md`, `IMP-A3-01` … `IMP-A3-05` |
| `pnpm -C autobyteus-server-ts typecheck` | PASS at baseline | |

## Known Risks

At extreme load (400+ on 10 cores), RC-33 and RC-60 failed once (run 4): FU-A3 and FU-A4. RC-57 failed once at load ~250–300 (run 1): FU-A1. Each has its cause recorded.

## Environment Notes

- **Prerequisites:**
  - `pnpm -C autobyteus-server-ts prepare:shared && pnpm -C autobyteus-server-ts build && pnpm -C autobyteus-server-ts test:integration:prepare`;
  - in the web package, `pnpm prepare:shared-types && npx nuxi prepare`.
- **Run gate:** `RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=<worktree>/autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs`.
- **Load:** induced with N × `yes > /dev/null` (a throwaway wrapper, not committed). The machine was shared and already at load 100–280.

## API / E2E Still Required

- **AC-A1 … AC-A5 validation.** The whole RC file takes about 20–23 min under load.
- **Optional:** RC-50 with a stalled CLI.
