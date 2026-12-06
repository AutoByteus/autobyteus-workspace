# Handoff Summary: tool-list-vanished-tools (autobyteus-741)

- Status: verified from the evidence (audited, not redone), archived and finalized on `personal`. **No release** (the solution handoff: "No release"). The final repository state is in `release-deployment-report.md`.
- Classification: `task_size=Medium`, `architectural_risk=High`, reviewed route: architecture review ARCH-REV-002 (Pass) with the ARCH-REV-003 addendum (Pass), code review CRR-001 (Pass), API/E2E API-REV-001 (Pass, 95%), test-code review CRR-002 (Pass).
- Revisions: SR-003 / IR-001 / CRR-001 / API-REV-001 / CRR-002 / DR-001.
- Worktree (removed after finalization): `/Users/normy/autobyteus_org/autobyteus-worktrees/tool-list-vanished-tools`, branch `codex/tool-list-vanished-tools`.

## What Changed

- Problem: after an app restart, a restored run took its tools before the configured MCP servers' tools were registered. It lacked them for the rest of its life, and with its next input it was told "No longer available: …" although its definition still listed them. Nothing gave them back. Any run that started during a (re-)registration lost them the same way, without a notice.
- Fix (`3098fc8587`, with `e834feb601`, `ce87e38d4a`, `690eaaed10`):
  - `ConfiguredMcpToolChangeSignal` (new). `McpConfigService` is its only writer. It covers the startup load, a re-discovery, the re-registration after a move to the vault, and a server disabled or deleted.
  - The tools are *settled* when no declared startup load is pending and no replacement runs. `server-runtime.ts` declares the startup load right after `buildStudioServer`, before restart resume. Restart resume still does not wait for the MCP load.
  - On every change, Tool List Updates re-resolves running runs on every runtime. Codex and ACP reopen at their next turn start; native, Claude and AGY apply the new list at once. "Now available" is announced at once. A removal is announced only when it is confirmed (settled, and the run re-resolved after the last change).
  - A pass that changes nothing gives the runtime no new list and posts no notice.
- Docs: `GLOSSARY.md` § Configured MCP Tools and `tool_list_updates.md` (implementation); `mcp_server_management.md` (delivery).
- Tests: red-first unit and integration tests; the new gated suite `autobyteus-server-ts/tests/e2e/restart-resume/configured-mcp-tools-after-restart.e2e.test.ts` (CMR-01…05 on scripted AGY, CMR-01-CLAUDE and CMR-01-CODEX live), red on the base (CMR-BASE).

## Integration

- `codex/tool-list-vanished-tools` was fast-forwarded to API/E2E's `ddf6d06f6d` (the code reviewer's complete package: `be3af4b688`, `9e4c3d09f5`, `6d3de2c0be`, `fcdc0bd528`, `ddf6d06f6d` after `9c8d6e9062`).
- `origin/personal` @ `16ab586518` (15 commits, phone-setup-followups) was merged as `13fec832ed`, with no conflicts. The only file both sides changed is `GLOSSARY.md`, in different entries.
- Rerun plan (details in `release-deployment-report.md`): DEL-01 server typecheck PASS (0 production errors; test errors at the baseline of 924). Nothing else is reached; all other results stand.

## Verification (audit of the evidence)

- AC-001, AC-003, AC-004, AC-005, AC-008: `CMR-evidence-agy.json` CMR-01 has window `r1Notices: []`, `loadDoneInWindow: false` and `r1AfterToolsNotices: []`. Claude (`haiku`) and Codex (`gpt-6.1-terra`) restored runs called `cmr_echo` successfully after the load, with `r1Notices: []` and `loadDoneInWindow: false`. On the base the same suite fails 5 of 5 (`CMR-BASE-red-on-base.log`), CMR-01 with the founder's notice "Your tools changed. No longer available: cmr_echo."
- AC-002, AC-006, REQ-003: CMR-03 (re-discovery), CMR-04 (disable, enable, delete: `Now available: cmr_echo.` on enable), CMR-05 pass (`CMR-final.log`: CMR-01…05 and CMR-01-CLAUDE ✓). The one failure in that run, CMR-01-CODEX, passed when rerun alone (`CMR-01-CODEX-rerun.log`, `1 passed`). Its first failure was a test prompt, diagnosed in `CMR-01-CODEX-diagnosis.md` and fixed in `6d3de2c0be`.
- AC-007: G-01 4/4, G-02 8 passed, G-03…G-06 pass; LTU-CODEX, LTU-CLAUDE and LTU-NATIVE pass (definition add and remove on real runtimes).
- AC-009: red first IMP-01 (14 failed on the base) and IMP-02 (8 failed); targeted IMP-03 126/126; architecture 77/77; whole server E2E IMP-10 `656 passed`, with one unrelated `afterAll` hook timeout that passed when rerun alone. IMP-06 integration's one failure (the SDK live-list probe) was fixed in `690eaaed10` and passed 3 of 3 (IMP-07).
- Confidence 95%, every category ≥ 93%. No accepted-unverified-risk `DEC-*`: DEC-001…004 are design decisions. No user check is needed: no criterion is reserved for the user.

## Not Tested / Residual Risks

- RSK-001: a slow MCP server holds removal notices until its start ends (proven as a hold, not timed).
- FU-003: a tool call during a re-registration fails (out of scope).
- Live Grok/DeepSeek (ACP) is proven by scripted ACP E2E and unit tests, not a live CLI.
- Live Codex results vary between model runs.
- `build-studio-server.ts` is at 500 non-empty lines (size pressure for the next change).

## Follow-ups

FU-001…FU-003 in `follow-ups.md` (not urgent; for the Solution Designer to send).
