# Product Design Review Record — autobyteus-774 Configure panel (Solution Designer)

The founder 2026-12-11: "you should ask the product UI designer to update and afterwards you will review as well until your review pass."
Reviewed against requirements-doc.md (REQ-010..REQ-015, AC-013..AC-017).

## Round 10 review (design commit 09c6e587, 2026-12-11) — Fail

Checked: commit diff; review-round-10 screenshots (cfg-default, cfg-team-model); round 9 preview (Model menu opens with every runtime).

Passes: agent/team line is the name only, no switch, chooser or tags (REQ-011, REQ-014); the sample Review team always used; team Model never locked, Reset on a changed team model, Thinking row from the chosen model (REQ-010, REQ-013); members follow the team.

Findings:
- F-001 (spec not updated): `ui-ux-spec.md` still describes removed behavior: l.76 and l.272 tags "your earlier choice" / "isn't available any more" / "not used"; l.128 "locked team model with its reason"; l.240 state row "Team model locked"; l.275 "Set per member" / "Choose a runtime first"; l.378 "team model locked"; l.34, l.75, l.128, l.327, l.387 `RuntimeModelConfigFields` (now the run settings card); UXJ-009 l.180-186 still the old editor (separate "Runtime" select, "Thinking switch; Advanced with Effort", "This model has no adjustable settings.", members under "Different model for each member" with "Same runtime/model as the team") vs round 10 (one Model menu with runtime, Thinking row, "Not available for this model", Members rows that follow the team with Reset). VIS-028..VIS-031 still show the round-8 panel. Needed: spec text and VIS references match round 10.
- F-002 (stale saved team): the commit says "the node realigns saved member settings"; the node does not today (it refuses: `SAVED_MEMBER_TOPOLOGY_STALE`). Resolved on the requirements side: REQ-015 / DEC-014 make the node realign by member. Needed in the spec: one line under the Configure panel stating REQ-015 (no stale state is shown; how the members look after the app's team changed), and a prototype seed or text-only state for it.

## Round 10 re-review (design commit 96f0edcf, 2026-12-11) — Pass

Checked: `ui-ux-spec.md` searched for every removed term (tags, lock texts, `RuntimeModelConfigFields`, "Different model for each member", "no adjustable", stale/switch): none left in the Configure panel; remaining "Replace"/"switch" hits are the file-install Replace box and the Server Settings switch (unrelated, approved). REQ/AC mapping covers REQ-010, REQ-011, REQ-013..REQ-015 (l.75-79). UXJ-009 (l.183-192) matches the screens and states REQ-015. States "Members' own models differ" and "Team changed" (l.246-247) are consistent with REQ-010/REQ-015 (no lock, no warning). VIS-030 and VIS-032 viewed: name-only lines, Model menu with runtime and Reset, Thinking from the model, Members with Customized/Reset/Reset all, Saved. / Reset to defaults.

- F-001: resolved. F-002: resolved (spec l.192, l.247, l.416).
- Note (not blocking): at 390 px an opened member's model name truncates ("moc…"); the shared run settings card's limit, the menu and summary line still show the model; phones have no Applications page (DEC-005), so this is a narrow desktop window only.

Result: Pass. The Product UI/UX Designer takes it to the founder; after his confirmation, integration and Design Completed (Result Correction).

## Round 11 review (design commit 6648a57b, 2026-12-11) — Pass

Checked: VIS-028 (agent + team), VIS-031 (single agent with Agent activity and Settings); spec l.35, l.80-81, l.280, l.373; prototype code for remaining job-name (slot `name`) uses.

- REQ-016 / AC-018: each entry is headed by the agent's or team's own name with initials; no job-name heading, no name box; a rule separates entries; Agent activity and the Configure heading use the same name ("Documentation Writer"). REQ-012's heading part marked superseded.
- Note for implementation (not blocking): the prototype still passes the job name in two hidden places: the team node's `name` (`ApplicationTeamLaunchProfileEditor.vue:368`, not rendered) and a fallback when an agent's display name is missing (`ApplicationAgentLaunchProfileEditor.vue:130,147`). Production uses the agent's/team's own name everywhere (REQ-016); the design spec carries this into the architecture phase.

Result: Pass. To the founder for confirmation.
