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
