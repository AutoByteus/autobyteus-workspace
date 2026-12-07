# API/E2E Coverage Investigation — Round A

Ticket autobyteus-685, Round A (test code only), head `5b0a723b0d`, base `b835c56f5c`. Small / Low, direct route.

## What Round A changes

| Item | Requirement | File | Change |
| --- | --- | --- | --- |
| A-1 | REQ-A1 | `autobyteus-web/utils/highlighting/__tests__/languageDetector.spec.ts` | the cold Monaco import's `beforeAll` gets its own 120 s timeout |
| A-2 | REQ-A2 | `autobyteus-server-ts/tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts` (RC-50) | no 30 ms spacing, so `createdAt` ties happen; the expected order is the product's rule written in the test (`createdAt` descending, then message ID ascending) |
| A-3 | REQ-A3 | the same file | RC-31 records its run early; RC-35 creates its own run; RC-12 wakes the coordinator and asserts its premise; RC-37 names its precondition; a guard refuses a root under `~/.autobyteus` |
| A-4 | REQ-A4 | `peer-runtime-switch-two-server.e2e.test.ts` | PRS-01 waits up to 30 s for the `assistant` `CALLED:` trace; the same guard |
| — | AC-A5 | — | no product code |

## Existing coverage and gaps

- The durable tests are the changed files themselves; no other suite covers their timing.
- The implementation showed each base failure under load (IMP-A1-01, the RC runs at load 165–485, 677's delayed CLI).
- The gap I close: an independent re-run of each, plus 677's delay reproduced by me on the base and on the branch.

## Plan

| Case | Proves | How |
| --- | --- | --- |
| API-001 | AC-A1 | the spec under the machine's load and at a lower load |
| API-002 | AC-A4 | PRS without and with a 600 ms delayed CLI copy beside the fixture; the base's test file with the same delay must fail |
| API-003 | AC-A2, AC-A3 | the whole RC file with its receipt (`REMOTE_E2E_EVIDENCE_DIR`), the load sampled |
| API-004 | AC-A5 | `git diff --stat` from the base, excluding `tickets/` |

No durable test changes are needed from me: the round's change is the tests. All server runs under `env -i` with an
allowlist and a fresh HOME.

# API/E2E Coverage Investigation — Round B

Round B head `5ea653f641` (code `e470f42603`), Medium / Low, direct route. Requirements REQ-B1…B4, AC-B1…B5; design
SR-002 and SR-005; the implementer's trace notes `evidence/implementation/IMP-B1-00-trace-notes.md`.

## What Round B changes

| Item | Requirement | Where | Change |
| --- | --- | --- | --- |
| B-1 | REQ-B1 | the five Org-root journeys in `autobyteus-server-ts/tests/e2e/projects/` | expectations follow CM-3 (the delegating run is the unit run; direct agents are runs of their own; `/helper` is another unit run) |
| B-3 | REQ-B3 | `src/agent-org-execution/services/agent-org-run-service.ts` (the one product change) | deleting an Org also calls `deleteAdHocTasksDelegatedFrom` for each unit run, best effort |
| B-4 | REQ-B4 | `collaboration-contract-stories` §5.3 | `compareModel: false`; each O step asserts its result, refusal, receiver header and (O5, O8) the Task's delegating run |
| B-2 | REQ-B2 | the three live Claude suites, `tests/helpers/live-claude-home.ts` | throwaway HOME and `CLAUDE_CONFIG_DIR`, `api-key` mode, the vault; gate = `RUN_CLAUDE_E2E=1` plus a vault; the factory gets `nativeCommandProcessScope` and the dispositions |

## Existing coverage and gaps

- The Org journeys and §5.3 are themselves the durable coverage. The B-3 unit spec uses the real task service.
- Gap found by reading §5.3: the receiver-header check (`sees`) searched **every** agent's conversation. O1 and O2 send the
  same header ("from `/ceo_agent`, run id CEO") to different receivers, and so do O6 and O7 (from the copy's lead's run
  id). So O2's and O7's header checks passed on the earlier step's message, and the trace notes' claim "O2: the receiver
  header" was not proven. **My durable change:** `sees(ctx, receiver, header)` reads the named receiver's own conversation.
- Gap in the live-suite proof: "the user's `~/.claude` is never read" is not shown by names and mtimes alone (reads change
  neither, and the team's own Claude agents change `~/.claude` all the time). I add: where the suites' CLIs wrote
  (their throwaway config, sampled during the run), and controls that change only the vault (fake key, no Anthropic key).

## Plan

| Case | Proves | How |
| --- | --- | --- |
| API-B01 | AC-B1, AC-B3 (journey), AC-B4 (passes) | the five files in my own clone of `5ea653f641`, `env -i` |
| API-B02 | AC-B4 | §5.3 with my receiver-specific check; controls: wrong receiver, O2 sending nothing (old check and new check), O5 expecting the Org as delegating run |
| API-B03 | AC-B3 | the fix reverted in my clone: the "Agent Org root" journey and the unit spec red; restored: green |
| API-B04 | AC-B2 | the three live suites with the vault; no vault; no gate; a fake-key vault; a vault without the Anthropic key; `~/.claude/projects` and the throwaway config listing |
| API-B05 | regression | the whole server unit suite and the typecheck |
| API-B06 | AC-B5 | the diff from the base |

# API/E2E Coverage Investigation — Round C

Round C head `700ed967d8` (code `1e65bd1989`; `origin/personal` `373d9e42cd` merged in), Small–Medium / Low, direct, web
only. REQ-C1…C4, AC-C1…C4; design SR-003, SR-006, SR-008; evidence decision DEC-C2 (`dcc2d33854`). The PM's machine-load
rule applies: one heavy run at a time, `--maxWorkers=2`, start only at 1-minute load ≤ 40, no induced load.

| Item | Change | Existing coverage | My plan |
| --- | --- | --- | --- |
| C-1 (AC-C1) | `TeamMountedElsewhereError` at both race points; the callers continue on the mounted Team | 9 new spec cases | red/green of the 7 spec files with the product undone; MSP-105 on the phone at load ≤ 40 (DEC-C2); the "about 100" clause not run (DEC-C2) |
| C-2 (AC-C2) | `AddNodePanel.vue` container layout | NP-C2 in the nodes probe, with before pictures (IMP-C2-01) | the whole nodes probe; I look at the after pictures (smallest and Extra Large, en and zh-CN, very wide) against the before ones |
| C-3 (AC-C3) | `projectTaskStore` keeps the error while a read is in flight; PT-E2E-008 counts background reads | 3 spec cases; IMP-C3-05 under load (accepted by DEC-C2) | red/green; the projects probe quiet |
| C-4 (AC-C4) | the wire log keeps `ROOT_EXECUTION_EVENT` by type and event kind | 1 spec | a stop probe run whose log has root events: the desktop stop probe has none (agent and Team sockets), so the phone's Org stop case MSP-82, with a temporary dump of the phone wire's log (not committed); the whole desktop stop probe for unchanged counts |
| regression | — | — | web `test:nuxt --maxWorkers=2`, typecheck, guards |

The phone shell at 390×844 is covered by MSP-105/MSP-82. The add-node form is on the desktop Nodes page, measured by
NP-C2 from an 800 px window to 2560 px.

# API/E2E Coverage Investigation — Round D1

Round D1 head `3fabaf9827` (code `da270178b0`), Small–Medium / Low, direct. REQ-D1, AC-D1; design SR-004.

| Item | Change | Existing coverage | My plan |
| --- | --- | --- | --- |
| Server | the active-trace page turns a stored notice into a `notice` visual; `EventMonitorNoticeVisual` joins the union | unit spec (delegation, background-task, older notice); GraphQL e2e | red/green |
| Web | the fragment and codegen; the browse presentation makes a notice its own row; the feed renders it with `SystemTaskNotificationSegment` | presentation spec; feed spec (component **stubbed**) | red/green; the rendered probe MSP-685-1 desktop en, zh-CN and phone, green, then red with only the web change undone (so the screen checks, not the API check, must catch it) |
| AC-D1 "a background-task notice on an earlier page shows too" | — | only at projection and presentation level; no spec renders its label on a browse page | **my durable case**: the feed with a browse page's background-task and "New task" notices through the real component, labels checked; red/green |
| Build | `autobyteus-web/generated/graphql.ts` is a fresh-start build input (TESTING.md § Fresh-start build) | — | the fresh-start build of `3fabaf9827` and the job's verify steps. Round B's `typecheck-baseline.json` is a build input too, which my Round B check missed; this build includes it |
| Regression | both packages | — | the whole server unit suite and web `test:nuxt`, both typechecks, `codegen:check`, guards |

A real background-task notice needs a live Claude background task. The rendered proof is the component-level case above,
plus the server projection spec.

# API/E2E Coverage Investigation — Round D2

Round D2 head `863bc94abd`, Small / Low, direct, web only. REQ-D2, AC-D2; design SR-010 (D2-1…D2-3, "Tests"). No build
input changed.

| Item | Existing coverage | Gap | My plan |
| --- | --- | --- | --- |
| D2-1 the label rule | `UserMessage.spec` (five cases), `AgentEventMonitor.messageSender.spec` (marked, unmarked, pending entries, zh-CN) | — | red/green with the four Vue files at `9703e726de` |
| D2-2 rendered | MSP-124, MSP-685-2: the standalone peer run (phone and desktop, live and reload) | the handoff's "Still Required": a **peer Team member** run; the **queued or held** step (D2-2 step 1) | **my durable case MSP-685-3** in `mobile-person-avatar-cases.mjs`. (a) Beta's Studio Team at its coordinator: the phone's message and beta's owner's, live and after a reload. (b) Beta's owner holds the Publisher's turn (`HOLD_TURN`); alpha's owner's message arrives as a second alpha window sends it (`/ws/peer-run`), and beta's owner writes too; both must show "Queued" with their writers. Red/green with D2 undone |
| AC-D2 RC-35 | the RC file | — | the whole RC file (RC-35 alone depends on an earlier case) |
| Regression | — | — | web `test:nuxt`, typecheck, guards |

# API/E2E Coverage Investigation — Round E (with E-7/E-8 and E-9)

Round E, Medium / Low, direct. REQ-E1…E8 and REQ-E4's outcome; AC-E1…E10; design SR-011, SR-012, SR-014. Pinned commits:
- Round E with E-7/E-8: `960a28f887`;
- E-9: `c4fbff6be3`. It needs 661's `PeerConnector`, so it sits after the merge of `origin/personal` `fb5ee68322`
  (`98530a1f99`) and its merge fix (`3890401ff3`).

| Item | Plan |
| --- | --- |
| E-1 RC-57, E-3 RC-33, E-8 the RC proxy | the whole RC file once, at `c4fbff6be3` (a half-finished run at `960a28f887` was stopped when E-9 was decided, so the heavy file ran once); read each premise from the receipt |
| E-2, E-7 the named `ps` cause and its one retry | the specs red/green with the two product files at `b35ca9c69b` |
| E-4 trace | rerun the implementer's reproduction myself, plus a client forwarding as E-8 does (`agent: false`) |
| E-5 live Claude suites | no key, no vault, no gate, strict, the real vault; `~/.claude/projects`; repeated at `c4fbff6be3` |
| E-6 SGD-05/06 (b) | the wire spec; the desktop stop probe three times; the judge on real and hand-mutated recordings |
| E-9 connector | its spec red/green; the trace with the built connector's dispatcher, 12 rounds (24 blocked trials); the RC file |
| Regression | the whole server unit suite and both typechecks at `c4fbff6be3` |

# API/E2E Coverage Investigation — Round E2 (E2-1…E2-6)

Round E2, Small / Low, direct, test code and one product doc. Commits:
- `c66b5f09a2`: E2-1, E2-2;
- `a6ce3141e1`: E2-3, E2-4;
- `1d7b13c589`: E2-5;
- `fe3f7a5c1f`: E2-6;
- `770cc00f6f`: E2-5 refined.

The head `770cc00f6f` contains `fb2e509887`, a merge of `origin/personal` `9c8ed2856e` (ticket documents only).
REQ-E2-1…E2-6, AC-E2-1…AC-E2-7; design SR-013, SR-015, SR-016, SR-017. Testing guideline: `TESTING.md` (root).

| Item | Existing coverage | Plan |
| --- | --- | --- |
| E2-1 sandbox expiry | the case itself | run the file 5× at the head; the code waits on the record (`vi.waitFor`), no tick count |
| E2-2 liveness helper | new spec; the RC file | the spec under `env -i PATH=<node dir>:/usr/bin:/bin` (`lsof` is only at `/usr/sbin`); the RC file under that PATH: **Reused** IMP-E2-2-02 (61/61 at `c66b5f09a2`; since then nothing the RC file runs changed, only `live-claude-home.ts`); my own RC run at `c4fbff6be3` (API-F02) passed with the full PATH |
| E2-3 probe start | IMP-E2-3-01 (the selection and each case alone) | 661's failing selection myself at the head; each case alone **Reused** from IMP-E2-3-01 (no web change since `a6ce3141e1`) |
| E2-4 docs | — | the paragraph and the dated REQ-014 clarification; each of the 18 cited lines fetched at `AutoByteus/autobyteus-network@25f22aa` and `tailscale/tailscale@v1.106.1` |
| E2-5 registry order | the test | green at the head; the old version red on the merged branch (BASE-E1); a further released entry appended to a temporary copy of the order file; the assertions compared |
| E2-6 strict live mode | new spec | the three live suites with a key-less vault: strict, not strict, and strict with the allowlist line undone; the spec |
| Regression | — | the whole server unit suite and server typecheck at the head |

# API/E2E Coverage Investigation — Round E3 (E3-1, E3-2)

Round E3, Medium / Low, direct, product (web, electron, one server route). Commit `8754accb99`. REQ-E3-1, REQ-E3-2,
AC-E3-1…AC-E3-3; design SR-018. Testing guideline: `TESTING.md`, and `docs/isolated-app-instances.md` for the desktop. No
build input changed, so no fresh-start build is needed.

| Item | Existing coverage | Gap | Plan |
| --- | --- | --- | --- |
| E3-1 removal steps and dialog texts | connector, dialog and store specs; MN-06 in the browser nodes probe (a fresh pair, then Remove: every step done, no record on either side) | the browser probe holds no desktop credential, so it has **no revocation step**. The handoff says so ("Not run by me: the revocation step in the desktop app's own window") | specs red/green; the whole nodes probe; **a real desktop journey**: the packaged app of `8754accb99` as an isolated instance, a second test node B, add B with its access code, pair, Remove; then B's peer list, the desktop node's peer list and B's `owner-credentials.json` rows (IDs and names only) |
| E3-1 revocation outcome | `ElectronNodeRemovalRevocation.spec.ts`, `nodeConnectService.spec.ts` | a failed revocation in the real app | the same app: remove a node that no longer answers |
| E3-2 embedded server version | route spec; MN-E3-2 (a test server with `AUTOBYTEUS_RELEASE_VERSION=9.9.9-probe`) | the packaged app's own embedded server | `GET /rest/node-update` on the isolated instance's embedded server, from its window |
| Regression | — | — | the whole web, electron and server unit suites, both typechecks, the guards |

# API/E2E Coverage Investigation — Round H (H1, H2)

Round H, Small / Low, direct, web only. Commit `c63eb934eb` on `codex/followups-685-round-h`; base `origin/personal`
`f40cb87d18`. The fix is `19d57ba0d5` (`useRightSideTabs.ts`, after `b1c9836c3c`); `c63eb934eb` adds ticket documents
only. REQ-H1, REQ-H2, AC-H1…AC-H3; design SR-019. Testing guideline: `TESTING.md` (root).

| Item | Existing coverage | Gap | Plan |
| --- | --- | --- | --- |
| H1 the pick during an open (Org) | `useRightSideTabs.contextualDefault.spec.ts` (red on the base, H-05); probe case B-008 (the implementer's H-04 base Fail, H-10 Pass) | B-008 ran once at the fix; **no Team case**; nothing about a pick between the open's commit and its scope | the spec red/green myself; B-008 alone and after B-003 several times on the real stack; a **new durable case B-009** (the Team member click, then Artifacts at once); a throwaway spec for the token's lifetime (X1–X3); a throwaway instrumented copy of the probe that logs the intent token, the route, the scope and the selected tab |
| H1 the bundle | — | `stores/agentTeamRunStore.ts` imports `useRightSideTabs`, so the change is in the phone bundle | the whole phone probe (`test:e2e:mobile-shell`), as `TESTING.md` places it for renderer code in the phone bundle |
| H2 doc bullet | — | — | the bullet against `agentRunStreamReconnection.ts` (header comment, `attempt()`) and the section's table |
| H3 scope | — | — | the diff: web files and ticket documents only |
| Regression | the implementer's 9 spec files (H-11, 115/115) and web typecheck (H-12) at `19d57ba0d5`; **reused**, as the code they exercise is unchanged at `c63eb934eb` | — | the web guards and `audit:localization-literals`; the whole `test:nuxt` (`--maxWorkers=2`) |

## Round H, round 2 (IR-H2, CR-H-001 Local Fix)

Commit `577287feed` (fix `79b4426c67`, `useRightSideTabs.ts` only, plus two durable spec cases). Rerun plan from CRR-001:
X3, the contextual-default spec, `RightSideTabs.spec.ts`, the web typecheck; B-008 repeated and B-009 on the real stack.
The whole web suite (API-I05) and the whole phone probe (API-I06) stand: the change stays in the one composable and does
not change how those layers run.

| Item | Plan |
| --- | --- |
| the gap (CR-H-001) | X3 and the two new spec cases (red at `19d57ba0d5`); **a real-stack pick forced into the gap** (a throwaway `router.beforeResolve` hook clicks Artifacts after the guard cleared the token and before the route updates), at the fix and at `19d57ba0d5` |
| the open's new lifetime (`followOpen`) | throwaway X4/X5: a pick made **after** an open settled with no pick, then a scope change that begins no token; base, `19d57ba0d5`, fix. The real path for it: browser Back (throwaway B-010), at the fix and the base |
| regression | every spec that references `useRightSideTabs` (11 files); web typecheck; B-003, B-008, B-009 ×3 |

## Round H, round 3 (IR-H4, SR-020)

Commit `34ecd8c636` (code `0575203b85`). REQ-H1 and AC-H1 are revised by SR-020: a pick made while the scope key is null holds
for the next scope; any other pick is ordinary (D-17), as on the base. The composable is the base plus one flag. IR-H3
(`74465ba2f2`) was superseded by SR-020 before it reached me.

| Item | Plan |
| --- | --- |
| the revised rule | the contextual-default spec at the fix and with the base's composable; my X1–X5 (their outcomes still apply); the 11 spec files that reference `useRightSideTabs` |
| the real stack | B-003/B-008/B-009 ×2; the forced-gap variant (the scope is null at the pick, so it must hold); B-010 (Back to the Org → its default) |
| durable | **B-010 as a durable probe case** (the round-2 regression's guard), red with `79b4426c67`'s composable; then the whole owner-scoped probe once |
| regression | web typecheck. The whole web suite (API-I05) and the phone probe (API-I06) stand: one composable, one flag |
