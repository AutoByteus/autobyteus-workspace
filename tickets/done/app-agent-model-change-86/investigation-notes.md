# Investigation Notes

## Investigation Meta

- Package identifier: `app-agent-model-change-86`; Task autobyteus-86
- Workspace root: the ticket worktree; repository mode `Git`
- Task branch: `codex/autobyteus-86-app-agent-model-change`
- Resolved base: `origin/personal` at `8fe116875f` (fetched again 2026-12-25 before design: unmoved)
- Finalization target: `origin/personal`
- Bootstrap result: passed; `Blocker: None`
- Current solution revision ID: `SR-001`
- Authorities read, 2026-12-25: `requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`, `reality-check.md`
- Investigation status: complete

## Initial Request And Clarifications

- Original request: the user changed an application agent's model in Configure (Codex to Claude), but the application's chat and the agent's run still show the old one; is it a bug?
- Clarification (user, 2026-12-25): if it is a fault, fix it without waiting for him.
- The Task's three pictures show private applications and stay out of this repository.
- Not known: his AutoByteus version, and how long his model picker kept looking.

## Source Log

| Date | Type | Source | Finding |
| --- | --- | --- | --- |
| 2026-12-25 | Doc | `tickets/done/autobyteus-844-app-runtime-switch/` requirements: REQ-010, DEC-001, REQ-012, UC-013, UC-014 | A pick in a chat changes that conversation only, never Configure. The header shows the conversation's own model. A conversation with no message shows none. |
| 2026-12-25 | Doc | `tickets/done/application-full-mode-exit-732/requirements-doc.md` REQ-009, DEC-015 | Origin of the note; written for applications that read their setup for each new job. |
| 2026-12-25 | Code | `autobyteus-server-ts/src/application-orchestration/services/application-run-binding-continuation-service.ts` (`reopenEnded`, `switchModel`) | An existing conversation is restored from its own run, not from Configure; only a switch changes its model. |
| 2026-12-25 | Code | `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat-switch.ts` (`drawHeaderModel`) | The header shows a model only when there is one, and lets it be changed only while switching is possible. |
| 2026-12-25 | Code | `autobyteus-server-ts/src/available-agent-runtimes/available-agent-runtimes-service.ts` (`readWithSettings`) | The picker's list waits for every runtime. Limits per step: install 4 s, sign-in 6 s, models and usage limits 8 s, so about 18 s at most. |
| 2026-12-25 | Task | autobyteus-68, through the Project Task Manager | TODO. It is about applications stuck on "Opening…"; it does not mention this picker. |

## Existing Use Cases And Supported Product Paths

| UC ID | Current Path | Outcome | Evidence |
| --- | --- | --- | --- |
| UC-001, UC-002 | Configure -> choose a model -> Save -> back to the chat | The saved choice reaches new conversations only; the page does not say so after Save | C2 |
| UC-004 | Chat -> next message | Runs on the conversation's own model | C3 |
| UC-005 | Chat header -> pick -> Switch -> next message | Runs on the picked model, same conversation | C4 |
| UC-006 | New conversation | Runs on Configure's model | C5 |

An application may keep one conversation for good and start it when its chat is first opened. Configure then never reaches that conversation. This is why the user saw no effect.

## Runtime, Probe, Or Reproduction Findings

`probes/configure-existing-conversation.mjs`: a real built node, the web app, Chrome, an invented application ("Garden Notes") with the SDK's chat, and a scripted CLI with two models (A and B) of one runtime.

| Case | Scenario | Observation | Established |
| --- | --- | --- | --- |
| C1 | First message | Ran on A | Reproduced |
| C2 | Configure: choose B, Save | Before Save the "new work" note; after Save only "Saved." and "Reset to defaults" | Reproduced |
| C3 | Next message in the same conversation | No new launch, so still A; the header reads A, also after a page reload | Reproduced |
| C4 | Switch to B in the chat's header | The picker was ready after 402 ms; the next message was launched on B, in the same conversation | Reproduced |
| C5 | A new conversation | Launched on B: Configure's save works | Reproduced |
| C6 | One runtime's model list held back 6 s | The picker said "Looking for models that can run now…" for 12.5 s | Measured |

Evidence: `evidence/reproduction/` (`result.json`, with local paths replaced by `<test-data>`; `C2-before-save.png`, `C2-after-save.png`, `C4-chat.png`, `C6-picker-looking.png`). The C3 values are the header's text as read from the page; there is no picture of it. `result.json`'s `node` rows are null because the probe reads a wrong field; C5 proves the save.

Not covered: two different runtimes (844's own tests cover that switch), the phone, a real provider.

- Temporary diagnostics: `None` in product code.
- Reproduction for implementation to start from (needs `pnpm -C autobyteus-server-ts build` and `nuxt prepare`; the output folder must be new):

```bash
env -i PATH="$PATH" HOME=<empty-home> TMPDIR=<tmp> node tickets/in-progress/app-agent-model-change-86/probes/configure-existing-conversation.mjs --output-dir=<new-folder>
```

## Verdict

Which model runs, and what the chat and the run show, is right and intended. Configure's text misleads: that is the fault this ticket fixes.

## Structural And Payload Surface Inventory

- Payload: two catalog entries, `autobyteus-web/docs/applications.md`.
- Structural: two web components' templates. No API, stored data, security, concurrency or deployment surface.

## Persisted Data And State Facts

None affected.

## Product Design Request Context

Not stated; one sentence of text.

## Supplemental Artifact Inventory

| Path | Owner | Purpose | Status |
| --- | --- | --- | --- |
| `probes/configure-existing-conversation.mjs` | Solution Designer | Reproduction and AC-007 | Current |
| `evidence/reproduction/` | Solution Designer | Its base result | Current |

## Architecture Investigation Findings

- `ApplicationLaunchSetupPanel.vue:101-107` renders the note in each agent's or team's Save row, `:128` hands it to `ApplicationConfigurationSection.vue:51-57`, `:173-175` makes it. The panel is both the application page and the entered application's Configure (`presentation`).
- `MobileApplicationConfigure.vue:116` renders it in the one save bar for every change; `:176` is `dirty` for both kinds; `setup.configuration.dirty` is the Settings' own.
- Text: `autobyteus-web/localization/messages/{en,zh-CN}/applications.ts:86`.
- Tests that name the note: `MobileApplicationConfigure.spec.ts:177` and `:208` only, both with changed Settings. Nothing covers the desktop note.
- `autobyteus-web/docs/applications.md` describes the panel (from line 231) and the phone's Configure (from line 547) without the note.

## Notes For Architecture Design

None open.
