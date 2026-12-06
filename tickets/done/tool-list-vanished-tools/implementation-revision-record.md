# Implementation Revision Record — autobyteus-741

The current code and `implementation-handoff.md` remain authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture reviewer, `design-review-report.md` (ARCH-REV-002 Pass, ARCH-REV-003 addendum Pass) | N/A | `Initial Baseline` | SR-003 (over SR-002), ARCH-REV-002, ARCH-REV-003 | Implemented; to Code Reviewer |

## Revision Entries

### IR-001 — Configured MCP tool changes reach running agents; removals announced only when confirmed

- Triggering role, report path, and round: Architecture reviewer, `tickets/in-progress/tool-list-vanished-tools/design-review-report.md`, ARCH-REV-002 (Pass) and the ARCH-REV-003 addendum (Pass)
- Triggering finding IDs: N/A
- Classification: `Initial Baseline`
- Prior authoritative result: N/A
- Current authoritative result: implementation complete, implementation-scoped checks run (see the handoff's Checks Run); ready for code review
- Related solution revision IDs: SR-003 (SR-002 design; SR-003 wording only)
- Related architecture-review revision IDs: ARCH-REV-002, ARCH-REV-003
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline or implementation revision is recorded: the initial implementation of the design spec's Change / Refactor Sequence (steps 1–8)
- Approved behavior or requirement IDs affected: BEH-001…BEH-005; REQ-001…REQ-008; AC-001…AC-009
- Implementation delta:
  - red-first tests (`e834feb601`), failing on the base source (IMP-01, IMP-02);
  - `ConfiguredMcpToolChangeSignal` (new) and its writer `McpConfigService` (the whole startup load in one replacement that completes it; re-discovery and the move to the vault as replacements; a disable or delete notifies after the write lock);
  - `server-runtime.ts` declares the startup load right after `buildStudioServer`;
  - `AgentToolMcpSessionService.replaceForRun` is a no-op when the runtime exposure, the enabled tools and the route table are the same (`isSameAgentToolMcpToolRouteTable`, application routes by identity and `declarationSnapshot.fingerprint`);
  - the five backends no longer return early; the dead stored exposures this left behind were removed (Codex `CodexAgentRunContext.runtimeToolExposure`, ACP `toolExposure` / `agentTools.exposure`, AGY `toolExposure` / `AgyAgentToolsBinding.exposure`, native `toolExposure` / `AutoByteusRunTools.exposure` and the factory parameters that only fed them);
  - `ToolListUpdateService`: `configuredMcpTools` dependency, `onConfiguredToolsChanged` (counts synchronously, then the same coalesced pass), per-run `resolvedAtChange` and `applyChain`, `isConfirmed` / `announceableDiff` used by `takePreface` and `deliverIfBusy`, `deliverIfBusy` after every apply, a first re-resolution inside `trackRun` with the tracking entry kept until it ends;
  - wiring: `createToolListUpdates` (both subscriptions, both ended at close), `createPlatformNoticeSources`, the Studio (`getMcpConfigService().toolChanges`) and standalone (`NO_CONFIGURED_MCP_TOOL_CHANGES`) compositions;
  - GLOSSARY ("Configured MCP tool", "Settled (configured MCP tools)") and `docs/modules/tool_list_updates.md`;
  - existing tests that asserted the removed early return or the older timing were updated (see the handoff).
- Changed files or areas: `src/mcp-server-management/services/`, `src/tool-list-updates/`, `src/agent-tools/mcp/`, `src/agent-execution/backends/{claude,codex,acp,antigravity,autobyteus}/`, `src/agent-execution/backends/agent-run-backend.ts`, `src/compositions/`, `src/standalone-application-host/`, `src/server-runtime.ts`, tests, docs
- Local validation and result: see the handoff's Checks Run (IMP-01…IMP-10)
- Next recipient or routing: Code Reviewer (task_size=Medium, architectural_risk=High)
- Remaining limitations or risks: RSK-001 (a slow MCP server delays held removal notices, bounded by MCP timeouts), RSK-002 / FU-003 (a tool call during a re-registration window fails; unchanged here); gated live suites not run
