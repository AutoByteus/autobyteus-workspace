# Investigation Notes — autobyteus-863

## Investigation Meta

- Package identifier: `autobyteus-863-model-submenu`
- Request / ticket: autobyteus-863 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`)
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-863-model-submenu`
- Repository mode: `Git`
- Task worktree / branch: the root above, branch `codex/autobyteus-863-model-submenu`
- Resolved base remote / branch / revision: `origin/personal` at `d3474a7b99` (fetched 2026-12-16)
- Finalization target remote / branch: `origin/personal`
- Bootstrap result: worktree created with `git worktree add -b codex/autobyteus-863-model-submenu … origin/personal`
- Bootstrap blocker: None
- Current solution revision ID: `SR-001`
- Authorities read (2026-12-16): `references/requirements-engineering.md`, `references/ticket-scope.md`, `references/finding-the-cause.md`, `references/handoff.md`; design phase: `references/design-principles.md`, `references/project-documents.md`, `DESIGN.md`, `TESTING.md` (sections on web/browser probes), `autobyteus-web/AGENTS.md`
- Investigation status: Complete

## Initial Request And Clarifications

- Original request: Task autobyteus-863 (see requirements-doc Problem). Founder's screenshot attached to the Task.
- Clarifications received: 2026-12-16, the user in the Solution Designer's conversation: "please write the release for this ticket. We need to do release write the release in the requirement". This replaces the Task's "No release" (SR-002, REQ-005). Release facts read that day: RELEASE.md "Release Decision" (no release is the default; the user chooses beta or stable). The last tags are `v1.5.17`, then `v1.5.18-beta.1…4`. `python3 scripts/release_versions.py next-beta` gives `1.5.18-beta.5`.
- User-supplied facts and constraints: coordinate with autobyteus-729 first; one fix only; follow project rules; no release; no pausing other teams.
- Initial ambiguity: whether 729's fix covers this surface (it does, see C-3) and whether it is delivered (it is not, C-4).

## Product And Domain Understanding

- Product area: desktop workspace, saved run settings panel (`RunConfigPanel`, titled "Agent Configuration" / "Team Configuration").
- Relevant terminology: runtime (agent runtime such as Codex App Server), drill-in (models open in place in the same menu, with a "‹ runtime" back row), flyout/side submenu.

## Source Log

| Date | Type | Source | Why | Finding | Follow-Up |
| --- | --- | --- | --- | --- | --- |
| 2026-12-16 | User | Founder screenshot (Task context file) | The bug | Main menu below the model chip, left-aligned; the Codex App Server submenu sits left of the menu and is cut at the center panel's left edge ("ult reasoning: …"); Runs panel covers the rest | — |
| 2026-12-16 | Code | `autobyteus-web/components/workspace/config/RunConfigPanel.vue` → `ExistingRunConfigEditor.vue` → `run-settings/ExistingRunSettings.vue` → `RunSubjectCard.vue` / root `RunSettingsCard` | Trace the surface | The panel renders `RunSettingsCard` for the selected member (subject card) or the root | — |
| 2026-12-16 | Code | `run-settings/RunSettingsCard.vue:47-60` | How the menu is configured | `ChatModelMenu … placement="auto" :align="nested ? 'right' : 'left'" :drill-in="nested \|\| !!catalog"`; a subject or root card is not nested and has no catalog → side flyout | C-1 |
| 2026-12-16 | Code | `chat/ChatModelMenu.vue` `openSubmenu` (≈ lines 380-405 at d3474a7b99) | Why it clips | `flyoutSide = rect.right + 290 > boundaryRight ? 'left' : 'right'`. Only the right side is measured against the nearest scrolling ancestor; flipping left has no room check. The flyout is `absolute right-full`, a child of the menu, so the scrolling ancestor clips it | C-2 |
| 2026-12-16 | Code | `composables/popover/useMenuInBoundary.ts` | Does the in-place menu stay visible | Shifts and narrows the main menu to stay inside the nearest scrolling ancestor (8px margin); applies whenever the menu is not a bottom sheet | Drill-in content lives in the main menu, so it is kept inside too |
| 2026-12-16 | Code | `composables/popover/useAnchoredPopover.ts:45-48` | Narrow widths | Below 640px window width: bottom sheet + drill-in (UC-004) | — |
| 2026-12-16 | Doc | 729 `requirements-doc.md` REQ-015/AC-023; `design-spec.md` file mapping row `RunSettingsCard.vue` | Coordination | 729 designs exactly this fix: "the model menu always drills in within Settings (DC-08, REQ-015)", changing the `nested \|\| !!catalog` condition | C-3 |
| 2026-12-16 | Command | `git -C …/team-member-stop-729 log --oneline -15`; `handoff-architecture-review-sr005.md` | Is it delivered | Branch `codex/autobyteus-729-team-member-stop` at e852383e95: design docs only (SR-005, in architecture re-review), Large/High; no implementation, not pushed | C-4 |
| 2026-12-16 | Doc | `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/team-member-stop-729/ui-ux-spec.md` (DC-08, VIS-017, VIS-018) | Normative look | "DC-08: in Settings, the model menu opens a runtime's models in place (‹ back), not as a side flyout. The flyout could open under the left runs panel." Approved 2026-12-15 | — |
| 2026-12-16 | Tool | `send_message_to` 729 designer run `solution_designer_da498f6a0fcf439e979dd983bf452bb4` | Agree ownership | Refused: run not active. PTM informed instead (DEC-002) | — |
| 2026-12-16 | Code | `git grep` users of `RunSettingsCard` / `ChatModelMenu` | Blast radius | RunSettingsCard: ExistingRunSettings (root), RunSubjectCard, RunMemberRow (nested), OrgLaunchPage, Application{Agent,Team}LaunchProfileEditor, DelegationLaunchRow, TurnFailureSwitchPicker (catalog). ChatModelMenu direct: ChatNewSurface, ModelRoutingSetup | UC-003, UC-006 |
| 2026-12-16 | Code | `grep chat-model-submenu\|drill` in web unit tests and `tests/e2e` | Stale tests | No unit test asserts a flyout from the settings card. `tests/e2e/collaboration/delegated-launch-defaults-probe.mjs:331-332` hovers then clicks if the list is not visible (works with drill-in). `tests/e2e/composer/chat-composer-menus-open-upward-probe.mjs` is the composer (unchanged) | — |
| 2026-12-16 | Doc | `autobyteus-web/docs/chat.md:280-310`, `docs/settings.md:1138-1142` | Docs to sync | chat.md describes the composer's flyout (unchanged). settings.md's "Settings card" paragraph does not say how a runtime's models open; one sentence to add | Design |

## Existing Use Cases And Supported Product Paths

| UC ID | Kind | Trigger | Current Path | Current Outcome | Evidence | Confidence |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | Stopped member selected; Agent Configuration; model menu; runtime | Menu below chip, side flyout flips left, clipped | Models unreadable/unselectable | Screenshot (Reproduced by the founder); code read C-1, C-2 | High |
| UC-002 | User | Back/dismiss | Flyout closes on ←; Escape/outside close | Works | Code read | High |
| UC-003 | User | Other card surfaces | Flyout (same code) | Clips whenever the card sits near a panel edge with no room on the right | Code read | Medium (not reproduced per surface) |
| UC-004 | User | <640px | Sheet + drill-in | Works | ChatModelMenu.spec AC-005 | High |
| UC-005 | User | Locked runtime | One list, no flyout | Works | Code read | High |
| UC-006 | User | Composer, Model Routing | Flyout | Unchanged | Code read | High |

## Relevant Codebase And Technical Facts

| Path | Current Behavior | Requirement Implication | Design Implication |
| --- | --- | --- | --- |
| C-1 `RunSettingsCard.vue:59` | `:drill-in="nested \|\| !!catalog"` | The card decides flyout vs in place | Pass `drill-in` always |
| C-2 `ChatModelMenu.vue` `openSubmenu` | Left flip without room check | Root cause of clipping on any surface | Not changed here (FU-001) |
| C-3 729 REQ-015 | Same fix designed | One fix | 863 delivers it (DEC-002) |
| C-4 729 status | Not implemented | 863 is not covered by a delivered change | — |

## Structural And Payload Surface Inventory

- Payload or content surfaces: none.
- Structural surfaces: one Vue component prop binding. No API, persistence, security, concurrency or deployment impact (all confirmed absent).

## Runtime, Probe, Or Reproduction Findings

| Method | Scenario | Observation | Established | Implication | Evidence |
| --- | --- | --- | --- | --- | --- |
| Founder screenshot | UC-001 at about 1512px wide, Runs + Activity open | Submenu clipped under Runs | Reproduced (by the founder) | REQ-001/002 | Task context file |
| Code read | Why it flips and clips | C-2 | Read | Root cause | above |

- Temporary diagnostics: None.
- Reproduction for implementation to start from: none committed. The browser probe of AC-002 is the reproduction (it fails on the base: the submenu's left edge is less than the center panel's left edge). Implementation adds it.

## Stakeholder And User Evidence

| Source | Need | Strength | Implication | Open Question |
| --- | --- | --- | --- | --- |
| Founder (via PTM) | Read and pick any model without collapsing panels, also narrower | Direct report + screenshot | REQ-001…003 | None |

## External Contracts, Standards, And Dependencies

None beyond the Product DC-08 spec.

## Persisted Data And State Facts

Not affected.

## Product Design Request Context

- Product Design request in the current input: `Not stated`. The existing approved Product design DC-08 (729) applies.

## Product Design Findings

- Package: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/team-member-stop-729/`; spec `ui-ux-spec.md`; VIS-017, VIS-018; confirmation: ui-ux-spec line 11 (2026-12-15).

## Supplemental Artifact Inventory

| Artifact Path | Owner | Purpose | Scope | Related IDs | Status | Approval |
| --- | --- | --- | --- | --- | --- | --- |
| Founder screenshot (Task context) | Founder | Bug evidence | UC-001 | AC-002 | Evidence | N/A |
| 729 ui-ux-spec DC-08, VIS-017/018 | Product Team | Normative look | REQ-001 | AC-001 | Approved | Founder's name, 2026-12-15 |
| `follow-ups.md` | Solution Designer | FU-001 | — | DEC-003 | Open | N/A |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Why | Resolution / Owner | Status |
| --- | --- | --- | --- | --- | --- |
| R-1 | Risk | 729's branch re-applies the same edit or keeps a test that conflicts | Duplicate edits | DEC-002; PTM to note on 729; the change is one line, a rebase conflict is trivial | Open |
| ASM-001 | Assumption | DC-08 fits the card's other surfaces | Consistency | Probe screenshot of one other surface | Open |

## Architecture Investigation Findings

- Entry path: `WorkspaceAdaptiveLayout` → `RunConfigPanel` → `ExistingRunConfigEditor` → `ExistingRunSettings` → (`RunSubjectCard` →) `RunSettingsCard` → `ChatModelMenu`.
- Owner of "flyout or in place": `ChatModelMenu` exposes `drillIn`; each caller decides. The settings card is the right owner of the Settings choice (DC-08 is about Settings).
- `drillIn` prop stays meaningful: the card always passes it; the composer and Model Routing do not.
- `nested` stays used by the card for `align` (lines 53, 92, 156).

## Requirement Implications

The fix is the Settings card's choice, not a new menu behavior; REQ-001…REQ-004 follow.

## Notes For Architecture Design

UC-001…UC-003 map to the single binding in `RunSettingsCard.vue`; verification needs a unit test and a browser probe in the reported layout.
