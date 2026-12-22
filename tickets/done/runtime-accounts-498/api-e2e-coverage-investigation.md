# API/E2E coverage investigation — runtime-accounts-498

## Independent Group Pick

TEST-CATALOG.md before implementation plan, vs 37759a4616.

| Group | Reason | Cross-cutting |
|---|---|---|
| runtime-management, settings, app-pages, app-config, claude-runtime, codex-runtime, antigravity-runtime, grok-runtime, acp-runtime, autobyteus-runtime, deepseek-runtime, llm-providers | list, availability, authentication, process launches and unselected paths | 3,5,10 |
| agent-runs, streaming, run-history, teams, orgs, collaboration, app-runtime, phone, conversation-view, stream-contracts, restart-resume, background-tasks, runtime-switch, skills, work-journal | input owners, failed turns and continuity | 1,4,6 |
| user-files, projects, context-files, migrations, remote-collaboration, server-lifecycle, node-access, computers | folder guards, shared stores, composition and relay | 6,9 |
| others, build-release | repo gates, generated and contract builds | — |

Union: all my picks are Both. Implementation only: memory, ts-memory (saved failure projection); updates, web-shell (notification/readiness clients); run-settings, token-usage, composer, workspaces, mcp-and-tool-lists, agent-tools, ts-other, compaction, agent-packages (indirect calls/fixtures). Include in contract/consumer search and compile; behavior not using accounts unchanged. Unpicked groups per IR-005 Test Impact Plan: no changed client or caller. Entire workspace suites not justified.

## Basis & discovery
- Reviewed, Large / High, codex/runtime-accounts-498 5d37a6b1eb, base 37759a4616. In this ticket requirements-doc.md (UC-001–010, AC-001–014, QR-001), investigation-notes.md E-11–26, design-spec.md DS-001–007 and walk, solution-revision-record.md SR-008, design-review-report.md and architecture-review-revision-record.md ARCH-REV-006, implementation-handoff.md and implementation-revision-record.md IR-005, code-review-report.md and code-review-revision-record.md CRR-003, follow-ups.md (esp FU-003/004 outside scope). autobyteus-web-design @4b73aa7c tickets/done/runtime-accounts-498/ui-ux-spec.md UXJ-001–010; approved expiry copy per AC-010 not command in agent output.
- Root TESTING.md only; TEST-CATALOG.md; root and autobyteus-{server-ts,web}/AGENTS.md and README.md, package.json scripts, server vitest.config.ts, tests/setup/prisma-env.ts, tests/e2e/helpers/{studio-runtime-test-server,agent-runtimes-e2e-harness}.ts. macOS arm64 Node 22, pnpm 10, installed worktree. Serialize builds. env -i, disposable HOME, TMPDIR, stand-ins (test-owned bin before host PATH), no real accounts, secrets or provider gates. Fastify on loopback with harness owner attachment, test Prisma and synthetic settings; await readiness, close servers/children and remove temporary roots.
- Directly Usable — No Migration: IR-005 compatibility and transition; default install no file, optional old failures, persist new choice across cold reads, never replace unreadable metadata. No dual schema. Build inputs: presentation-contracts src/dist and web generated/graphql.ts; fresh clone and desktop workflow per TESTING.md needed. No workflow/gate change.
- Settings and failure card are web-equivalent (not IPC). Real probe stack: build current server then web test:e2e:agent-runtimes-settings with fresh output, probe-owned Nuxt, two isolated nodes, owner attachment, scripted CLIs and Chrome. Check DOM, node, localization, secrets and cleanup. Phone failure card via production mobile-shell. No access to running desktop. CLI model/identity tests only where safe; real second accounts and Linux keyring are user-only (ASM-001–003); Linux AGY additions disabled. QR-002 for delivery.

## Inventory, decisions and planned cases
IDs below use numeric UC/AC suffixes. REQs per requirements Traceability. Search across gated and ungated consumers for agentRuntimes, start/cancelAgentRuntimeSignIn, account.state, operation, failed turns and services. No test removal. Progress log required. Proceed; no unresolved intent.

| Case | UC / AC | Surface, kind and plan | Reason / decision |
|---|---|---|---|
| API-01 | 1–10 / 1–14 partial | Reused IMP-06–08,10–16 limited to unchanged paths | Still valid: manager/folders, entry, restore/renewal, membership, concurrent start, background unknown, exit stamping, expired sign-in, reading/reset, UI en/zh, router/relay, earlier controls. Use latest for CR-001–009; not proof of node journey. |
| API-02 | 1,2,9 / 1,3,11 | Durable server Vitest HTTP runtime/runtime-management/agent-runtimes-{sign-in-before-check,graphql}.e2e.test.ts and helpers/agent-runtimes-e2e-harness.ts | Needs Update: accounts[], accountId and structured result replace singular, boolean and sign-in exception; keep cold, install, refusals, cancellation, privacy. |
| API-03 | 1–3,7,9 / 1–4,9,11,12,14 | Add Durable Coverage runtime/runtime-management/runtime-accounts-graphql.e2e.test.ts + fixtures/agent-runtimes-fake-cli.mjs | Prove isolated vendor state, both command/button paths, Use, first history and removal after return, private settings and guards. |
| API-04 | 1,9,10 / 1,11,13 | Vitest runtime-management key-vault-runtime-tool, available-agent-runtimes-graphql and running-agents, update-notifications/agent-runtime-update-notifications | Update key-vault query. Other scripted status, active-only availability, command and count checks Still Valid. Update gated computers/computer-live, credential-proxy/codex-login-token-relay-docker, runtime/deepseek-runtime/deepseek-harness-live singular queries; typecheck only (real identities or containers). |
| API-05 | 3–8 / 4–11,14 | Durable node + scripted process runs via agent input and failure path | Need real process selection, busy/idle switch, restart, return, replay/Continue and renewal beyond unit double. |
| API-06 | all | Existing tests, others and cheap gates per TESTING, contract dependents, server build and conversation order | Changed imports and shared test setup; no reuse where changed. |
| API-07 | all | Fresh start build from clone per TESTING | Generated outputs and contract package. |
| API-08 | 1–3,7,9,10 / 1–4,9,11,13 | Durable web tests/e2e/runtime-management/agent-runtimes-settings-probe.mjs | Update singular query; exercise real controls and remote, narrow. |
| API-09 | 6 / 7,8 | Journey card and Continue incl phone | Browser state vs server on manual switch. |
| API-10 | 3,4,9 / 1,4,5,12 | CLI launch canaries per TESTING | Resolve non-provider real CLI evidence within approved safety limits; no user account reads. |

API-04 refinement before execution: available-agent-runtimes-graphql.e2e.test.ts AAR-01/03/04 Needs Update. Exact equality and cross-client equality cannot include UI-only accountId at the MCP boundary (SR-007); require Default in local GraphQL entries and explicitly assert no accountId at MCP. Other guarantees unchanged. API-05 follows API-04 using this same runtime-accounts-graphql node, WS + Codex stand-in (busy, failure, return).

API-10 safety decision: TESTING Runtime offers and agent launches calls for real agent start + instructions + tool + reply on all affected lines. The handoff restricts this round to stand-ins and disposable homes, no credentials. Grok has an explicit local model gate. No equivalent account-free agent gate found for AGY, Claude or Codex (local probes E-20/IMP-11 not agent tool tests; IMP-02 AGY exited before local model). Keep these Not Tested pending evidence decision, independent of user ASM checks.
AAR-01 also scans for the word account anywhere. Retain the full privacy ban except for explicitly proved top-level local Default markers, which the UI now requires. No weakening of agent-side scan.
API-10 DEC-004 received (requirements-doc.md and SR-008 addendum). Local-only added account exercises with exact CLI versions: Grok gate, Codex config.toml loopback provider, Claude SDK ANTHROPIC_BASE_URL and disposable apiKeyHelper. Carry exact local route refusals as Not Tested; Antigravity tool/reply accepted unverified, founder ASM-001 before release. ASM-001,002 remain open.

## Post-merge redesign — independent group pick
Supersedes pre-merge plan where changed. At 77da47bb13 (origin/personal 4f85e08da4 integrated) keep the union above, and include terminal (PTY command and shared terminal dependencies), remote-access, web-shell, node-access (window reconnect/authorized WS, kinds 3/5/7), app-pages/app-config (Sign in), updates (background version/no identity; status polling), desktop-shell (window binding). No replacement for removed API-key mode.

### Changes after comparing IR-006–008 / CRR-006
API-01 reuse IMP-17–24 where files and dependencies unchanged (strategy, interruption, revisions, bilingual UI, background, scope adapter, terminal units); recheck integrated build/gates in API-06 after replacing stale tests. Premerge API-02–05 do not count for changed behavior. Searches of e2e, fixtures, GraphQL contracts, status/action owners, Settings and launch probes show:
- API-03 (AC1–4,9,11,12,14–16): Needs Update runtime-accounts-graphql, agent-runtimes-e2e-harness, agent-runtimes-fake-cli. Replace label, hints and old responses with four real PTY logins via HTTP and gated WS, reconnect, resize, duplicate/rejected accounts, shared store, refusal and logout. Synthetic identities distinct from canary secrets.
- API-05 (AC4–11,14): Needs Update same suite; hold a Codex turn during switch, actual Continue and next inputs, expired login, look up opaque identity before and after removal, replay/privacy; extend into application and other store paths.
- API-02 (AC1–3,9,11,15,16): Needs Update agent-runtimes-graphql and sign-in-before-check: terminal outcomes, scoped scans of account file/Settings vs logs, update exclusion and before-check. API-04 (AC1,11,13,15) recheck MCP, running agents and notification consumers; replace stale usage assertions or accountId as needed. Unchanged relay expectations still valid; #888 and #884 obsolete cases retired upstream.
- API-07–10 as above with Settings web probe Needs Update (new terminal, emails, no usage or API key choice, busy switch, Remove, background/restart, phone widths, app and failed-turn card, AC1–3,6–11,13,15–16). Include Linux production PTY if available; no reliance on prototype as pass. DEC-004 stands. DEC-009: founder joins only after automation, never automate his accounts.
API-04 refinement: SR-010 permits opaque accountIdentityId even at MCP. AAR-01/03/04/05 Needs Update: UUID where reported, no id when identity cannot be checked, symmetric MCP equality and absence of vendor ids or email, except the private accounts file.
API-11 added before editing tests (UC1,2,7,11,12 / AC2–4,7,9,11,15,16): exercise denied window on the new WS route, close and failed Add, loss of confirmation, replacement identity, corrupt file vs unshared history. Explicitly exclude missing-file semantics from corruption (design says no file = own). Test after API-03/05 using the same node. API-12 Linux command output/drain + independent browser and group cleanup using isolated local server image, production sources only.
API-09 refinement before edits: use settings-probe with an extra runtime-management/account-failure-cases.mjs scenario. Reuse genuine page actions and start a real standalone run as in turn-failure-desktop-probe.mjs; fixture extension: opt-in Codex workspaceName with same email. Prove matching name + reset, switch then replay, continue, second reset and removed line across browser route changes. Check for absence of addresses in non-Settings and non-card answers. Existing desktop single-account turn-failure and mobile card probes Still Valid for previous cases.

DEC-010 supersedes the pending API-10g decision. Add 10g2: with RUN_GROK_VERSIONS_E2E and sandbox-exec no-network.sb first assert EPERM off loopback, then run real installed 2.x through an adapter only at agent launch. Seed the four invented variables and assert absent alongside correct added GROK_AUTH_PATH before injecting the loopback route; use stand-ins for login/identity. 10g1 after SR-013: same fence, no adapter, local OIDC and chat proxy, actual product Add/login, Switch, tool and reply, continue back, Remove. Never a real user account.
API-04b before edits: extend API-20 (update-notifications/agent-runtime-update-notifications) across first background tick → Settings version and identity check. Assert CHECKING but no checkInProgress, then prove foreground check supplies email. API-04r: temporary new process with provider relay configured at startup; assert rows have no accounts or Add. 
API-05a: temporary Studio application probe (AC4–6, CR-012) uses native-application-tool-search fixture and studio REST backend commands to drive context.agentExecution.startAgent/sendInput before and after a Switch on one binding. Verify actual thread and account at scripted process, not a stub of resolveInputReadyAgentRun.

### DEC-010 only — source-reviewed IR-009, 9a8ea4c67a
Solution Designer authorized early Grok recheck independent of SR-014, while API-05a/b remain on hold. Do not treat this as a new completed validation result. Reuse 10g2 adapter and freshly check the changed status strategy on both versions. 10g1: sandbox + OIDC and chat proxy bound to ephemeral loopback ports; use ordinary account actions, no adapter or user's credentials. Assert no unintended prompts before, between or after inputs, and surviving Default after Remove. No account actions outside disposable homes.

## API-REV-002 plan — CRR-009, IR-010 reviewed (0db225ab6f)
Same approved requirements, SR-014 / ARCH-REV-011 / CR-016. Base unchanged. Independent groups: agent-runs, application runtime and communication, conversation rendering/order, runtime-management and account status, Team/Org execution plus mobile shared failure card. Reuse unchanged package, UI and system checks; IMP-25/26 cover changed manager, ACP, build and transitive gates. No changed schema, data or native dependency.
1. Same API-05a installed application first with 011, 010, 000, checking subscription events manually too. Reuse IMP-26's prepared dist and integration dependencies. No other validation until failing case resolved.
2. API-05b extend to open subscription across Switch/back, sign-in revision, Continue, Remove, actual end, delayed restore with competing follow or Stop and application Team. Evaluate temporary case.sh and application-agent-conversation-switch E2E for adaptation; trial patch is not evidence. Add durable coverage for subscription across a real application input if missing.
3. Recheck affected status/WS cases and never signed in on all four, plus first-history process round trips after deletion, phone MSP-83 cases on production bundle, and gates changed by any new tests. No real accounts.

API-05b decision before edits: add durable application-account-moves.e2e.test.ts to runtime/runtime-management, using existing buildConfigurationProbePackage with a small observer backend wrapper (pattern of application-agent-conversation-switch). Existing app-switch test covers changing model, not account. Keep API-05a's NAT probe as independent reproduction. Extend agent-runtimes-fake-cli with opt-in resume signal and barrier or refusal; verify selected account, thread reuse, ordering, status, termination, Team-member input and subscription. No changes to application code or production dependencies.
API-03h before edits (UC-002,004,007,011; AC-003–005,009,014–015): add durable runtime-account-history.e2e.test.ts, real HTTP / WS. Cold node with all programs signed out, then own sign-in and Add with the real terminal and stand-ins. For the 3 separate home layouts on macOS, make the scripted program read its own saved conversation from the actual configured path on every input, including first restore and after deleting Work; exercise process account and session id. Extend the existing scripted CLI only when selected; isolate protocol helpers in a fixture. Recheck all status callers of the shared stand-in.

## API-REV-002 plan, resumed — CRR-010, IR-011 (source e3f06aca87, head 0fc70fe9e1)
SR-015 and SR-016 replace what the plan above says about shared history, the same provider conversation and "finishes first". Base unchanged (4f85e08da4), Large / High. Requirements UC-003 to UC-007, UC-011; AC-004 to 006, 008, 009, 012, 014.

**Independent group pick for `15e135ac89..35d8507f31`:** runtime-management, agent-runs, runtime-switch, codex-, claude-, grok-, acp- and antigravity-runtime, teams, orgs, collaboration, app-runtime, streaming, run-history, work-journal, restart-resume, others; settings for the page's notes. The handoff picks the same groups except restart-resume and settings: a conversation's account must survive a restart (it is a file), so that is a case here; the page is IMP-30 and IMP-31.

**Reused:** IMP-27 (unit, integration), IMP-28 (66 e2e cases), IMP-29, IMP-30, IMP-31 (page probe with ARP-card) ran on this source. Own API-02, 03 (sign-in part), 04, 04b, 04r, 08 (sign-in part), 09m, 11, 12 (PTY): the delta does not touch the sign-in terminal, readings, row modes or the phone's card. Not reusable: API-05*, 09d, 10c/k/g after a Switch.

**Existing tests:** `application-account-moves` was replaced by `application-account-switch` (Still Valid, its ten cases state SR-015's rules). `runtime-account-switch-agents` Still Valid, Codex and Claude only.

| Case | UC / AC | Plan | Decision |
|---|---|---|---|
| API-05a | 004, 005 / 005, 006 | Installed application 011, 010, 000 on this code | Update the expected conversation: new after a change, same otherwise |
| API-05b | 003–007 / 005, 006, 009 | `application-account-switch` run again by me, Agent and Team | Still Valid |
| API-05c | 003–005, 007 / 004–006, 009, 014 | Grok and Antigravity agent: message, Switch while idle, message, second message, Switch back while working, message, Remove, message | Add Durable Coverage; the shared stand-in gains Grok sessions and Antigravity streams |
| API-05d | 003–005 / 005, 006 | An Org's direct Agent and an Agent of its Team through a Switch and back | Add Durable Coverage |
| API-05e | 004 / 005, 014 | Restart of a built server between Switch and message, there and back, and with no change | Add Durable Coverage (TESTING.md rule 10); runs on Linux too |
| API-10c, k | 003–005 / 004–006, 012 | Real Codex and Claude on loopback: stop while the model answers, next message on the other account, does it read the journal file, second message | Temporary probe (DEC-004) |
| API-10g1, g2 | same | Real Grok 1.x and 2.x behind the fence | Temporary probe (DEC-010) |
| API-10a | — | Real Antigravity | Not Tested, DEC-004 |
| API-12s | 003–005, 012 / 005, 006 | Linux container without network: clean install, built server, the account suites | Script around the durable suites |
| API-03h | 011 / 015 | Sign in on a runtime that was never signed in, all four | Add Durable Coverage if IMP-28 lacks it |
| API-06, 07 | all | Gates touched by new tests; fresh clone, because `autobyteus-web/generated` changed | TESTING.md |
| API-09w | 003–005 / 005, 006 | Switch in the browser while an agent works, the page's note, the composer going on; IMP-31 showed the note with set answers only | Extend the Settings probe's account case |

**Changes while testing.** AC-005 names all four runtimes for a single agent, a Team member and an application's agent. API-05b and API-05d had Codex only, so both suites were widened instead of trusting that the start path is shared. API-10* also compares a Switch during a running command with the person's own Stop, because AC-006 asks for a mark on what was interrupted. IMP-28 had no first sign-in for all four runtimes, so API-03h is durable.

## API-REV-005 plan — CRR-014, IR-012 (source 8ea9e3270e)

The delta is Claude's reading of a stopped call (session, journal renderer) and one sentence in every hand-over. **Groups:** runtime-management, claude-runtime, agent-runs, runtime-switch, work journal. **Reused:** IMP-32 to 34 ran on this source; 05a, 09*, 10*, 12*, 04*, 07 of API-REV-002, whose code the delta does not touch, except 10k, which 13k replaces with the real program.

| Case | UC / AC | Plan | Decision |
|---|---|---|---|
| API-05c | 004, 005 / 005, 006 | A Claude command stopped by a Switch, then what the journal says | Needs Update: the stand-in never gave the real answer. New case, shown red without the fix |
| API-05f | 004 / 005 | The new sentence after a lost session and after a changed runtime | Needs Update: `lost-session-renewal-built-server`, `runtime-switch-members-built-server` |
| API-14r | all | The whole `runtime-management` folder | Still Valid |
| API-13k, 13s6k | 004, 005, 007 / 005, 006, 009, 014 | The real Claude: Switch during a command, "Please continue."; Remove | First case of the round. The user signs in, the engineer does the rest |
| API-13c, g, a | 002–005, 007 | The same journey for the other three on the build with the fix, since the user signed those in too | Repeat |

**Changes while testing.** LS-02 and LS-05 failed, so the suite was also run on the base commit. Antigravity 1.6.2 worked in another folder than 1.6.1, so the program was also run alone, and its journey was repeated with full paths.
