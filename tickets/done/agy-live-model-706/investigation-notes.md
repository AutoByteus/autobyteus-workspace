# Investigation Notes

- Package: `agy-live-model-706` · Task autobyteus-706 · Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/agy-live-model-706`, branch `codex/agy-live-model-706`, base `origin/personal` @ `ca6f2adb64`, target `origin/personal`
- Authorities read (this conversation): requirements-engineering, ticket-scope, finding-the-cause, handoff, architecture-design, design-principles, `DESIGN.md`, `TESTING.md`
- SR: `SR-001`

## Source Log

| Date | Type | Source | Finding | How |
| --- | --- | --- | --- | --- |
| 2026-12-03 | Command | `agy --version` → 1.5.22; `agy models` → `evidence/SD-agy-models-20261203.txt` | 20 models: `gemini-4-{neon,carbon,hydrogen}-*`, orchestrators, `claude-{opus,sonnet}-5-5-*`; no `gemini-3.8-flash`, no alias | Measured |
| 2026-12-03 | Web | antigravity.google/docs/models; antigravity.google/blog/gemini-4-neon-in-google-antigravity | Carbon strongest; Neon default middle tier (not on Free/Plus); Hydrogen fast executor; Gemini 3.8 Flash, Argon, GPT-OSS-120b, Claude 4.6 left on 2026-11-30 | Read |
| 2026-12-03 | Code | `git grep gemini-3.8-flash` over `autobyteus-server-ts/tests` | Live AGY uses: hard-coded constants (`agy-background-task-live:21`, `agy-background-task-updates-live:23`, `agy-runtime-stop-recovery-live:26`, `agy-compaction-rotation-live:25`, `agy-native-image-codex-skill:20`, `agy-native-image-app-chat:83,217`, `long-command-time-limits-live:455,477`), env-with-default (`agy-context-files-live:26` `AGY_E2E_MODEL`), preference pickers with first-offered fallback (`agent-initiated-collaborators:111`, `available-agent-runtimes-live-agents:99`, `agy-team-inter-agent-roundtrip:215-217`, `AGY_E2E_TOOL_MODEL`), pins (`agent-semantic-memory-live:77`), `github-credential-proxy-runtime-shells` (agy-live path); 701's gate `gemini-4-neon-medium`. Scripted via `ANTIGRAVITY_CLI_COMMAND` from the environment: `projects/{project-change-feed,project-task-context-files-delegation,ad-hoc-task-delegation,task-closure-root-visibility}`, `agy-native-image-step-output` (701's FU-002 counted these as live: corrected here). Shared helpers naming it: `helpers/built-studio-roots.ts:26`, `helpers/agy-runtime-error-fixture.ts:70` (scripted use; implementer confirms). Not AGY: Gemini API ids in `autobyteus-compaction-cache-reuse-live`, `autobyteus-native-output-limit-*`, `token-usage/gemini-native-pricing-graphql`, `llm-management/*`, `media/gemini-speech-voice-tool` | Read |
| 2026-12-03 | Code | `tests/fixtures/agy-failure-cli.mjs:25` | Scripted CLI offers `gemini-3.8-flash-low` itself | Read |
| 2026-12-03 | Code | 701 `evidence/IMP-03-agy-run1-model-fallback.log` (record copy) | Live: copy launched on `claude_agent_sdk` with fallback `{layer: agent_default, antigravity_cli, gemini-3.8-flash-high, reason model_unavailable}` | Reproduced (701) |
| 2026-12-03 | Code | `task-delegation-tool-serialization.ts:35`; `autobyteus-web/utils/runSettings/delegatedLaunchRows.ts:94`; `localization/messages/en/runSettings.ts:45,49` | Passive notes: tool-result `launch_notes`; Settings row "{{layer}} {{model}} was not used: {{detail}}"; a stopped run's unavailable model: "No longer offered by {{runtime}}. Choose another model before this run resumes." | Read |
| 2026-12-03 | Code | unit tests: `collaborator-launch-resolver*.test.ts`, `collaborator-admission.test.ts`, `launch-source-dto-projection.test.ts`, `run-model-selection-refusal.test.ts` | Fallback and refusal covered by unit tests | Read |

## Unknowns

- Hydrogen-medium's compliance with exact tool calls: the sample decides (DEC-001 fallback).
- Whether `built-studio-roots.ts` / `agy-runtime-error-fixture.ts` serve any live path: the implementer confirms.

## Supplement Inventory

| Artifact | Purpose | Status |
| --- | --- | --- |
| `evidence/SD-agy-models-20261203.txt` | The installed model list | Evidence |
| Task context `follow-ups.md` (701) | FU-002 origin | Evidence |
