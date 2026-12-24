# Follow-ups
| ID | Found by (role, document) | What is wrong, where | Evidence | Why it is outside this ticket | Urgent (`Yes`/`No`) | Suggested Task description | Sent (to, date) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-001 | Solution Designer, design-spec | `autobyteus-server-ts/src/extensions/services/extension-manager.ts` has 537 lines, over the 500-line limit | `wc -l`, base `3060fe3960` | This change adds no lines to it | No | Split the Extension Manager by owner without changing behavior | |
| FU-002 | Solution Designer, requirements | Desktop Control works only on GNOME with Wayland | KDE has the same portal interfaces; untested | DEC-005 | No | Check Desktop Control on KDE Plasma and offer it there if the same contract holds | |
| FU-003 | Solution Designer, investigation | With several screens an agent sees only the one chosen in the prompt | Read; not tested | The user has one screen | No | Let an agent use several screens | |
| FU-004 | Solution Designer, design-spec | Desktop Control is offered on `linux-x64` only | Nothing in it is processor-specific; no arm64 GNOME test desktop here | No such device in this ticket | No | Test Desktop Control on `linux-arm64` and add the platform | |
