# Handoff SR-002 — autobyteus-22 → Architecture Review (round 2)

- Classification: `Architecture Design Complete`, task_size `Medium`, architectural_risk `High` (unchanged).
- Revises SR-001 after ARCH-REV-001 (Fail, Design Impact).
- Worktree: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-22-small-follow-ups`, branch `fix/autobyteus-22-small-follow-ups`, base `origin/personal` `4a8c53c0f4`.
- Scope of this round: A, B, C, D.1, D.2, E. D.3 still waits for the user's DEC-005; its rows are context only.

## How each finding was resolved

| Finding | Resolution | Where |
| --- | --- | --- |
| AR-001 | `provider-relay-settings.ts` exports `normalizeLoginTokenRuntimesForPersistence` and `normalizeLoginTokensForPersistence`, registered as the two settings' `valueValidation`.<br>One shared unknown-runtime message serves both saving and `parseRelayedNodeSettings`.<br>`…_LOGIN_TOKENS` accepts `true`/`false` in any case, stored lowercase.<br>The PEER/RELAYS checks and the peer dependency are pre-existing: FU-003. | design-spec S-A, Interface Boundary Mapping; requirements BEH-A1, AC-A1; investigation E-A3 |
| AR-002 | S-B1 is rewritten in call order with one driver, `CodexSignInFailure`. On `signedOut` with the turn still active, it records `reported`, interrupts (the turn is still active), emits once, then marks the turn failed.<br>If the turn already ended, or the read is not `signedOut`, nothing more happens. An interrupt failure is logged and the sequence continues.<br>A table lists the three ERROR producers, each dropped in the handler for a reported turn. Dropping `turn/completed` is safe because the terminal turn-scoped ERROR is already the turn's end (as `CODEX_TURN_FAILED` is today).<br>Emission uses a closure over the private emitter, given at construction.<br>`codex-thread.ts` shrinks: the timed startup wait moves to `codex-thread-startup-gate.ts`.<br>The lifecycle converter now passes `details` (+1 line). | design-spec S-B1; investigation E-B10 |
| AR-003 | The start-failure path is walked for the standalone, team-member and delegated forms, with examples.<br>`RuntimeNotSignedInStartError` (an `AgentCreationError`, deliberately without `code`) composes "<shared text> (<Runtime> said: <text>.)".<br>REQ-B4/AC-B5 are refined within the direction (DEC-008): the runtime text is in the message for start failures.<br>S-B4's tail is corrected. | design-spec Data Contract §2, S-B3, S-B4; requirements REQ-B4, AC-B5, DEC-008; investigation E-B9 |
| AR-004 | Reproduced (SD-B5): with the server argv, signed-out agy refuses at once, before `init`. There is no URL and no 60 s wait; the prompt and wait were `-p` only.<br>`AgyStreamProcess` is therefore no longer changed. The factory maps the `AgyStartupRefusedError` through the one agy sign-in matcher. | evidence `SD-B5-*`; investigation E-B8; requirements BEH-B4 |
| AR-005 | `isClaudeNoCredential` (`is_api_error_message` and `api_error: "no_credential"`) skips that message's text projection in `processOrderedClaudeContentBlocks`. The same predicate classifies the result.<br>The Claude error builder now takes the failure, so the event carries `code: RUNTIME_NOT_SIGNED_IN` and `details`. `claude-session.ts` keeps its line count; the converter gains one line (491). | design-spec S-B2; investigation E-B11 |
| AR-006 | The exemption set imports the relay constants. `ACTIVE_CONTEXT_TOKENS_OVERRIDE_KEY` moves into the new file and is imported back. | design-spec Ownership Map, Dependency Rules |
| AR-007 | Inside the fake-timer block, a block-local `until` polls with `setImmediate` under a `Date.now()` bound (4 s, labelled). `vi.waitFor` is not used there, and `advance` becomes only the fake-clock advance. Negative checks use a positive sentinel. | design-spec Guidance (C) |

## Documents

(`…` = `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-22-small-follow-ups/tickets/in-progress/autobyteus-22-small-follow-ups`)

- `…/design-spec.md` (SR-002)
- `…/requirements-doc.md`
- `…/investigation-notes.md`
- `…/solution-revision-record.md` (SR-002 entry)
- `…/follow-ups.md` (FU-001..FU-003)
- `…/evidence/SD-B5-agy-server-argv-probe.sh` and `…/evidence/SD-B5-agy-server-argv-not-signed-in.log` (new)
- Your round-1 report: `…/design-review-report.md`

## Constraints (unchanged)

- Merge hold: nothing goes into `origin/personal` until the Project Task Manager confirms.
- Mac conditions CON-001..004: no changes are planned under `scripts/public/docker/`, nor to TESTING.md, RELEASE.md or DESIGN.md.
- Disposable instances only. Never probe agy on the host. No release.
- Do not commit the untracked SDK `dist/` folders.
