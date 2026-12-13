# Requirements — Settings shows the current model after a switch; the switch form offers what Settings offers (autobyteus-820)

## Document status
- Status: **Approved** · SR-003 · 2026-12-13
- Package: `autobyteus-820-settings-after-switch` · Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, Task autobyteus-820
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the founder
- Requirements owner: Solution Designer
- Approved by and reference:
  - The Task's direction: "fix it now".
  - The founder, in this conversation (2026-12-13), on the switch form and the wider scope:
    - "why there is no model configuration selection in the switch form … it should show me thinking if and either fast or not. basically just the same configuration when we see in the setting place";
    - "the switch model does not have the same look and feel like our setting area";
    - "of course, no need to ask project task manager, you are solution designer lets go with your reasonable solution design";
    - "this tickets needs new release thanks. if you think requirement is clear. then lets go".
  - The rest was decided by the Solution Designer within that direction, with the founder informed.
- Approved baseline: this document at SR-002.
- Behavior-defining supplement: the Product-owned UI/UX specification `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/switch-model-settings-820/ui-ux-spec.md` (Approved; approval reference: the Solution Designer's round-2 approval in the founder's name under DEC-007). Its final visual references are in `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/switch-model-settings-820/visual-references/` (VIS-001..016). Design repo `autobyteus-web-design`, ticket switch-model-settings-820, approved revision 262c1cb8, integrated at bb5492ab. Every visible detail in those references is normative except what the spec's mock boundaries name as fixture values.
- Workspace:
  - worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-820-settings-after-switch`;
  - branch `codex/autobyteus-820-settings-after-switch`;
  - base `origin/personal` at 631ac539d6;
  - finalization target `personal`, then a beta release (REQ-009).
- Evidence IDs (E*) are in [investigation-notes.md](investigation-notes.md). The founder's screenshots are in `evidence/founder-7-conversation.png`, `founder-8-settings.png` and `founder-9-switch-form.png`.

## Problem and desired outcome
- **Problem 1 (the Task).** After a run's runtime and model are switched, its Settings can still show the old runtime and model.
  - The founder's Settings screenshot shows a running implementation engineer of a delegated software engineering team. Its card says "claude-opus-5-5 Claude Agent SDK", "Team default" and the delegated-copy lock line.
  - His conversation screenshot shows an implementation engineer that switched from Claude Agent SDK (opus) to Codex App Server (gpt-6.3-astra).
  - The two screenshots are of members of two different team runs (the left tree shows "Release the new homepag…" and "Installed apps must surviv…"), so the second may never have switched.
  - The code shows a real defect either way (E3–E6): the Settings card of a delegated run reads its launch from the delegating run's tree. A runtime switch never tells that tree that the row changed, so the card keeps the old launch until something else changes the tree.
  - Separately, a Settings view that is open during a switch never re-reads the run.
- **Problem 2 (the founder, in this conversation).** The failed turn's "Switch model" form (autobyteus-83) offers only a runtime and a model:
  - It reuses the chat box's model menu, not Settings' model area, so it looks and behaves differently.
  - It offers no thinking level, no fast mode and no other model setting.
  - The server's switch request carries no settings, so the switched run starts on the model's default settings (E7, E8).
- **Desired outcome.**
  - After any kind of runtime or model switch, every Settings view shows the run's current runtime, model and settings, at once and after a reload or app restart, on desktop and phone.
  - The switch form offers the same model choice as Settings, with the same rows, look and behavior (the model, then that model's settings), and the switch applies the chosen settings.
- **Success.** The founder switches a run, from the failed-turn card or automatically at a usage limit, and its Settings, open or opened later, desktop or phone, shows the new runtime, model and settings. Choosing "Switch model" shows Settings' own Model and settings rows.

## Use cases
| UC | Kind | Actor and trigger | Steps → outcome | Errors / refusals | Status | Current behavior (evidence) | Desired behavior | Validity |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | A turn fails; the user clicks "Switch model" on the failed turn's card, picks a model and its settings, and clicks "Switch and continue". This works for any run kind: standalone, Team member, a delegated agent or a delegated Team copy's member, Org unit; live or stopped. | The run switches to the picked runtime, model and settings and continues; the "Agent runtime changed" row shows. Settings (desktop and phone) shows the new runtime, model and settings, with their source. | As today (autobyteus-83): already switched, switch refused with the node's reason, switched but not continued. A setting value the model refuses is refused before anything changes. | Changed | Settings of a delegated run keeps the old launch (E3–E6). The switch sends no settings (E7). | Settings shows the current launch. The switch carries the chosen settings. | Normal (autobyteus-83 UC-013) |
| UC-002 | System | A run reaches a usage limit; the automatic switch (autobyteus-646/675, while Model Routing is on) moves it to another runtime. | As today; then Settings shows the new runtime and model. | As today. | Changed | Same stale Settings for a delegated run (E5, E6). | Settings shows the current launch. | Normal (646 R-1, R-11) |
| UC-003 | User | Settings is open on a run (desktop or phone) while that run is switched by UC-001 or UC-002. | Settings updates to the new runtime, model and settings without the user reloading. Unsaved edits are not silently replaced; Settings says the run changed and offers Refresh, as it does for other changes it cannot merge. | — | Changed | An open Settings view never re-reads the run on a switch (E4). | Settings updates, or asks to refresh when edits are pending. | Normal |
| UC-004 | User | After a switch, the user reloads the page or restarts the app and opens Settings. | Settings shows the run's current launch, as the server holds it. | — | Changed | For a delegated run, the tree row may still be stale until the tree changes for another reason (E5, E6). | Current launch. | Normal |
| UC-005 | User | The user opens "Switch model" on a failed turn's card. | The form shows Settings' own Model row (runtime, then model; only models that can run now, as today) and, for the chosen model, Settings' own settings rows, with the model's defaults preselected. Examples: Thinking or reasoning effort, Fast or service tier, any other setting in the model's schema. It looks and behaves like Settings' model area. The suggestion is still listed first and preselected (autobyteus-83 REQ-010). | "No other model can run now" as today. | Changed | Only the chat box's model menu; no settings rows; a different look (E7, E8). | Settings' model and settings rows. | Normal (founder 2026-12-13) |
| UC-006 | User | A running run's Settings, after a switch. | The card shows the run's current runtime and model; the lock line describes the current run and never names the old runtime or model. | — | Changed | The lock line is generic, but the values beside it may be the old ones (E3). | Current values beside the lock line. | Normal |
| UC-007 | User | A stopped run's Settings Save of another runtime or model. | Settings and the left tree show the saved launch. | As today. | Passing through | Already tells the tree (`launchSaved`, E6). | Same as current. | Normal |
| UC-008 | User | A run that was never switched. | Settings shows its launch as today. | — | Passing through | — | Same as current. | Normal |

### Rejected or unclear scenarios
| Scenario | Validity | Why not a use case | Evidence |
| --- | --- | --- | --- |
| Listing blocked or used-up models in the switch form | Technically Possible but Unsupported | autobyteus-83 RI-1 (the founder's decision): the form lists only models that can run now. Kept. | 83 requirements REQ-009 |
| An agent switching a delegated run's runtime | Unsupported here | autobyteus-815 (FU-003 of 778). | Task |
| A one-click switch at a usage limit | Unsupported here | autobyteus-771. | Task |

## Scope guardrail
- **In scope:** UC-001..006.
- **Out of scope:**
  - Model Routing's policy and its choice of model for an automatic switch (an automatic switch keeps the model's default settings, as today).
  - Which models the switch form lists (only those that can run now, autobyteus-83 RI-1).
  - Settings' editing rules (a running run's model stays locked; Stop, then Save).
  - autobyteus-815, 771 and 777.
  - Changing the founder's running app, nodes or data.
- **Non-goals:** a redesign of Settings; new settings kinds.
- **Preserved:** UC-007, UC-008. autobyteus-83's switch outcomes and texts (already switched, refused, switched but not continued), the suggestion, and "Continue" stay as they are. The delegation launch list (778) stays as it is.
- **Prerequisites:** none.
- **Review authority:** the founder, for product direction; the Solution Designer for requirements.

## Requirements
| ID | Requirement | UC | Basis |
| --- | --- | --- | --- |
| REQ-001 | After every in-place runtime or model switch, the server tells every holder of the run's launch that it changed, exactly as a Settings Save does today. This covers the failed-turn switch (UC-001) and the automatic usage-limit switch (UC-002), for a standalone run, a Team member, a delegated agent, a delegated Team copy's member and an Org unit. "Every holder" means the run's own view and each run tree that shows its row, whether open or listed. | 001, 002, 004 | Task; E5, E6 |
| REQ-002 | Every Settings view (desktop panel, phone Configure) shows the run's current runtime, model and model settings, and their source, as the server holds them now. This covers both kinds of run: one read from its own run's settings and a delegated run read from its tree row. | 001–004, 006 | Task |
| REQ-003 | An open Settings view follows a switch of its run without a manual reload. When the view has no unsaved edits, it shows the new values. When it has unsaved edits, it keeps them and says the run changed, with Refresh (the existing refresh-required note). | 003 | Task "right away" |
| REQ-004 | The "Switch model" form uses Settings' own model and settings controls: the Model row, then the rows of the chosen model's settings, and no Workspace or Tool approval rows (a switch keeps the run's workspace and approval; the founder confirmed this 2026-12-13), with the same look, labels, order and behavior. The model's defaults are preselected, and changing the model resets its settings to that model's defaults, as Settings does. Only models that can run now are listed, and the suggestion is first and preselected (autobyteus-83, unchanged). | 005 | Founder 2026-12-13 |
| REQ-005 | "Switch and continue" applies the chosen settings with the runtime and model. The new turn runs on them, the stored launch records them, and Settings shows them. A settings value the model does not accept is refused before anything changes, in the node's words. | 001, 005 | Founder 2026-12-13 |
| REQ-006 | The settings an automatic usage-limit switch uses stay as they are today (the model's defaults). Settings shows whatever was applied. | 002 | Scope |
| REQ-010 | After a switch, a delegated run's Settings shows the source the server recorded for the switch (DEC-006), never the source from before it, and never a "View decision" that leads to a decision the switch did not make. | 001, 002 | DEC-006 |
| REQ-007 | A running run's Settings never shows a runtime or model the run no longer uses. The lock line describes the run as it is now. | 006 | Task "lock line" |
| REQ-008 | Tests that would have caught both problems are added, per TESTING.md: unit and spec tests where they fit, and a browser probe on an isolated node through a real in-place switch. The switch runs on scripted runtimes or test-vault models, with no real key read from files or the environment. The probe checks: Settings open during the switch; Settings opened after it; reload; phone Configure; a delegated Team copy's member; a standalone run; a root Team member; and the switch form's settings rows with the switched run's applied settings. | all | Task |
| REQ-009 | After the change is merged into personal, it is released as a beta (`vX.Y.Z-beta.N`, the next unused number), following RELEASE.md's checks. The release notes describe the fix and the switch form's settings. | — | Founder 2026-12-13 (DEC-003) |

## Acceptance criteria
| ID | REQ | UC | Observable outcome | Verification intent |
| --- | --- | --- | --- | --- |
| AC-001 | 001, 002 | 001 | A delegated Team copy's member fails a turn, and the user switches it from the card to another runtime and model. Without a reload, the member's Settings (desktop and phone) shows the new runtime and model and the source of an in-place switch. The left tree's row agrees. | Isolated node, scripted runtimes, browser probe (desktop and phone width). |
| AC-002 | 001, 002 | 001 | The same as AC-001 for a standalone run, a root Team member and a delegated agent. | As AC-001. |
| AC-003 | 001, 002 | 002 | An automatic usage-limit switch (scripted usage limit, Model Routing on) of a delegated Team copy's member: its Settings shows the new launch at once. | Scripted runtime that reports a usage limit; scripted router. |
| AC-004 | 003 | 003 | Settings is open on the member during the switch. With no edits, it shows the new values. With an unsaved edit, the edit stays, the refresh-required note shows, and Refresh shows the new values. | Browser probe. |
| AC-005 | 002 | 004 | After AC-001, a reload and an app restart: Settings shows the new launch. | Browser probe; restart of the isolated server. |
| AC-006 | 004 | 005 | "Switch model" shows Settings' Model row and, for the chosen model, its settings rows. The rows are the same components, labels and look as Settings (visual comparison of both on the same model), with the defaults preselected. Picking another model resets them. Only models that can run now are listed, with the suggestion first. | Spec tests plus screenshots on desktop and phone width. |
| AC-007 | 005 | 001, 005 | The user switches with a non-default setting (for example reasoning effort high on a Codex-shaped scripted model). The new turn's launch has that setting, and Settings shows it. An invalid value is refused before any change, with the node's text. | Scripted runtime records its launch arguments; browser probe. |
| AC-008 | 007 | 006 | After AC-001 on a running member, the card's values are the new runtime and model, and the lock line names no old value. | Browser probe screenshot. |
| AC-009 | — | 007, 008 | A stopped run's Settings Save and an unswitched run's Settings behave as before. autobyteus-83's switch outcomes and texts are unchanged. | Existing suites. |
| AC-010 | 009 | — | A beta tag `vX.Y.Z-beta.N` exists on the merged personal state, published as RELEASE.md says, after RELEASE.md's pre-tag checks; the notes mention the fix. | Delivery's release report. |

## Quality and continuity
- No stored data is migrated. The switch's wire request gains one optional field (the settings). A switch sent without it behaves as today.
- No real provider key is read from files or the environment, and nothing secret is printed. Tests run on an isolated node with test data, never the founder's running app, nodes or data. Heavy runs follow TESTING.md's Machine load rule.

## Decisions
| ID | Question → decision and reasoning | Owner · state |
| --- | --- | --- |
| DEC-001 | Include the switch form in this ticket? → Yes. Both problems are one rule ("what a switch picks is what Settings shows, and both pick it the same way"), and the fix to Settings must show the settings the switch applies. | Founder · decided ("of course … lets go") |
| DEC-002 | The Task says to stop and tell the PM if a contract change is needed. → The switch request gains an optional settings field. The founder said not to ask the PM. | Founder · decided |
| DEC-003 | Release? → Yes, as a beta (the next unused `vX.Y.Z-beta.N`), as for autobyteus-778. A stable release stays the founder's call. | Founder · decided ("this tickets needs new release"); kind beta by the Solution Designer, founder informed |
| DEC-004 | Settings with unsaved edits during a switch? → Keep the edits and show the existing refresh-required note. Silently replacing a person's edits loses work; ignoring the switch shows stale values. | Solution Designer · decided |
| DEC-005 | Settings an automatic switch applies? → The model's defaults, as today. Choosing them is Model Routing policy, outside this ticket. | Solution Designer · decided |
| DEC-006 | What source does Settings show after a switch (asked by the Product UI/UX Designer)? → **No new source kind.** The server already records it, so no data change is needed. A person's Switch and continue records `settings`, the person's own choice, like a Settings Save. Today it is shown with no origin text (autobyteus-461 V-11). An automatic switch records `model_router` with the switch's reason and task kind "runtime switch", or `agent_history` / `node_fallback` when the router did not choose. The decision log has no record of a switch, so a switch's source never offers "View decision", which would open the delegation's old decision. Runs that show no source line today (standalone, root Team member) show none after a switch. The wording of a `settings` line, if any, is the Product design's, and holds for a Save and a switch alike. | Solution Designer · decided (E12) |
| DEC-007 | Product design approval? → Round 1 (design revision 7c801595): the founder said "it's much better now" and asked for Cancel on the left and "Switch and continue" on the right. The button keeps its label, on the Solution Designer's recommendation, since "Save" would hide that the turn continues. For round 2, the founder delegated approval: "afterwards you will check the logic and the consistencies if everything working, it's one automatic approve". The Solution Designer approves round 2 after checking that his change is in, the logic, and consistency with these requirements. | Founder · delegated to the Solution Designer (2026-12-13) |
| DEC-008 | Product amendment to the spec (architecture review AR-001): the note when a switched agent has unsaved edits. → A standalone agent run: "This run now uses {{model}} ({{runtime}})." A Team or Org run always names the agent: "{{name}} now uses {{model}} ({{runtime}})." (zh-CN "{{name}} 现在使用 {{model}}（{{runtime}}）。"). Several agents: one line each, the agent on screen first, then member-tree order, with one Refresh (desktop: after the last line; phone: stacked lines in the amber row, Refresh beside the first). A line only for an agent whose launch changed and that has unsaved edits. | Product UI/UX Designer · confirmed 2026-12-13; recorded by the Solution Designer |
| DEC-009 | Evidence decision (API/E2E, 2026-12-13): the host load is above TESTING.md's 20 (54–58 on its checks), and REQ-008 / AC-001..009 need heavy runs. Those are the real UI probes (desktop and full phone), E2E, Nuxt, integration, both typecheck wrappers, contract dist and the fresh ARM64 build. → **This host. Narrower checks first. When no other work is left on this ticket, the heavy runs start anyway, even above 20:** one at a time, with capped workers (`--maxWorkers=2` web, `--maxWorkers=4` server), the 1-minute load read just before each and recorded in the evidence header and the report, never a waiting loop. None is waived. Basis: the founder's word on 2026-12-12 (autobyteus-808, recorded in the implementation engineer's memory `machine-load-and-test-runs.md`): "the Mac has enough memory, a waiting stop is not needed"; his word overrides a handoff's load bound. His reason is general, so it applies here as it did to autobyteus-778 (DEC-011 there). No other environment is known, and none is invented. | Solution Designer · decided (no credentials, privileges, release or money involved) |
| DEC-010 | Test scope (the founder to API/E2E, 2026-12-13): "don't blindly Test everything let's use the impact based testing approach because you already tested quite a lot of stuff". → **Impact-based for this ticket, replacing DEC-009's whole-suite list.** There are no full E2E, integration, Nuxt or phone suites for unrelated cases; the recorded scoped and full IMP checks are reused. Still run, all of them:<br>• the targeted cases for switching, the change report, Settings following a switch, unsaved edits and restore;<br>• the real UI on desktop and on the production phone build;<br>• the type gates;<br>• the contract dist check;<br>• the fresh-start desktop build, which TESTING.md requires because the contract packages are build inputs.<br>The feature's acceptance criteria are not waived. Review and delivery follow the same scope. DEC-009's load rule still applies to whatever runs. | Founder · decided (his words to API/E2E); recorded by the Solution Designer |
