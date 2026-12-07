# Requirements Document

## Document Status

- Status: `Approved` for **Round A**. The later rounds' requirements are refined and approved when each round is reached.
- Current solution revision ID: SR-001.
- Requested by: `/project_task_manager`, Task autobyteus-685 (the founder: "Dispatch 685"; one Task for the small follow-ups).
- Approved by: the Solution Designer, within the Task's direction. The Task names each item's outcome, and the user is informed through the PM. Items R, F and G are the founder's decision and are not started.

## Scope Guardrail

- **In scope:** the items listed in `investigation-notes.md`, by round.
- **Out of scope:**
  - R, F and G until the founder decides;
  - 654 FU-009 (watch only);
  - the Org view's live stream (autobyteus-684);
  - any release.
- **Preserved:**
  - product behavior in the test-only rounds;
  - TESTING.md's isolation: every server under `env -i` with an allowlist, never the founder's data, test-vault keys only.

## Requirements: Round A (test code only)

| ID | Requirement | Basis |
| --- | --- | --- |
| REQ-A1 | `languageDetector.spec.ts` passes regardless of machine load: its Monaco import is not bound by the default 10 s hook timeout | 654 FU-008 |
| REQ-A2 | `remote-delegation-two-server.e2e.test.ts` RC-50 asserts the order the product defines (`participantMessageOrder`: newest first by `createdAt`, then by message id) and not the send order. It passes whether or not messages land in the same millisecond | 677 FU-004 |
| REQ-A3 | RC-12, RC-31 and RC-37 do not fail under load where their wait is load latency. RC-35 does not depend on an earlier case's state, or its dependence is named and it fails with a clear message rather than an undefined id | 677 FU-004 |
| REQ-A4 | `peer-runtime-switch-two-server.e2e.test.ts` waits for the raw trace it asserts on wherever it reads `activeRecords` right after a `receives` (PRS-01 line 349; also 420→426 and 436→446) | 677 FU-005 |

## Acceptance Criteria: Round A

| AC | REQ | Expected | Verification |
| --- | --- | --- | --- |
| AC-A1 | A1 | The spec passes under induced load (load 80 or more) and quiet | A run log at the recorded load |
| AC-A2 | A2 | RC-50 passes when same-millisecond ties are forced (e.g. no spacing, or a stalled CLI), and its expectation is computed from the product's order rule | A run log; the case's code |
| AC-A3 | A3 | The whole `remote-delegation-two-server` file passes under induced load, or each remaining failure is classified by cause (TESTING.md) and recorded | Run logs with load |
| AC-A4 | A4 | PRS-01 and PRS-02 pass with 677's reproduction (the scripted CLI's answer delayed by 600 ms, an uncommitted fixture edit) and without it | Run logs |
| AC-A5 | all | No product code changes in Round A | Diff |

## Requirements: Round B (test code and test infrastructure; SR-002, approved within the direction)

| ID | Requirement | Basis |
| --- | --- | --- |
| REQ-B1 | The five Org-root journeys in `autobyteus-server-ts/tests/e2e/projects/` assert what the **current** Org model defines (the Collaboration Model, `autobyteus-server-ts/docs/design/collaboration_model.md`): `project-change-feed` "Org root", `owner-scoped-member-file-changes` "Org root", `collaboration-contract-stories` §5.3 O0…O9, `ad-hoc-task-delegation` "Agent Org root", and `task-existing-copy-assignment` EXC-E2E-003. The three causes that were not traced are traced first. An expectation changes **only** where the model says the product's answer is right. A product answer the model contradicts is a product defect: stop and report it | 677 FU-003 |
| REQ-B2 | The three gated live Claude suites (`claude-session-manager.integration.test.ts`, `claude-agent-run-backend-factory.integration.test.ts`, `claude-sdk-client.integration.test.ts`) run on the **test vault** the way TESTING.md prescribes: a throwaway `HOME` and `CLAUDE_CONFIG_DIR`, `CLAUDE_AGENT_SDK_AUTH_MODE=api-key`, and `initializeLiveServerVault()` (or the built-server form). The user's `~/.claude` is never read or written. The backend-factory suite's setup error (`autoByteus.nativeCommandProcessScope is required`) is fixed. A suite that duplicates another's coverage may be retired instead, with the reason recorded | 654 FU-006 |

| REQ-B3 | Deleting an Org run permanently also deletes the ad-hoc Tasks its **unit runs** delegated, as `docs/modules/projects.md` § Retention says for every permanently deleted run. Under CM-3 a unit run is the delegating run of its members' delegations. This is a product defect found by B-1, included here (SR-005) | 677 FU-003 trace; projects.md Retention; CM-3 |
| REQ-B4 | `collaboration-contract-stories` §5.3 (O0…O9) stops comparing against the 461 model's Org states. That model predates CM-3: one Org run with `members`, an Org-level log, member memory under the Org. Each O step's behavior is either already proven by a CM-3 Org journey (named) or gets a direct assertion in the suite. The 461 model and its fixture are not revised (SR-005) | 677 FU-003 trace |

## Acceptance Criteria: Round B

| AC | REQ | Expected | Verification |
| --- | --- | --- | --- |
| AC-B1 | B1 | The five journeys pass on the branch. Each changed expectation cites the Collaboration Model section that defines it. The causes of `collaboration-contract-stories` §5.3, `ad-hoc-task-delegation` (it timed out waiting for its own ad-hoc Tasks to be deleted) and EXC-E2E-003 are written down | Run logs; the ticket's trace notes |
| AC-B2 | B2 | With `AUTOBYTEUS_TEST_VAULT` and `RUN_CLAUDE_E2E=1`, the three suites run and pass (or are retired, with the reason). Nothing appears in or changes in the user's `~/.claude`: check its listing and modification times before and after. Without the gate they skip | Run logs; the `~/.claude` check |
| AC-B3 | B3 | `ad-hoc-task-delegation` "Agent Org root" passes unchanged. A unit spec of `AgentOrgRunService.deleteStoredRun` covers each unit run's ad-hoc Tasks deleted after the committed delete, and a failure that does not fail the delete | The journey; a spec |
| AC-B4 | B4 | A table in the trace notes maps each O0…O9 step to the journey or the new direct assertion that proves its behavior under CM-3. §5.3 passes or is removed with that table. The S and U parts of the suite still compare with the model | Trace notes; run log |
| AC-B5 | all | The only product code change in Round B is REQ-B3 | Diff |

## Requirements: Round C (web; SR-003, approved within the direction)

| ID | Requirement | Basis |
| --- | --- | --- |
| REQ-C1 | A tap on a member of a live Team opens that member even when another caller, such as the history sync that mounts every active Team, mounts the same Team before or while the tap's own open loads. It never fails silently and never needs a second tap | 654 FU-007 |
| REQ-C2 | The Nodes page's add-node form keeps usable inputs at every window size, Display size and language. Below a **card width** (not a window width) it wraps: the address and name inputs full width, the switch and the Add button on their own line | 654 FU-005 |
| REQ-C3 | A Refresh error on the Projects board stays until a read of the Task list **succeeds**, whether from "Try again" or from a background re-read. A read that only **starts** does not hide it, and a failing read keeps it (SR-008). It is never dismissed by time. The probe proves "no time-based dismissal" without a background read interfering | 654 FU-002 |

| REQ-C4 | The stop and send probes' frame capture (`autobyteus-web/tests/e2e/fixtures/stop-generation-wire.mjs:33`, `KEEP`) also records `ROOT_EXECUTION_EVENT` frames, by type and event kind only, so a stall's evidence shows whether live frames arrived (SR-006) | 684 FU-01 (PM comment, 2026-12-01) |

## Acceptance Criteria: Round C

| AC | REQ | Expected | Verification |
| --- | --- | --- | --- |
| AC-C1 | C1 | A spec where the history sync's mount commits during a member tap's load: the tap ends committed, with that member focused and selected, on desktop and in mobile selection mode. The same holds when the mount commits between the caller's "mounted?" check and `openTeamRun`'s own check. The phone probe MSP-105 passes under load (about 100) | Specs; the probe at load |
| AC-C2 | C2 | Rendered screenshots of the add-node form at the smallest window and the largest Display size, in en and zh-CN, before and after: the inputs are readable and full width, with no overflow. A wide window keeps the one-line layout | Probe screenshots |
| AC-C4 | C4 | A stop probe run's frame log lists the `ROOT_EXECUTION_EVENT` frames with their type and event kind, and no payload content. The cases that count Stops and messages count the same as before | A probe log |
| AC-C3 | C3 | PT-E2E-008 keeps its failing route through the 3.2 s persistence window, records the number of `projectTasks(` reads in the window, and passes quiet and under heavy load. Store specs: a background or "Try again" read that succeeds clears the error; one that fails keeps it; **while a read is in flight the error stays** (fails on the base at `projectTaskStore.ts:117`). The original under-load trigger is recorded as not reproduced (0 background reads in 34 runs at load 166–335) | Probe logs; specs |

### Evidence decisions: Round C

| ID | Criterion | Decision | Who decided | Status |
| --- | --- | --- | --- | --- |
| DEC-C2 | AC-C1's "MSP-105 passes under load (about 100)" and AC-C3's load clause | The PM's machine-load rule (2026-12-01) forbids running at or inducing a load of about 100.<br>- **AC-C1** is proven by the 9 deterministic C-1 specs, which force both race points (red on the base, green on the change), plus MSP-105 passing on the branch at load ≤ 40 (once or a few times). The load clause is **not run**: load only made the race likely, and the specs drive the same path directly. The remaining risk is stated as low.<br>- **AC-C3** accepts the implementer's recorded run at load 166–335 (IMP-C3-05, made before the rule), plus a quiet projects-probe run by API/E2E | Solution Designer (API/E2E's request, 2026-12-01) | Decided |

## Requirements: Round D1 (web and server projection; SR-004, approved within the direction)

| ID | Requirement | Basis |
| --- | --- | --- |
| REQ-D1 | On a long run's **earlier** trace pages (the event monitor's browse view), a platform notice shows as its own notice row, exactly as in the latest feed: the same component, the same sender label rule ("New task" for `system.task_delegation`, the background-task label, and so on), en and zh-CN. A delegated run whose first turn is on an earlier page shows its "New task" notice there | 677 FU-001 |

## Acceptance Criteria: Round D1

| AC | REQ | Expected | Verification |
| --- | --- | --- | --- |
| AC-D1 | D1 | A synthetic delegated run with more than 100 events: scrolling to its first page shows the "New task" notice row, not a "You" row and not nothing, on desktop and phone. A background-task notice on an earlier page shows too. Server projection specs and a web browse presentation spec cover it | Specs; a rendered probe with screenshots |

## Requirements: Round D2 (SR-010, approved within the direction; SR-009's version withdrawn)

| ID | Requirement | Basis |
| --- | --- | --- |
| REQ-D2 | Viewing a run that another node holds, a person message shows "You", with this node's person picture, **only** when this node's own owner posted it. That node's own owner's messages show "Owner of node <that node>" with the default icon, live and after a reload, desktop and phone. Only the delegating node can post into or read a peer run (`admitsOwner`), so a peer-owner-marked message is this node's owner's and an unmarked one is the run's node's owner's. A third node cannot post or read (ARCH-REV-001 AR-001), so no third-node case exists | 677 FU-002 |

## Acceptance Criteria: Round D2

| AC | REQ | Expected | Verification |
| --- | --- | --- | --- |
| AC-D2 | D2 | The web specs and the rendered two-node check of design-spec D2 "Tests". 677's label specs for this node's runs stay green. RC-35 (the refusal of a non-delegating node on every route) passes unchanged | Specs; rendered screenshots; RC-35 |

## Requirements: Round E (load-sensitive tests and two product candidates; SR-011, approved within the direction)

| ID | Requirement | Basis |
| --- | --- | --- |
| REQ-E1 | RC-57's oversize check proves that a piece over 8 MiB is refused, without racing its own write against the route's early refusal | FU-A1 |
| REQ-E2 | A failed AGY Stop whose cause is the process table names that cause in its message: `ps` timed out, exited with a code, or could not start. Today the Stop says only "AGY exact background ownership discovery remains unconfirmed." The 2 s `ps` limit stays unless the named cause shows it is too short | FU-A2 (product) |
| REQ-E3 | RC-33 does not depend on how long an idle-stopped Team takes to restore under load: it wakes the Team first, as RC-12 now does, or proves the restore's duration and uses a named limit | FU-A3 |
| REQ-E4 | The first peer request after a peer restarts on the same address is not refused because of a stale connection, **if** that is the cause (traced first). If a retry is the fix, it never delivers a delegation or message twice | FU-A4 (product candidate) |
| REQ-E5 | The live Claude suites skip, with the reason "missing capability `<secret id>` (test vault `<dir>`)", when the vault lacks the Anthropic key, as TESTING.md § Test vault says; they no longer fail | FU-B1 |
| REQ-E6 | The stop probe's SGD-06 (b) observes the Stop button from the click on, and asserts the sequence the product defines rather than one sample at 300 ms | FU-C1 |

| REQ-E4 (SR-014 outcome) | API/E2E reproduced FU-A4 (3 of 18 blocked-loop trials, `fetch failed [ECONNRESET]` on the first request after a same-port restart): Node's pooled `fetch` socket goes stale when its event loop is busy across the restart. Direct peer requests therefore use **no keep-alive** (a fresh connection each), so no peer request can meet a stale socket. No retry | API-F03 |
| REQ-E7 | A rare stall of the process-table read (over 2 s) does not fail a user's Stop of an AGY run on the first try: the read is retried once, with the same limit, before the Stop reports the named cause (SR-012) | E-2's named cause, seen live (IMP-E6-02) |
| REQ-E8 | The two-server file's capturing proxy forwards without a pooled keep-alive agent, so no case after a peer restart meets a stale socket on the proxy's hop (SR-012) | E-4 trace (IMP-E4-trace) |

## Acceptance Criteria: Round E

| AC | REQ | Expected | Verification |
| --- | --- | --- | --- |
| AC-E1 | E1 | RC-57 passes, and the refusal of more than 8 MiB is still asserted (status and code) | Run log |
| AC-E2 | E2 | A spec where `readProcessTable` times out, exits non-zero or fails to spawn: the Stop's error names each cause | Specs |
| AC-E3 | E3 | RC-33 passes, and its precondition is asserted | Run log |
| AC-E4 | E4 | The trace is written down: a reproduction (a peer restarted on the same port, then an immediate request) shows whether a pooled socket is reused. If yes, a fix with a spec, and a proof that a retried request is delivered once (the receiver's dedupe). If no, the cause found, or "not reproduced" with the evidence | Trace notes; specs; run log |
| AC-E5 | E5 | With a vault without the Anthropic key, the three suites report skips with the reason; with the key, they run; without the gate, they skip | Run logs |
| AC-E6 | E6 | SGD-06 passes repeatedly at load ≤ 40, and its new check fails when the button's sequence is wrong (a mutated fixture) | Run logs |
| AC-E10 | E4 (SR-014) | With the connector's direct dispatcher, the trace script's blocked variants (kill and graceful) pass every trial (at least 18). The global-dispatcher client still fails in the same script, which shows the trace can reproduce the problem. A spec: a direct target's `fetch` options carry the no-keep-alive dispatcher; a relayed target is unchanged. The whole RC file passes, peer WebSockets (`/ws/peer-run`, the observation) included | Trace run; spec; RC run |
| AC-E8 | E7 | A spec where the first `ps` read times out and the second answers: the Stop succeeds. Where both time out: the Stop fails with the named cause | Specs |
| AC-E9 | E8 | The RC file passes, and the proxy's forwarding uses no keep-alive agent | Run log; code |
| AC-E7 | all | All runs follow the machine-load rule. No induced load: the load-sensitive cases are fixed by removing the race, not by proving behavior under load | Logs with `vm.loadavg` |

## Requirements: Round E2 (tests and one docs item from autobyteus-661; SR-013, approved within the direction)

| ID | Requirement | Basis |
| --- | --- | --- |
| REQ-E2-1 | `tests/unit/sandboxes/sandbox-manager.test.ts` "removes a sandbox at its expiry …" waits for the removal itself (the manager's removal promise or the record's final state), not a fixed 200 `setImmediate` ticks | 661 FU-04 |
| REQ-E2-2 | The two-server file's liveness check (`processLive` / `liveAgyCwds`, `pgrep` + `lsof`) does not read "no process" when `lsof` cannot run: it uses the tool's absolute path, or fails with a message naming the missing tool. A missing tool is never a silent "not live" | 661 FU-11 |
| REQ-E2-3 | Each `mobile-shell-probe.mjs` case starts from a known page state (the run list, or a reload), so a case passes in any selection and order. MSP-688-1 followed by MSP-124, MSP-685-2 and MSP-685-3 passes | 661 FU-15 |
| REQ-E2-4 | `autobyteus-server-ts/docs/modules/private_network.md` says, in one paragraph, what the Private Network program opens, and why that meets "nothing exposed to the public internet". The facts are those of the Task comment (2026-12-02), checked against the program's code:<br>(a) one TCP listener, on 127.0.0.1 only;<br>(b) two UDP sockets on all interfaces (magicsock, WireGuard's transport), accepting only authenticated peer packets, sealed disco messages and replies to its own STUN requests;<br>(c) outbound HTTPS to Tailscale's control plane and DERP, with no listener; the node's API reachable only through the authenticated tunnel.<br>autobyteus-661's archived REQ-014 gains a dated clarification (not a silent edit): the rule applies to listening services, and WireGuard's UDP transport is inherent | 661 / 692 docs item |

| REQ-E2-5 | `app-data-migration-registry-order.test.ts`'s rule cases ("AC-009 …") test the order rule on a **synthetic released list** that the test defines, not on the real `released-migration-order.json`, so no future sealed migration can turn them red. The cases that check the real registry against the real released order (if any) keep reading the real file. Today the AC-009 case fails on `origin/personal` since v1.5.15-beta.7 (SR-015, refined SR-017 at the PM's request) | API/E2E; the PM |

| REQ-E2-6 | `AUTOBYTEUS_LIVE_STRICT=1` takes effect in the server's live suites: the test setup's allowlist (`tests/setup/test-environment-isolation.ts`) lets it through, so a missing capability fails instead of skipping, as TESTING.md § Test vault already says. The comment on `requireLiveClaudeKey` (`tests/helpers/live-claude-home.ts`) states the real behavior (SR-016) | FU-E1 (Round E delivery) |

## Acceptance Criteria: Round E2

| AC | REQ | Expected | Verification |
| --- | --- | --- | --- |
| AC-E2-1 | E2-1 | The test passes repeatedly, with no fixed tick count | Run log; code |
| AC-E2-2 | E2-2 | The file passes under `env -i` with a minimal PATH. With `lsof` unavailable, the check fails with the tool named | Run logs |
| AC-E2-3 | E2-3 | The probe passes with the order-dependent selection that failed (`m4-05-phone.log`'s set) and with each case alone | Probe logs |
| AC-E2-4 | E2-4 | The paragraph and the clarification are present; each fact cites its code or source | Diff; citations |
| AC-E2-6 | E2-5 | The rule cases pass on the merged branch and use no real migration name or date; the real-registry cases are unchanged; the rule's assertions are unchanged | Run log; code |
| AC-E2-7 | E2-6 | With `AUTOBYTEUS_LIVE_STRICT=1` and a vault without the key, a live Claude suite fails, naming the capability; without the variable it skips; a spec of the allowlist entry | Run logs; spec |
| AC-E2-5 | all | No product code. No project rule file. Runs follow the current load rule (no wait loops) | Diff; logs |

## Requirements: Round E3 (product, the last build round; SR-018, approved within the direction)

| ID | Requirement | Basis |
| --- | --- | --- |
| REQ-E3-1 | Removing (or disconnecting) a paired, reachable node reports every step **Done** and leaves no record on either side. A removal step whose goal is already met ("not registered there", "not registered here") is Done, not failed. When a step really fails, the dialog says what happened: **"refused: <reason>"** when the node answered, **"could not be reached"** only when it did not. The revocation of this app's owner credential on that node is shown as a step with its real outcome; it is no longer fired and forgotten | Task comment 2026-12-02 08:55 (autobyteus-694 discovery test) |
| REQ-E3-2 | The Nodes page shows the server version of a node run by the desktop app (its embedded server), as it does for a Docker node, instead of "Server version unknown". A node that truly reports no version keeps an honest text | Task comment 2026-12-02 06:55 |

## Acceptance Criteria: Round E3

| AC | REQ | Expected | Verification |
| --- | --- | --- | --- |
| AC-E3-1 | E3-1 | Two isolated nodes, paired: Remove from one shows every step Done (including the credential revocation), and neither node holds a record of the other afterwards. Specs: `PEER_NOT_FOUND` on a removal step is Done; a refused step shows "refused: <reason>"; an unreachable one shows "could not be reached"; a failed revocation shows as a failed step with its reason. en and zh-CN texts | Two-node probe or E2E; specs; a rendered dialog screenshot |
| AC-E3-2 | E3-2 | A desktop-app node seen from another node's Nodes page shows "Server <version>". The node-update route of an embedded server answers its version, with `inPlaceUpdate: "unavailable"`, so no update button appears. Docker nodes are unchanged. The C1 contract only fills an existing field | Specs; a rendered row; the C1 check |
| AC-E3-3 | all | No stored-data change and no project rule file. C1 (frozen) grows only as its rule allows | Diff |

## Requirements: Round H (two small items; SR-019, approved within the direction)

Source: the Task's comments of 2026-12-07 (the PM). Normal route, no release.

| ID | Requirement | Source |
| --- | --- | --- |
| REQ-H1 | **(SR-020 wording; it replaces the text after this cell's first sentence for the rule.)** A tab the user picks **while no run is shown yet** (the scope key is null: an open has started and its target has not arrived, as in B-008, or nothing is open) stays when the next scope arrives; that scope's contextual default does not apply. A tab picked while a run is shown is an ordinary pick: the next different scope gets its default (D-17), as on the base. No selection token, timer or open tracking decides it. **Accepted residual:** a pick made while Org A is still shown, during an open of Org B whose key never passes through null, gives way to B's default, as on the base. Original text: On the desktop, opening an Org at one of its members (Workspaces view: the Org unfolded but not open, a member clicked) keeps a right-panel tab the user picks once that open has started. The contextual default (the Org's Messages tab, D-17) applies only when the user has not picked a tab for this open. Unchanged: the default still applies when the user picks nothing; reopening the same run keeps its tab; Projects is kept (REQ-009); a pick made while no tab host is mounted wins at the next mount | FU-751-04 (autobyteus-751 API-09 B-003) |
| REQ-H2 | `autobyteus-web/docs/agent_execution_architecture.md`, "Live Run Stream Reconnection": the last bullet ("Catching up the agent run before opening its socket narrows a window…") is removed or rewritten to match the code and the section's table (the attempt opens the socket, and its snapshot is the catch-up) | FU-738-005 (autobyteus-738 docs sync) |

## Acceptance Criteria: Round H

| AC | REQ | Expected | Verification |
| --- | --- | --- | --- |
| AC-H1 | H1 | **(SR-020)** Specs, by behavior: the B-008 order (an open, a pick with a null key, then the Org's scope) keeps the pick, and fails on the base. H-17's no-change open (a click on the Team already selected, then a pick, then Back to a chat) shows Activity, as on the base. A pick with a scope shown, then another scope: the default. Nothing open, a pick, then a run opened: the pick stays. The D-17 specs stay green. Real stack: B-008 at 0.3, 3 and 15 s, and B-009 and B-010 as the reviewer's plan lists. Original text: **Red first:** a spec of `useRightSideTabs` (or the component that opens the Org) that reproduces B-003's order: the open starts, the user picks Artifacts, then the Org's scope arrives. It fails on the base (Messages wins) and passes after (Artifacts stays). The existing D-17 specs (`RightSideTabs.spec.ts`) stay green. A rendered check of B-003's case on the desktop real stack (a member click, then Artifacts at once): the panel stays on Artifacts at 0.3 s, 3 s and 15 s | Spec logs (base red); one rendered probe, synthetic data |
| AC-H2 | H2 | The bullet matches `services/agentStreaming/agentRunStreamReconnection.ts` (header comment, `attempt()`) and the section's table | Diff |
| AC-H3 | all | No stored-data change, no server change, no project rule file | Diff |
