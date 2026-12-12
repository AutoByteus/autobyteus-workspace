# Follow-ups — autobyteus-789

Listed for the PM to bundle (one ticket, one team: no tickets created here).

| ID | What | Why not in this ticket | Urgency |
| --- | --- | --- | --- |
| FU-001 | Move Socratic Math Teacher's hand-built chat (`applications/socratic-math-teacher/frontend-src/socratic-tutor-session.js`, its own message table) onto the framework's chat panel | Not needed for Lead Radar's chat or any requirement here. Socratic keeps working after its rebuild on contract 7 | Normal |
| FU-002 | Lead Radar `TESTING.md` runs its real-Tavily check with the key in the `LEAD_RADAR_TAVILY_KEY` environment variable, which conflicts with the rule that keys are never read from the environment. Propose reading it from the AutoByteus test vault (needs a `search.tavily.api-key` name; DEC-009) | A project rule file changes only with the founder's yes | Before Lead Radar's next release gate |
| FU-003 | A convenience for apps that want the framework to do the idle shutdown of their bindings at every turn end (a start option), instead of calling `shutDownIfIdle` themselves | Only one app (Lead Radar) needs idle shutdown now, and it calls it explicitly | Only if a second app asks |
| FU-004 | A team run whose restore fails after admission is reported with one general text (`unrestorableRoot`, `root-restore-admission.ts:34-41`: "…cannot be restored: its saved state cannot be read…") whatever the cause, so an app reopening a team binding whose member runtime is not signed in shows that text instead of "not signed in". Carry the cause's own text (e.g. `RuntimeNotSignedInStartError`) through the refusal | Lead Radar's binding is a single agent, so this ticket's use cases are unaffected; it concerns other apps with team bindings (found in ARCH-REV-002) | Normal |
