# Coverage investigation — 888 • API-REV-001

Basis: SR-006 only, requirements and design + UIS-001/002 (fd5fbcb033), investigation P-1/P-6, IR-001 (a0b73eee27 incl source ce4b368274). Medium / Low, direct; coordinator lifted hold and conveyed founder’s narrowed validation. No review prerequisite. TESTING.md / TEST-CATALOG.md, root and package AGENTS, server Vitest, built server and browser probes apply. No release.

## Independent group pick

Account: runtime-management, settings, updates, web-shell, build-release (page, locales, generated GraphQL); node-access, llm-providers, others, migrations, server-lifecycle (grant, vault, upgrade). Launch and resume: codex-runtime, claude-runtime, grok-runtime, acp-runtime, antigravity-runtime, deepseek-runtime, autobyteus-runtime, agent-runs, restart-resume, runtime-switch, run-history, streaming, conversation-view. Shared callers: app-pages, computers, teams, collaboration, phone, mcp-and-tool-lists, model-routing, run-events. Union with IR-001 also checks skills, projects, remote-collaboration, app-runtime, app-config, orgs, agent-definitions, agent-packages, memory, agent-tools, token-usage, user-files: retain unrelated consumers and verify changed shared imports rather than rerunning unchanged workflows. Model-routing / run-events are callers not product changes. Use catalog check, no new group. NAS-83..89 out of scope (827 B, FU-003, IMP-15), not passes.

## Cases, scope and validity decisions before changes

- API-01 AC-024: IR inventory (21 paths below) and transitive shared harness. Replace old local Claude choice (now inert, unsafe) with test-owned loopback via startLiveClaudeProvider. Keep cache billing assertions and subscription opt-in; explicit no-login restart. Remove key-vault-runtime-tool and just the Grok local key route and setup: those paths no longer exist (REQ-010/012); replaced by direct + residual choice proof and paired route coverage. Retain all other behaviors. Scan removed names, load/check non-live parts only, no live gates. Check changed helper with synthetic upstream.
- API-02 UC-012/015/017/018 REQ-010/012/013/014 AC-016/019/020/021/023: stale API-key variables vs actual direct grant/discovery, runtime GraphQL and C1 pairing (login and key), exact typed P-1, unrelated errors, stable migration and no descriptions. Reuse unchanged IMP-03/06/08/09/13 with targeted API and source checks. Same migration ID, no replay of completed upgrades or cleanup of inert beta residue. Keep native provider path, relay and launch tests.
- API-03 UC-014 REQ-011 AC-018/024: isolated Claude CLI, synthetic loopback answers through direct sign-in spawn; restore saved session, inspect ID, prior history and absence of renewal. No Anthropic traffic. Other runtimes retain restore and model validation.
- API-04 regression gates: bounded one worker, clean environment, catalog, changed typechecks, hygiene and conversation-order as applicable. Fresh clone desktop proof per TESTING (generated/graphql.ts), offline frozen install, gates, unsigned mac ARM package and bundle checks. Reuse IMP-14/16 web guards and demo where unchanged.
- API-05 UC-011/016 REQ-009/014 AC-015/022: supplement IMP-04/09/10 with integrated app and real GraphQL. Verify four state-only cells, DeepSeek key, reasons, link, localization and stacked rendering. Keep unchanged sign-in action and relayed status checks.
- API-06 UC-013/018 REQ-011/013 AC-017/019: isolated built server with old Codex provider rollout from synthetic key on localhost; restore on sign-in (TESTING private CODEX_HOME and login link), only gpt-6.1-terra medium, short exchange, exactly one marker, journal continuity, answer and no new key call. No other model use, no paid calls. Do not run any migrated live suite. Escalate missing proof to coordinator. Keep new regression checks where they can run without credentials; no hardcoded account dependencies.
- Disposable roots under /private/tmp/ab888-65L0ms, clean env, loopback and controlled CLI fixtures; no access to running app/settings. Stop test processes and remove owned credentials/homes and clone. Evidence excerpts in evidence/api-e2e. No baseline edits.
- autobyteus-server-ts/tests/e2e/applications/app-pages/application-agent-conversation-claude-background-task.e2e.test.ts
- autobyteus-server-ts/tests/e2e/computers/computer-desktop-live.e2e.test.ts
- autobyteus-server-ts/tests/e2e/computers/computer-live.e2e.test.ts
- autobyteus-server-ts/tests/e2e/helpers/mixed-delegation-live.ts
- autobyteus-server-ts/tests/e2e/model-routing/blocked-router-live.e2e.test.ts
- autobyteus-server-ts/tests/e2e/restart-resume/configured-mcp-tools-after-restart.e2e.test.ts
- autobyteus-server-ts/tests/e2e/restart-resume/running-runs-external-runtimes.e2e.test.ts
- autobyteus-server-ts/tests/e2e/run-events/turn-failure-continue-built-server.e2e.test.ts
- autobyteus-server-ts/tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts
- autobyteus-server-ts/tests/e2e/runtime/agent-runs/lost-session-renewal-live.e2e.test.ts
- autobyteus-server-ts/tests/e2e/runtime/antigravity-runtime/agy-delegated-background-task.e2e.test.ts
- autobyteus-server-ts/tests/e2e/runtime/claude-runtime/claude-agent-effort-only-live.e2e.test.ts
- autobyteus-server-ts/tests/e2e/runtime/claude-runtime/claude-agent-streaming-session-lifecycle.e2e.test.ts
- autobyteus-server-ts/tests/e2e/runtime/claude-runtime/claude-delegated-background-task.e2e.test.ts
- autobyteus-server-ts/tests/e2e/runtime/claude-runtime/claude-prompt-cache-ttl-live.e2e.test.ts
- autobyteus-server-ts/tests/e2e/runtime/claude-runtime/claude-self-started-turn-lifecycle.e2e.test.ts
- autobyteus-server-ts/tests/e2e/runtime/grok-runtime/grok-build-real-versions.e2e.test.ts
- autobyteus-server-ts/tests/e2e/runtime/runtime-management/key-vault-runtime-tool.e2e.test.ts
- autobyteus-server-ts/tests/e2e/secret-management/node-access/real-e2e-provider-capabilities.e2e.test.ts
- autobyteus-web/tests/e2e/llm-providers/model-list-journeys-probe.mjs
- autobyteus-web/tests/e2e/phone/mobile-conversation-order-live-cases.mjs

Implementation of 03/06 reuses the actual built-server/WS/marker harness extracted from lost-session-renewal-live. Separate gated tests, not the live portions of those suites. Legacy provider seeded via local CLI settings or a wrapper in disposable CLI homes only. Claude uses a synthetic sharing node and synthetic answer; Codex has a local-only rehearsal and a separate explicit ChatGPT sign-in opt-in. No production changes.

02b adds a startup migration over a released-format disposable database (adapt the 779 API-03e synthetic fixture, invert its obsolete write-new-choice assertion). The migration unit paths exercise the index writer via a double, not its real persisted data. Confirm old settings gone, no replacement, Default labels, unchanged original entries, retry and restart. 01b uses the scripted model-list web journey; Grok real-version downloads, Docker and phone paid gates remain closed. 05 uses a ticket browser probe following the repository’s credential-attached Chrome fixture.
01b adjustment: script API-12 awaited TURN_COMPLETED on the Team socket, but 688 C-6 sends member conversation frames on the member stream. Backend emitted agent_turn_completed. Keep the same assertion; use Team for SEND_MESSAGE and the selected member stream for the turn. No change to product behavior.
06 stronger continuity proof: a signed-in reply and one marker were observed but the question forbade tools, preventing the mandatory journal read (runtime-handover-notice-builder.ts:39). Allow that read only; retain exact codeword assertion. Same isolated instance pattern, one additional short signed-in reply, no paid key.
