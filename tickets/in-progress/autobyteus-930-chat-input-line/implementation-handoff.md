# Implementation Handoff — autobyteus-930: no line above the message input in the application chat panel

**Result of this round: `Design Impact` (DI-1). Not ready for API/E2E.**

## DI-1 — the designed fade also covers the list's scrollbar

- What: `.abc-log-wrap::after` spans the whole list area, scrollbar included. Where scrollbars take space (Windows, Linux, a Mac with a mouse), the bottom 16 px of the track and thumb are washed out, also at the end of the conversation. UC-001, desktop.
- Not seen by the design walk: its renders had hidden or overlay scrollbars.
- Evidence: `evidence/implementation/IMP-03-scrollbar.png` (left two "as designed", right two the alternative), `IMP-03-scrollbar.log`. Seen in Chromium with a styled 15 px scrollbar; not tried on Windows.
- Proposed change to the design's Intended Change (`IMP-04-alternative-fade.patch`, not applied):
  - replace the `.abc-log-wrap::after` rule with `.abc-log::after { content: ""; position: sticky; bottom: -16px; flex: none; height: 16px; margin: -12px -16px -16px; background: <same gradient>; pointer-events: none; }`, so the fade scrolls inside the list;
  - drop `.abc-jump { z-index: 1 }`: "Latest" follows the list in the DOM and paints above it.
  - The other four rules stay as designed.
- What the alternative shows: the scrollbar is intact; all 22 lines of the design's render script equal `proposal.log` (IMP-04); Firefox fades the same. Cost: the rule is tied to the list's `gap: 12px` and side padding as well as its bottom padding.
- Other choice: keep the design as it is and accept the washed-out scrollbar end.

## Upstream Artifact Package

- `requirements-doc.md` (Approved, SR-001), `investigation-notes.md`, `design-spec.md` (Ready), `solution-revision-record.md`, `handoff-implementation.md`, `follow-ups.md`, `evidence/design/`.
- Design review report and architecture review record: N/A — not selected. Triggering rework: N/A.

## Current Implementation Summary

- Cycle: Initial. Revision: `IR-001` (`implementation-revision-record.md`). Related: SR-001; ARCH-REV, CRR, API-REV, DR: N/A.
- Source commit `ed6a26bb67`: the design's six rules, as written, in `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat-styles.ts`.

## Routing Classification

- Task size `Small`, architectural risk `Low` (design spec, "Task Size And Architectural Risk"): `Confirmed`. DI-1 stays in the one stylesheet, so it changes neither.
- Selected route: `Solution Designer` (DI-1).
- Lightweight self-review for the direct route: not yet; after the design settles.
- New design impact or escalation trigger: DI-1. The design's escalation trigger (style rules alone are not enough) is not met.

## Reviewed Behavior Implementation Trace

| UC ID | Change | Path | Result |
| --- | --- | --- | --- |
| UC-001, UC-002 | No line idle or working; scrolled text fades | `mountAgentChat` → `ensureAgentChatStyles` → panel view | As designed on phone and desktop (IMP-02); DI-1 on desktops with space-taking scrollbars |
| UC-003 | Card and model list stay fully visible | `reveal` → `scrollIntoView`, `.abc-log` scroll padding | 15–16 px below them (IMP-02) |
| UC-004 | "Latest" sharp and tappable | `.abc-jump` | `latestClickable: true` (IMP-02) |

- Within the Scope Guardrail: `Yes`.

## Self-Check Of The Change

- Compatibility mechanisms: none. Legacy behavior retained: no. Dead code in the touched file: none (every styled class is used by the panel). Shared structures: not touched. Source file size: 8 lines added, 5 removed; well inside the limits.
- Persisted data: `Not Affected`.
- Task design health (`No Design Issue Found`, no refactor): matched. DI-1 is a rule's side effect, not a structure problem.

## Test Impact Plan

Written before the code change, from `TEST-CATALOG.md` at `22a0de4e75`.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `app-sdks` | The change is in `autobyteus-application-frontend-sdk` | — |
| `others` | Always run | — |

Unaffected areas: every other group. The change is style rules in the SDK chat panel's stylesheet; no script, contract, server, web or data change.

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| Nothing removed or renamed (no class, export or option) | — | — |
| `AGENT_CHAT_STYLES` and its classes, the panel's consumers | `grep -rn "abc-\|mountAgentChat\|agent-chat"` over tests, `applications/`, devkit, web, server and `test-support` | `agent-chat-controller.test.mjs` (class names; one stylesheet rule, `.abc-input::placeholder`); `autobyteus-web/tests/e2e/app-pages/application-voice-input-probe.mjs` (mounts the panel) |

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| Frontend SDK package tests and type tests | `app-sdks` | `Still Valid` | UC-001…UC-004 | The only asserted style rule is not touched |
| Backend SDK, contracts, devkit and application tests | `app-sdks` | `Still Valid`, not selected | — | They exercise none of the changed rules |
| `application-voice-input-probe.mjs` | `app-pages` (search hit) | `Still Valid`, not selected | — | It asserts voice state through the DOM, no geometry or looks; the fade sits on the message list and catches no pointer |
| The 33 files of the `others` folders | `others` | `Still Valid` | — | Always run |
| Design's render script, `evidence/design/render-chat.cjs` | — | `Still Valid` | AC-001…AC-004 | The check of the look. No stylesheet-text test added (design, Guidance) |

- Selected to run: IMP-01…IMP-04. The `others` folders are still to run.

## Checks Run

macOS 25.5.0 arm64, Node 22.23.1, pnpm 10.28.2. Evidence in `evidence/implementation/`.

| Check ID | Command Or Steps | Commit | Code It Exercises | Criteria | Result | Evidence | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `pnpm -C autobyteus-application-frontend-sdk test` | `ed6a26bb67` | Frontend SDK and its types | — | Pass | `IMP-01-sdk-test.log` | `# pass 78`, `# fail 0` |
| IMP-02 | `evidence/design/render-chat.cjs`, without `--proposal` | `ed6a26bb67` | Panel view and stylesheet | AC-001…AC-004 | Pass | `IMP-02-render.log` | 22 lines, equal to `proposal.log`. Before the change the same script equalled `base.log` |
| IMP-03 | `IMP-03-scrollbar.cjs`, as designed and with the alternative | `ed6a26bb67` | Fade beside a scrollbar | UC-001 | **Fail** as designed (DI-1) | `IMP-03-scrollbar.log`, `.png` | `"scrollbarWidth":15`; pale end of the bar in the left two crops |
| IMP-04 | Patch applied, design's render script, file restored | `ed6a26bb67` + patch | The alternative | AC-001…AC-004 | Pass | `IMP-04-alternative-render.log`, `.patch` | `22 of 22 lines equal` |

- Base merged this round: `No`.
- Not run, held until DI-1 is decided because the source may change: both typechecks, the `others` folders, `check:module-cycles --ticket`, `check:test-catalog`, licensing and artifact hygiene, the AC-005 pictures.

## Frontend Rendered-Result Check

- Surface: the SDK chat panel, rendered from this checkout with made-up messages (the design's script). References: `before-after-phone.png`.
- Looked at: phone 390×844 (idle, working, scrolled, at end, tall, empty, failed card, picker, model list, an app's own dark colours), desktop 1280×720, Chromium and WebKit; space-taking scrollbar in Chromium; Firefox at the list's end and scrolled.
- Found: DI-1. Everything else matches the approved "After" pictures. In the dark case the user bubbles are pale because the script sets only three of the colour variables; unchanged by this ticket.
- Unverified: a real Windows or Linux scrollbar, a real phone, Lead Radar itself.

## Environment Or Dependency Notes

- `pnpm install --offline --frozen-lockfile` in the worktree; untracked SDK `dist/` folders are build output, not committed.
- `v1.5.20` is on `origin` (commit `5d5d110536`), so the Task's merge condition is met. The branch is 2 commits behind `origin/personal`; neither touches an application SDK or application path.

## Downstream Coverage Hints / API And E2E Still Required

After DI-1 is settled.
