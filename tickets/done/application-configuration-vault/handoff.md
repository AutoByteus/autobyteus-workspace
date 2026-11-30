# Handoff — application-configuration-vault (autobyteus-37) — Architecture Design Complete

- Package: `application-configuration-vault`; Project Task `autobyteus-37` (Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`)
- Requested by: `/project_task_manager` (run `project_task_manager_5def73d0ea524e15bf96b1b228286a1b`), for Ryan (user)
- Result: `Architecture Design Complete`, SR-001; `task_size: Large`, `architectural_risk: High`
- Route applied (get_handoff_rules, 2026-11-30): "Large or High → independent architecture review" → `/architecture_reviewer`
- Workspace: `/home/autobyteus/workspace/.codex/worktrees/application-configuration-vault`, branch `codex/application-configuration-vault`, base `origin/personal` @ `445f5f2c9ffadb416ad7e6eafc351699389b458d`; finalization target `origin/personal`
- Ticket folder: `/home/autobyteus/workspace/.codex/worktrees/application-configuration-vault/tickets/in-progress/application-configuration-vault/`

## Original request

Ryan (relayed): applications should use the platform's secret vault for their own configuration; without custom configuration on the setup page, apps "will be kind of quite limited". Constraints: no secret value to the app page, model, logs, notifications or exported packages, verified by evidence; no real keys in tests. Done when an app declares fields, the user fills them on the setup page (secrets in the vault), the backend uses them, merged and verified, docs updated, cleaned up, follow-ups recorded. Task comment: autobyteus-36 (Lead Radar) is paused until this Task is delivered; Lead Radar's settings are disclosure name and role, draft tone, platforms, maximum leads, optional Tavily key.

## Approval basis

Requirements SR-001 approved by the Solution Designer within the Task's direction, user informed (2026-11-30). No decision needed the user. Design approval by the user: not required.

## What the design does (summary)

- `configurationFields` in `application.json` (manifest v5, optional): text, number, boolean, choice, multiChoice, secret; a secret cannot have a default. One shared parser and value validator in sdk-contracts (server, devkit, web).
- `ApplicationConfigurationService` (new, `autobyteus-server-ts/src/application-platform/configuration/`): Studio REST `GET/PUT /rest/applications/:id/configuration` (value-free view + readiness), backend capability `configuration.read` / `configuration.resolveSecret` over the existing worker bridge with the host's application ID, and removal of removed applications' secrets after a package-remove transition commits.
- Storage: non-secret values in a new per-app `platform.sqlite` table; secrets in the vault under the new consumer `applicationConfiguration` with `app-config.<uuid>` references (MCP-secret precedent).
- Redaction: the worker records every resolved value and redacts it (exact and JSON-escaped) in everything written to stdout/stderr, which covers protocol frames to the page, model and notifications, plus both worker log files. Crash handlers print through it, because Node's default uncaught-exception printing bypasses it (measured).
- Web: a configuration section in the setup panel and Configure panel, plus a gate input. The panel does not grow.
- Standalone host: defaults only (FU-002).

## Evidence

- The contract prototype passed 9 of 9 walks against the real vault, SQLite and Node child-process output: `prototype/application-configuration-contract.prototype.test.ts`. The command is in the investigation notes ("Contract prototype run").
- Architecture findings A-01…A-12 are in the investigation notes.

## Open risks / follow-ups

- FU-001 (urgent, security, pre-existing): app pages are same-origin with the node API.
- FU-002: no configuration entry for the standalone host.
- FU-003: later scope (key test hook, required capabilities, OAuth Connect).
- Redaction covers exact and JSON-escaped values, not transformed copies (stated non-goal).

## Expected next action

Independent architecture review of the design spec against the approved requirements.

## Files

Requirements, investigation notes, design spec, solution revision record, follow-ups and the prototype are in the ticket folder.

## SR-002 — revision for ARCH-REV-001 (2026-11-30)

- Result: `Architecture Design Complete` (revised), SR-002. Classification unchanged: `Large` / `High`. Route (get_handoff_rules): revised Large/High package → `/architecture_reviewer`.
- AR-001: the worker's frames are now redacted at the value level: string values and object keys of the frame's app-data member only, after `toJSON`. Frames are written through the raw stdout write. Protocol members (`jsonrpc`, `id`, `method`, `error.code`, `params.capability`/`operation`/`action`/`sessionId`/`code`/`publishedAt`) are never redacted, and numbers, booleans and null are never touched. The text pass applies only to other writes (console, direct writes, stderr, crash output). The Risks row is corrected. The closed member list is in design-spec "Bounded Local / Internal Spines". Evidence: A-13 and prototype W10 (secrets `1234` and `2`: every frame valid and routable); re-run 10/10.
- AR-002: the existing glossary term "Secret reference" is widened instead of adding a new word. "Secret field" is scoped against the MCP entry.
- AR-003: DS-004 uses `ApplicationPlatformStateStore.withExistingDatabase`/`withExistingTransaction` (A-14, with lines).
- N-1: the worker entry creates the redactor; `remember` is passed through `ApplicationBackendHost`'s constructor to the context factory; frame builders receive `writeFrame`. No module singleton.
- A-10 citation corrected (`server-runtime.ts` l.162). The reviewer's reload-dropped-application note is recorded as FU-004.
- Requirements are unchanged; no renewed approval is needed.
