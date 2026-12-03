# autobyteus-688 Part B — delivery's fourth base refresh: 3 conflicts, one in production code (Local Fix to implementation)

Delivery, 2026-12-04 (the hold is lifted: DEC-022, the founder). Nothing is merged or pushed. My trial merge ran in my own worktree
(`/Users/normy/autobyteus_org/autobyteus-worktrees/conversation-order-688-delivery`) and was aborted: no merge state is left anywhere.

## State

- Ticket branch `codex/conversation-order-688` = `7348dc081d` (DEC-022; reviewed code through `e8e815dce2`/CRR-019; DEC-021 at `a99c95bdff`).
  Your worktree is untouched by me.
- Base `origin/personal` = `c91d5ce471` when I looked (the PM named `534e234b95`; it keeps moving, merge the head you see and record its hash).
  Merge base with your branch: `f50a80e57e` (your IR-013 merge). `8b912c1ee4` (autobyteus-705/707) is also new for the ticket branch; I validated it in my own
  tree, but your branch does not have it.
- Reproduce: `git fetch` and `git merge origin/personal` on `7348dc081d`. 1,181 files changed by the base, 860 by the ticket; 29 non-ticket-folder files changed on both sides,
  3 of them conflict. New on the base: 695, 718, 706, 696, 704, 705, 703, 721 round 1, 707, 702, and the Linux node's autobyteus-19.
- My own commits are only documents (the delivery reports, the docs sync) and cherry-picks of API/E2E's reports; I rebuild my branch on your new tip afterwards.
  **You do not need to take any of them.**

## The three conflicts

### 1. `autobyteus-server-ts/src/agent-execution/input/agent-run-input-admission-state.ts` (production code; reviewed)

- Ticket: `f35b649a9a` (Part B step 1, C-3) added `inputStartingTurn(turnId)` right before `observeTurnStarted`.
- Base: autobyteus-695 (`4ee91427f6`, `1c5bb8da07`): `observeTurnStarted(turnId, origin: AgentRunTurnStartOrigin)` returns at once for `origin === "provider"`
  ("a turn the runtime started on its own is no message's turn").
- Textual resolution: keep both (the new method, then 695's signature and its guard).
- **The product behavior the resolution decides — please settle it, it is not only text.** Part B's input-row step
  (`events/processors/input-rows/agent-run-input-row-event-transformer.ts:18-20`) asks `inputRows.inputStartingTurn(turnId)` on **every** `TURN_STARTED`,
  and `inputStartingTurn` takes the active `start_turn` claim when `claim.observedTurnId === null`. Under 695 a provider-origin start is never observed by the
  claim, so `observedTurnId` stays null and `inputStartingTurn` would hand the pending input's row to the provider's own turn: the 695 bug (the message's row
  placed in a turn the runtime started itself), reborn in Part B's new place. Proposed: the row step reads the event's origin
  (`resolveAgentRunTurnStartOrigin`, which throws on a missing origin) and asks `inputStartingTurn` only for an `"input"` start; add the case
  (a provider turn during a `start_turn` claim gets no input row; the message's own turn then does) next to 695's own cases. If carrying 695's rule needs a change to the
  design (C-3), that is a **Design Impact** for the Solution Designer: send it there, do not decide it quietly.
- Also check: `history-run-events.ts` builds `TURN_STARTED` without `origin`. History events go through `historyFrames` to the mapper only (I read the callers:
  `agent-run-history-page.ts`, `agent-stream-snapshot.ts`), not through `agent-run-input-lifecycle.ts`, the one place that now throws on a missing origin. Confirm,
  and that no Part B test or fixture feeds a `TURN_STARTED` without `origin` through the run's lifecycle (695 had to add `origin: "input"` to the hand-built ones in
  its tests; 225 lines in the ticket's tests and test-support mention `TURN_STARTED` without the word `origin`; I did not read them, some are frames and some may be run events).

### 2. `autobyteus-server-ts/tests/e2e/runtime/agy-background-task-live.e2e.test.ts` (live suite; reviewed test)

- Base: autobyteus-706 (`8323e56037`): one shared live AGY model (`../helpers/agy-live-model.ts`, `AGY_E2E_MODEL`, default `gemini-4-hydrogen-medium`) with an
  offered-model preflight and a launch check; the file's own `MODEL` constant is gone.
- Ticket: my API/E2E's `a935932b73`/`e68aae8e43` (current model constant; each run's stored runtime and model asserted from its own record; content batches unpacked).
- Proposed: take 706's model source and header (the helper replaces the constant); keep the ticket's record assertions but compare against the helper's model; the
  content-batch unpacking is the same in both (take 706's form, which also carries the 706 FU-004 comment).

### 3. `autobyteus-server-ts/tests/e2e/runtime/agy-native-image-app-chat.e2e.test.ts` (live suite; reviewed test)

- Base: 706 (`8323e56037`): the same model helper, header lines. Ticket: `c335d858bb` (DEC-014): `historyViewOfFrames` import.
- Proposed: keep both import blocks and both header changes (they do not overlap in meaning); check the file uses the helper where 706 says every live AGY path does.

## Collisions that merge without a conflict and need a check

- **The turn-start `origin` reaches every converter.** 695 made `TURN_STARTED.origin` required; changed converters on the base: `agy-stream-event-converter.ts`,
  `claude-session-event-converter.ts`, `codex-turn-event-converter.ts`, `acp-session-update-converter.ts`, `autobyteus-stream-event-converter.ts` (the last also changed by
  the ticket). The ticket's **writer gate** (`test-support/conversation-order/history-frames-writers.integration.test.ts`, each runtime's real converter through the
  default pipeline into its writer) and the input-row order unit tests (`agent-run-input-row-order*.test.ts`, `agent-run-input-preface.test.ts`) run these paths.
- **`agent-run-input-contract.ts`** (base) is imported by about 15 of the ticket's own tests (list below).
- **autobyteus-704** (web): `AgentOrgRunMemberTree.vue` and the probe case file `stopped-delegator-org-lookups-cases.mjs` (an Org's delegated workers show their Task
  and locate it in Projects), next to the stopped-delegator surfaces the ticket rewrote. 
- **Four probe files both sides changed**: `delegated-launch-defaults-probe.mjs`, `mobile-shell-probe.mjs`, `mobile-stopped-delegator-cases.mjs`,
  `stopped-delegator-views-probe.mjs` (the header and the hook list of `mobile-shell-probe.mjs` are the known hot spot; the case-ID spec guards duplicates).
- **The base's merged TESTING.md ("Rerun by impact")** changed how a merge is planned (own, incoming and both sets; step 5 for a changed layer foundation;
  step 6 for the lists both sides add to). The incoming set includes `tests/setup/prisma-test-config.ts` (707) and `tests/e2e/helpers/`: `agy-live-model.ts`,
  `delegated-copy-live-gate.ts`, `mixed-delegation-live.ts`, `context-file-process-fixture.ts`. My reading, for you to confirm or correct: none changes how the
  *scripted* server layers run (the 707 setup change returns the same `db/<APP_ENV>.db` path through `serverDatabasePath`; the helpers serve gated live suites), so
  step 5 does not make the ticket's whole server E2E layer rerun; it does reach the gated ones that import them (below).
- **Build inputs**: the base moved `autobyteus-web/package.json` (version `1.5.15-beta.8`), the SDK `package.json` files, `typecheck-baseline.json` (server), workflows and
  `scripts/desktop-package/*`; **no `pnpm-lock.yaml` change**. TESTING.md's fresh-start build is therefore not triggered by a lockfile; judge it by its list.
- **Rule files on the base side**: `TESTING.md` and `RELEASE.md` (not by the ticket). The ticket changes none of `DESIGN.md`, `TESTING.md`, `RELEASE.md`, `AGENTS.md`
  (I checked: the ticket's diff from the merge base touches none of them; after your merge `git diff origin/personal <merge> -- DESIGN.md TESTING.md RELEASE.md AGENTS.md` must be empty).

## The rerun plan (the merged TESTING.md): run it once, record it

Sets: own = `git diff --name-only f50a80e57e 7348dc081d`; incoming = `git diff --name-only 7348dc081d <merge commit>`; both = the files in both, and every file
you resolve by hand (the three above).

1. **Cheap gates:** `pnpm install --frozen-lockfile`; both typechecks against their baselines (the server baseline changed on both sides: it must equal the count, a lower
   count is shrunk by the script, a higher one is a finding); `codegen:check` (GraphQL changed on the ticket side; the base did not touch `autobyteus-web/generated/`);
   `pnpm check:contract-dist` (the base changed the contract packages' `package.json` only, no `src` or `dist`: cheap, run it); server build and `build:mobile-web`; the phone probe's case-ID spec
   (`tests/e2e/__tests__/mobile-shell-case-ids.spec.ts`, both sides added cases); `pnpm test:conversation-order`.
2. **The tests of both:** the three resolved files (typecheck for the live suites; their live run is API/E2E's, with the host `agy` login: the two live AGY files are
   in step 2 because they are resolved by hand); and the probe cases in the four probe files both sides changed: `delegated-launch-defaults-probe` (all),
   `stopped-delegator-views-probe` (SDV-01…07), the phone cases in `mobile-stopped-delegator-cases.mjs`, and the phone probe's own cases of the ticket
   (MSP-688-1/2, MSP-21…23, MSP-32, MSP-85…88, MSP-124, MSP-684-1, MSP-685-1/2/3).
3. **Own tests that exercise an incoming file:** 41 of the ticket's 364 changed tests import a file only the base changed
   (`/tmp/del688b/group3e-output.txt`). The families: those that import `agent-run-input-contract` (about 15 server unit, integration and e2e tests, among them
   `agent-run-input-row-order*.test.ts`, `agent-run-input-preface.test.ts`, `agent-run.test.ts`, `agent-status-websocket.integration.test.ts`); those that import a
   changed converter (`history-frames-writers.integration.test.ts`, `agy-native-argument-persistence.test.ts`, `team-agent-segment-admission.integration.test.ts`,
   `agent-run-input-row-order-runtimes.test.ts`); and the scripted-AGY e2e and probes that import `agy-failure-cli` (the base changed the CLI: `message-sender-built-server`,
   `append-only-message-logs-startup`, `task-agent-own-run-startup`, `peer-background-task-status`, `peer-runtime-switch-two-server`, `remote-delegation-two-server`,
   `restart-reminder-built-server`, `usage-limit-switch-peer-run`, `agy-native-tool-arguments-transport`, and the web probes `delegated-copies-large-hub`,
   `delegated-launch-defaults`, `delegated-team-default-collapse`, `internal-agents`, `model-routing-decisions`, `projects-left-navigation`, `run-history-read-budget`,
   `runtime-switch-members`, `send-delivery`, `stopped-delegator-views`, `task-closure-tree`). **The ticket's own server unit and web spec files: run them all** (the rule says
   they are cheap). The base's change to `agy-failure-cli.mjs` is autobyteus-718 (`849850edb1`, 12 added lines: agy 1.5.22's pre-init refusal of a lost conversation); read it before deciding which of the e2e and probes it reaches.
4. **Incoming tests that exercise a ticket file:** 25 of the base's incoming tests import a source file the ticket changed
   (`/tmp/del688b/group4e-output.txt`): the 695 tests (`agent-run-input-admission-state.test.ts`, `claude-self-started-turn-input.test.ts`, the ACP and Claude converter
   tests, `claude-self-turn-input.e2e`, `acp-self-started-turn-input.test.ts`, `acp-provider-started-turns.test.ts`), `project-mutation-node-locality`,
   `single-run-unsent-input-failure.integration`, `team-member-reopen-failure.integration`, `session-renewal-wiring` (helper). Add the base-only browser probe
   `stopped-delegator-org-lookups-cases.mjs` (704: not on any import list; a probe imports no source) and `stopped-delegator-views-probe` with it.
5. **Step 5:** only if you judge, after reading, that the incoming `tests/setup` or `tests/e2e/helpers` change alters how the scripted layer runs; say why not otherwise.
6. **Lists both sides add to:** the phone probe's case IDs (the spec in 1), `released-migration-order.json` and the migration registry order tests (check the file is
   unchanged on the base side; I see none), and tests asserting a list the base extends.

Everything else stands with the commit it passed on, whole-suite results included. Rebuild only the built outputs the planned cases use.

## Please include in your handoff

The plan you ran with its results (the merge commit, the commit validated before it, the three sets, what each step reran, what stands), **the product behavior your
resolution of conflict 1 decided**, and the suites and probes your resolutions touched, so code review (the three hunks and the row step) and API/E2E (the live AGY runs
of the two resolved live suites, and whatever else the merge reached) can plan from it. A failure the change did not cause: run it on the base, and if it fails there
too, it is an urgent follow-up (the Solution Designer sends it).

## Not asked

No push to `origin/personal`, no release. After your merge, review and API/E2E, I rebuild my delivery branch on your tip, take the base once more if it moved,
move the ticket folder to `tickets/done/`, finalize, and clean up. **The ticket is last: after this round nothing else of 688 is planned.**
