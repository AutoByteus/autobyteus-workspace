# Follow-ups — autobyteus-1028

| ID | Found by (role, document) | What is wrong, where | Evidence | Why it is outside this ticket | Urgent (`Yes`/`No`) | Suggested Task description | Sent (to, date) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-002 | Solution Designer, investigation-notes P-11 | A new project's `npm install` reports 1 low and 2 high advisories that come from the devkit's own dependencies `esbuild` (`^0.27.3`) and `tar` (`^7.5.22`) | `npm audit` in a new React project, 2027-01-01; newest versions are `esbuild` 0.28.2 and `tar` 8.2.4 | They are the devkit's existing dependencies, not the templates'; `tar` 8 is a new major used by `release` | No | "Devkit: move `esbuild` and `tar` to versions without known advisories, so that a developer's first install is clean; run the devkit tests and `application-sdk:verify-packed`." | |

FU-001 (`dev --host studio` refused with 401) was withdrawn with SR-003: this ticket repairs it (REQ-012).
