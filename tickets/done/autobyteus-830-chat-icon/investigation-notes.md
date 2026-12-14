# Investigation Notes: autobyteus-830

## Investigation Meta

- Task: autobyteus-830, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`. Requested by the Project Task Manager (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`) on the founder's word. The founder's go: "Yeah please listen to software engineering agentine to work on this immediately and this is very very simple tickets right not much stuff".
- Worktrees:
  - AutoByteus (SDK and ticket documents): `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-830-chat-icon`, branch `codex/autobyteus-830-chat-icon`, from `origin/personal` @ `cc354be40b`. Finalization target `personal`.
  - Lead Radar: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-830-lead-radar`, branch `codex/autobyteus-830-chat-icon`, from `origin/main` @ `245a813` (= tag `v1.2.0`). Repository `AutoByteus/autobyteus-lead-radar`. Finalization target `main`.
- Authorities read:
  - solution-designer `SKILL.md`, `requirements-engineering.md`, `design-principles.md`, `ticket-scope.md`, `handoff.md`;
  - AutoByteus `DESIGN.md` and `RELEASE.md` § Application SDK packages;
  - Lead Radar `DESIGN.md`.

## Initial Request And Clarifications

- The founder (voice, two phone screenshots `evidence/solution/founder-phone-*.jpg`):
  - make the "Chat with the agent" button a plain message icon, without the words;
  - remove the grey text at the top ("Runs on your own runtime · nothing is posted").
- PM: keep an accessible name and a visible working state. The chat hint "Ask about these leads, or ask for more" is cut off at the bottom: fix it if it is small. Decide design questions from the screenshots; build only, publish nothing.

## Source Log

| Date | Type | Source | Finding |
| --- | --- | --- | --- |
| 2026-12-13 | Code | `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat-view.ts:79-88` | The launcher is a button: the chat icon (or a spinner while working), a `<span>` with the text (`options.launcherLabel ?? "Chat with the agent"`, or "Agent working…" while working), and the unseen dot (`role="img" aria-label="New reply"`). It has no aria-label; its text is its name |
| 2026-12-13 | Code | `agent-chat-styles.ts:14-20, 111` | `.abc-launcher` is a pill: height 48 (phone 52), padding 0 18/16, a gap, 15 px text. The working state is a white pill with a border. `.abc-dot` is 9 px with `margin-left` |
| 2026-12-13 | Code | `agent-chat-styles.ts:93-95, 122`; `agent-chat-view.ts:133-156` | `.abc-input` is a one-row textarea, min-height 44, padding 11/14, 16 px on phones. It grows only on input (`input.style.height = scrollHeight`), so a placeholder that wraps to a second line is clipped |
| 2026-12-13 | Code | `agent-chat.ts:42` | `launcherLabel?: string` "Default 'Chat with the agent'" |
| 2026-12-13 | Code | Lead Radar `src/frontend/index.html:19` | `<span class="pill pill-muted">Runs on your own runtime · nothing is posted</span>` in `.topbar`, right of the brand (`justify-content: space-between`, `styles.css:21`) |
| 2026-12-13 | Code | Lead Radar `styles.css:177`; `tests/topbar-style.test.ts:15-17` | `.topbar .pill { white-space: normal }` at ≤560 px exists only for that pill (API-40). The test asserts it. `.pill-muted` is still used by lead kinds and "Edited" (`results-renderer.ts:71, 173`) |
| 2026-12-13 | Code | Lead Radar `src/frontend/app.ts:168-177` | `mountAgentChat({ placeholder: "Ask about these leads, or ask for more", launcherLabel: "Chat with the agent", … })`. The label equals the SDK default |
| 2026-12-13 | Code | search for `agent-chat` and `mountAgentChat` in the AutoByteus repo, the Proofline worktree and Lead Radar | Only Lead Radar mounts the chat panel. The SDK's own docs mention "a launcher" (`docs/custom-application-development.md:608`) |
| 2026-12-13 | Code | Lead Radar tests `e2e/lead-radar.ui.e2e.test.ts:699, 812, 830`; `e2e/lead-radar.phone.e2e.test.ts:126, 167` | Tests find the launcher by `data-testid="agent-chat-launcher"`, not by its words |
| 2026-12-13 | Doc | Lead Radar `README.md:16, 71` | The README names the button "**Chat with the agent**" |
| 2026-12-13 | Doc | `RELEASE.md:600-660` | The four SDK packages share one version and are published together. Their minimum AutoByteus is the earliest `v*` release containing the last SDK `src` change, so an SDK change ships after an AutoByteus release that carries it (`application-sdk:version` refuses otherwise) |
| 2026-12-13 | Command | `evidence/solution/hint-probe.mjs` (installed Chrome 158 via playwright-core; 260 px textarea, the SDK's input metrics) | Before: the placeholder wraps, and its second line is cut off (`hint-clipped-before.png`), as in the founder's screenshot. With `::placeholder { white-space: nowrap; overflow: hidden; text-overflow: ellipsis }`: one line, cut at the right edge without an ellipsis (`hint-one-line-after.png`). WebKit was not available here: not probed |

## Runtime, Probe, Or Reproduction Findings

| Method | Scenario | Observation | Established |
| --- | --- | --- | --- |
| `hint-probe.mjs` | A long placeholder in the SDK's one-row input | Clipped vertically before; one line after the rule | Reproduced (Chromium) |

## Supplemental Artifact Inventory

| Artifact | Owner | Purpose | Status |
| --- | --- | --- | --- |
| `evidence/solution/founder-phone-launcher.jpg`, `founder-phone-chat-open.jpg` | Founder (via PM) | The current look | Input |
| `evidence/solution/hint-probe.mjs`, `hint-*.png` | Solution Designer | Placeholder reproduction and check | Evidence |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Resolution |
| --- | --- | --- | --- |
| U-1 | Unknown | `::placeholder` `white-space: nowrap` in WebKit (iOS) | API/E2E checks it on an iPhone simulator or Safari where available. The shorter Lead Radar hint fits on its own either way (REQ-004) |
| R-1 | Risk | The founder sees nothing until four publications: an AutoByteus beta, SDK 0.4.2, Lead Radar 1.2.1 and the listing entry | Listed for the PM; nothing is published without the founder's word |
