# Handoff: architecture review, autobyteus-19 (SR-003)

- Result: `Architecture Design Complete`; task_size `Medium`, architectural_risk `High` (design-spec § Task Size And Architectural Risk)
- Route: `/architecture_reviewer` (handoff rule: Large or High → independent architecture review)
- Package: `codex-relay-https-19`; Task autobyteus-19, Project `project_de48ed0e-f4a2-43d7-b22a-4c162c9b1dda`, requested by `/project_task_manager` (run `project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805`) for the user
- Worktree: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/codex-relay-https-19`, branch `feature/codex-relay-https-19`, base `origin/personal` @ `5dd41fbd33`; finalization target `origin/personal`; no release
- Ticket folder: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/codex-relay-https-19/tickets/in-progress/codex-relay-https-19/`

## Original request

User, 2026-12-02 (through the Task): Codex on the relayed Docker node docker-8001 should run on the desktop relay node's Codex ChatGPT login, like Claude: "Create a ticket and let's refactor to use https, so codex will work as well." Constraints: no credential on the relayed node; any key/CA must not allow impersonation beyond the relay; API-key mode, Claude and Grok login tokens and unrelayed nodes unchanged; stop and ask if Codex refuses for another reason. Done when merged into personal, proven live (Codex on a relayed Docker node answers on the relay node's ChatGPT login, no Codex credentials in the container; Claude and API-key relays still pass), worktree cleaned up, follow-ups recorded; no release.

## Approval basis

- Requirements approved by the user, 2026-12-02 ("I trust your reasonable suggestions"), at SR-002: DEC-001 = B (**no HTTPS**: the measurements show Codex enforces HTTPS only for its built-in OpenAI provider; a custom provider on the ChatGPT login works over the existing loopback HTTP relay), DEC-006 = a (live proof on a test-owned pair from the branch on this computer, reading the desktop's Codex login read only; the user's desktop app and docker-8001 untouched).
- Design approval by the user: not required by the Task.

## The design in brief

- Relay node: an `openai` login-token route to `https://chatgpt.com` (`GET|POST /backend-api/codex/.+`, `GET /backend-api/wham/.+`) attaching its own Codex login (`$CODEX_HOME`/`~/.codex/auth.json`, read per call, never renewed; missing/expired refused with texts naming Codex); Codex offered to sandboxes.
- Relayed node: `codex_app_server` accepted in C1; on `loginToken` Codex starts as a custom provider (`requires_openai_auth=true`, `supports_websockets=false`, `remote_compaction="v2"`, apps/plugins off) on the existing HTTP relay with a placeholder login (node pass, fixed placeholders, `last_refresh` 2099) in `<app-data>/codex-relay-home`.
- No TLS, certificate, listener, account-ID setting or persisted-data migration.

## Evidence

Measured on Codex 0.172 (server image) and 0.173 (desktop) with the desktop's real login: `evidence/P19-probe-summary.md` (P19-01..07), architecture findings A-1..A-11 in `investigation-notes.md` with logs `evidence/P19-lr-*`.

## Open risks

- R-1: depends on Codex keeping custom providers able to use the ChatGPT login (as HTTPS would depend on its workspace-routing rules).
- R-2: the relay node's Codex login expires if its owner does not use Codex there for about 10 days (clear refusal).
- Remote compaction over the relay is not measured yet (AC-002, live).

## Follow-ups

`follow-ups.md`: FU-001 (581's FU-581-07 superseded). Not yet sent (sent when the ticket leaves the team).

## Expected output

Architecture review of `design-spec.md` against the approved requirements; on Pass, the reviewer's route to implementation; on Fail/Blocked, findings back to the Solution Designer.
