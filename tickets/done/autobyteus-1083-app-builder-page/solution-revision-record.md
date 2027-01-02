# Solution Revision Record

| ID | Phase | Trigger | Prior | Current | Affected | Result |
| --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | The user wants the page now (2027-01-01); brief to the Product Team | N/A | Draft | UC-001 to UC-010, REQ-001 to REQ-010, DEC-001 to DEC-005 | First baseline for the Product Team; DEC-004 needs the user |
| SR-002 | Requirements | Design review rounds 1 to 7 | Draft | Draft | UC-011, UC-012, REQ-011, REQ-012 | Product Team corrected the design |
| SR-003 | Requirements | The user's approval, 2027-01-02 | Draft | Approved | UC-001 to UC-015, REQ-001 to REQ-017, AC-001 to AC-020, DEC-001 to DEC-014 | Basis of the design |
| SR-004 | Design | SR-003; the integrated design `5abfcb0d` | None | Ready | UC-001 to UC-015 | `design-spec.md`; Large, High; to architecture review |
| SR-005 | Design | ARCH-REV-001, Fail: DR-001 to DR-004 | Ready | Ready | UC-003, UC-005, UC-009 to UC-011, UC-013 | Findings accepted and resolved; round 2 of the review |
| SR-006 | Mixed | The user tried the design, 2027-01-02 | Approved, Ready | Approved, Ready | UC-005, UC-009, UC-013; REQ-018, REQ-019; AC-021 to AC-024; DEC-015, DEC-016 | Rows don't slide; a click on the row unfolds. Implementation paused until this is reviewed |
| SR-007 | Design | ARCH-REV-003, Fail: DR-006 | Ready | Ready | UC-005, UC-009, UC-013; AC-021 | The rule tells folding from finishing; DR-003 and DR-005 worded |
| SR-008 | Requirements | The user on the word Continue, 2027-01-02 | Approved | Approved | REQ-002, DEC-007 | Improve instead of Continue: two texts in two languages; no design change, no new review |
| SR-009 | Design | Two questions of the implementation engineer, 2027-01-02 | Ready | Ready | UC-005, UC-009, UC-013; AC-021, AC-023 | Fold rule: deeper than N; `BuilderWorkRows` may close the menu |
| SR-010 | Design | CRR-004: CR-008, CR-009; question of the implementation engineer, 2027-01-02 | Ready | Ready | UC-004, UC-008, UC-010, UC-014; AC-014 to AC-016 | A refused app's page names it and says why; the open Applications page follows with all its lists |

## SR-001: first baseline

- Classification: Initial Baseline. Intended behavior is not approved yet; no design exists.
- Product design requested on 2027-01-01 from `product_team_2580114e5a9d47c7808a740106660ce0`.
- Next: check the returned design against this document, Agent Builder and Applications, complete the acceptance criteria, then ask the
  user for his approval of design and requirements together.

## The user's word on the review, 2027-01-01

"when the product team finished the design ... you review the correctness and logic, the cleanliness of the UI. ... if you have
feedback you send to it, until your review finished, I will check out."

So: the Solution Designer reviews every round and sends corrections to the Product Team; the user sees the design only after that
review has passed. Shown to him before: a text sketch of the page (sibling of Agent Builder, his apps at the right, one line per app).

## SR-002: design review, round 1, 2027-01-01

- Classification: Refinement before approval. Evidence: `design-review-1.md`, `collaboration_model.md` CM-13,
  `standalone_agent_run_root.md` (a delegated run is a run of its own), `run_history.md` line 640.
- New behavior for the requirements: a wish for an app with open work goes into the conversation that handed the work out; deleting
  that conversation also stops the team; the state "Next" is dropped.
- For the Agent Package Creator team, later: one sentence for the app link, and what to do when a team was stopped and the earlier
  conversation is gone.

## SR-003: requirements approved, 2027-01-02

- The user: "Yeah. Okay, go ahead. Then you just want to prove it from my side as well." He approved the page, apps opening directly for
  every app (DEC-004), and a beta release first (DEC-011). A stable release needs his word.
- Decided by the Solution Designer within that direction: DEC-009, DEC-010, DEC-012 to DEC-014 and the acceptance criteria.

## SR-004: technical design, 2027-01-02

- New: `design-spec.md`. Requirements unchanged. Classification: Large, High risk; its evidence and trigger stand there.
- Changed on the way: an app and its Project are matched by equal folders, not "lies inside"; the event comes from the catalog's commit, not
  from the package commands; refused apps carry the folder too. Each was found by the contract check or the design walk.
- Product Team's result received and checked: design unchanged since the approved commit, integrated in `personal` at `5abfcb0d`, its worktrees
  removed. Its open points: equal short ids and links on the phone are answered in the design, FU-001 stays a follow-up.
- Remaining: independent architecture review.

## SR-005: after the architecture review, round 1, 2027-01-02

- Trigger: `design-review-report.md`, ARCH-REV-001, `Design Impact`. Each finding passed the reality check: a narrow window, a folded menu and a
  phone that never opened Applications are ordinary use; the circles are a matter of structure.
- DR-001: new section "Who Reads And Holds The Data"; DS-001b, 002, 003, 005; `retain()` and `readOpenConversation()`. Stricter than asked: sending
  always decides on a fresh read of the app's Tasks. Found on the way: with the menu folded from the start nobody read the run history either.
- DR-002: `builderConversationStatus` stands in `stores/`; `buildersOf(page, definitions)` is one pure function and the page table imports no store.
- DR-003: one rule for an app's open conversation, owned by `builtAppsStore`.
- DR-004: the three documents are in the Change Scope. Residual risks 1, 2 and 5 are in the Guidance. The reason in DS-006 is corrected.
- Requirements, approval, data contract and classification (Large, High): unchanged.

## Review passed and companion work started, 2027-01-02

- ARCH-REV-002 on SR-005: Pass, 9.9. The package is with `/implementation_engineer`. Two Low findings went along: DR-003 (the part handed out last is
  the open part with a worker and the highest Task key) and DR-005 (three edges missing in the Dependency Rules table). No new solution round.
- The App Builder's text and avatar are with the Agent Package Creator team (`agent_package_creator_team_0b0ec39b889649778882acad437a7731`,
  coordinator `agent_package_creator_96444350bf0c4147aeaf1952be95567d`): app link, `[App]` note, an open part whose conversation is gone, avatar.
  Its pull request in `autobyteus-agents` is merged together with the page, not before; the real-app check uses its branch.
- The user, 2027-01-02: "maybe this is a place the request user action ... can be". Checked: the tool is offered only to an agent whose definition
  lists it, and the App Builder's doesn't. Added to the companion work: it asks with `request_user_action` where it needs the person (the yes to the
  list, a question of the team, before putting a feature in when wished, something only the person can do). Not for "ready": nothing waits there,
  and a new request replaces the one before; the link stays. No change to the page: its conversations already show cards and the raised hand.
- Withdrawn the same day, in the user's words: "remove the tool. We don't need it. ... Just keep it normal. Like it was previously." The App Builder
  doesn't get `request_user_action` and goes on asking in its messages. The companion work is the original four points.

## Companion work received, 2027-01-02

- `autobyteus-agents` pull request 254 (draft), commit `492cf4b`; checked against the brief: two files, `agent-config.json` unchanged, the avatar
  identical, `request_user_action` nowhere. Real runs on Claude Opus 5.6 showed the link, the note and the new team; the stand-in team was small.
- Consistent with the design. New facts: an open part that moves to a new team is CANCELLED and then TODO for a few seconds, so its app's line may
  change for that moment (accepted); two Projects can't have the same name, so a Project's name can differ from its app's (the design joins by folder).
- Not merged: it goes in together with the page. The tests used the user's Claude API key, through his node; he was told. FU-002 and FU-003 added.
- Pull request 254 now stands at `5cdff20` (same content as `492cf4b`; author address corrected). Test computer removed.
- Pull request 254 was merged into `autobyteus-agents` `main` (`e2f6860536`) before the page, on the user's direct word to the Agent Package Creator:
  "If your evaluation approves that, you should merge by yourself." This replaces "merged together with the page". Until the page is released the
  link is no button; the message names the Applications page too. Nothing of it is left for delivery.

## Design correction asked by the user, implementation paused, 2027-01-02

- Trigger: the user tried the design. Unfolding with the arrow: the team's row "jumps from very top ... I think earlier we removed this effect";
  and "normally when you click the row it will open, not just click the arrow". Cause, wanted behavior and cases: `design-review-3.md`.
- His order: the earlier Product Team corrects the design, the implementation pauses, and goes on "only after you verify that your UI is finally correct".
- `/implementation_engineer` was told to pause. The Product Team's Task (autobyteus-1077) was closed; the Project Task Manager was asked to reopen it.
- Next: verify the corrected design, then SR-006 (two requirements with criteria, `BuilderWorkRows.vue` in the design spec, a browser check like
  autobyteus-390's), then architecture review and implementation. Until then the requirements and the design spec stay at SR-005.
- Reopening autobyteus-1077 didn't bring the earlier Product Team back: a helper's entry stays closed by rule (FU-005). The correction was given to a new
  team, `product_team_37b3121f51754bef8c1de9fa4b0c2338` (coordinator `product_ui_ux_designer_58fdda2d2b0c41f7b16debc2cff9cb72`), filed under 1083. It holds: the
  user asked to pause (2027-01-02).
- The hold ended the same day: the new Product Team works on the two corrections and starts from the earlier designer's work journal, as the user asked.

## SR-006: nothing slides, and the row's click unfolds, 2027-01-02

- Trigger and approval: the user's words above; cause and cases in `design-review-3.md`.
- Design checked by the Solution Designer: commit `2d228b47` of `autobyteus-web-design`, in a browser of its own: every case of the table at 1512x862 and
  870x738, Enter, the narrow window at 700x800, and the rows' positions in every frame. App Builder's rows 0 px; Agent Builder's first unfold 2 px for
  about 40 ms (accepted). Integration into `personal` follows.
- Requirements: REQ-018, REQ-019, AC-021 to AC-024, DEC-015, DEC-016. Design: section "Folding And The Row's Click", guidance for tests, Design Walk.
- Found while reading the product: `BuilderWorkRows.vue` builds the rows anew at each unfold, and takes the grey background from the open row once it is unfolded.
- Data contract, server, dependencies, size and risk: unchanged (Large, High for the whole package; this delta alone is small and in one component).
- FU-006 added.
- Design integrated and checked: `f8171fe3`, `personal` at `ecf61079`, local and on GitHub; since `2d228b47` only Agent Builder's `aria-expanded` and documents.
  A preview runs from `personal` on port 3083 until the user has looked; then the Product Team is told to stop it, and its Task ends with 1083.

## SR-007: folding told from finishing, 2027-01-02

- Trigger: `design-review-report.md`, ARCH-REV-003. DR-006 passes the reality check: a member handing work on is ordinary use; this ticket's own Solution
  Designer did it with the Product Team. My check of the design missed it, because the design's example has no such member.
- Changed in `design-spec.md`: "No motion" and the paragraph below its table; the case in the test guidance; DR-003 (highest Task key); DR-005 (edges).
- Checked in Chrome with rows that carry the product's attributes, nine situations, also a fold at depth 3 and a finished part beside a folded one: all as the table says.
- Requirements, approval, size and risk: unchanged.

## Review passed, implementation goes on, 2027-01-02

- ARCH-REV-004 on SR-007 (with SR-006): Pass, 10, no open finding. `/implementation_engineer` was told by the reviewer and resumes.
- Open with the user: the word Continue on the page. He asked whether it is good; recommended: "Improve / Drag and drop one of your apps. / Say what to add
  or change.", as Agent Builder's page says Create and Improve. It waits for his yes and changes two texts in two languages.

## SR-008: Improve instead of Continue, 2027-01-02

- The user: "is continue a good wording or no?", then "Yes, use the improve. I like your wording." Recorded in DEC-007. Texts only, so no review round; sent
  to the Product Team (design) and straight to `/implementation_engineer` (`localization/messages/{en,zh-CN}/appBuilder.ts`).

## SR-009: two details found while building, 2027-01-02

- Fold rule (3): the leaving row is deeper than the folded one, not exactly one level. Evidence: the engineer's frames with the real component (26 px, then 0);
  checked by me in Chrome in eleven situations, the two new ones included. ARCH-REV-003 left the way open as long as its table is met, and it is: no new review.
- `BuilderWorkRows` to `appLayoutStore`: needed for AC-023, since the address stays the same between a member and its conversation. Read in
  `AppLeftPanel.vue` (`onRunningRunSelected`) and `layouts/default.vue`. No circle.
- No change to requirements, size or risk.
- Design integrated: `83086760`, texts as decided in both languages; checked (two text files and their uses, 18 pictures).
- CR-007 (code review round 2, AC-019), question of the implementation engineer: which row comes into sight when only a team's own arrow is folded over
  the open member? The conversation's row (`design-spec.md`, "Folding And The Row's Click"). AC-019 asks for the open row; a fold inside the tree adds no criterion,
  and a key in the shared row would serve this case alone. Solution Designer, 2027-01-02.

## Evidence decision DEC-017, 2027-01-02

- Request: `/api_e2e_engineer`, API-REV-001: heavy builds wait while the load is above 20. Decision in `requirements-doc.md`, DEC-017. Requirements and design unchanged.
- Not taken: another build host (the release workflow on GitHub publishes; his other computers need his word), and accepting the unproven criteria.

## SR-010: a refused app's page, and the open Applications page, 2027-01-02

- API/E2E found two failures (API-05F, API-05M); CRR-004 traced both to this ticket's code. My design had its part: DS-004 and DS-005 trusted the app's page to
  say why, and DS-007 named only the list of apps, not the two other lists the Applications page joins.
- Three files join the file map, one edge the dependency table. Existing words, panels and states; no contract, size or risk change. The findings are the
  reviewer's `Local Fix`, so the source review follows, not another architecture review.

## Release question, 2027-01-02, 11:16

- The user confirmed the beta (DEC-011) at about 10:34. Then autobyteus-1097 came into `personal` (`319427acad`): the next release converts the Key Vault at its first start,
  with no way back to an older version. So the beta's tag waits for his word with these points in front of him. Merge and checks go on. Asked by the Solution Designer.
- His answer, with the three points in front of him: "Yeah, of course, you don't even have to ask me." The beta goes out with 1097 in it. Stable still needs his word.
