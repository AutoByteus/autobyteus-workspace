# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Mixed | Initial baseline and design | N/A | N/A | Approved; design Ready | All | Architecture Design Complete |
| SR-002 | Evidence decision | API/E2E, API-01 | N/A | Approved; design Ready | Unchanged | DEC-006 | Evidence Decision |
| SR-003 | Requirements | The user's question in the conversation | N/A | Approved | Approved | AC-008, DEC-007 | One sentence added to the guide's content; behavior unchanged |
| SR-004 | Design | The user's question in the conversation | N/A | Ready | Ready | DEC-008 | Design confirmed on a new reason; nothing changes |
| SR-005 | Evidence decision | API/E2E, API-04 | N/A | Approved; design Ready | Unchanged | DEC-009 | Evidence Decision |
| SR-006 | Blocker resolved | Delivery, DR-001 | N/A | Approved; design Ready | Unchanged | DEC-006 | Delivery resumes with the repository's own Git and `gh` access |

## Revision Entries

### SR-001 — An application's page is told the user's language

- Phase and classification: `Initial Baseline`, requirements and design
- Trigger: Project Task autobyteus-1003
- Prior status: `N/A`. Current: requirements `Approved`, design `Ready`
- Scenario basis: all supported; two scenarios rejected (requirements)
- Supplemental artifacts added: `probes/`, `evidence/`
- Product design evidence: `N/A — not applicable`
- Intended behavior changed: `Yes`, new
- Approval: Solution Designer within the direction, 2026-12-29; the user informed in the conversation. No `Needs user` decision
- Classification: `Medium`, `High` (new message in a public contract)
- Applied handoff rule: see `handoff.md`
- Remaining gaps: none. Not run: a built node, the web typecheck
- Next action: architecture review

### SR-002 — Where the SDK workflow's `verify` run comes from

- Phase and classification: `Evidence Decision`; requirements and design unchanged
- Trigger: API/E2E's request for API-01, `evidence/API-01-access.txt`: no GitHub access in its run
- Decision: DEC-006. Delivery pushes the ticket branch after the Secret Gate and confirms the passed `verify` run before the merge, as RELEASE.md already says. API/E2E proves the job's steps from a fresh clone
- Decided by: Solution Designer, 2026-12-29; the user informed in the conversation. No new access, no accepted risk, no release
- If the run fails or delivery cannot get it: no merge. A failure goes back by its cause; missing access is a blocker for the user
- Intended behavior changed: `No`. Review impact: none
- Applied handoff rule: Evidence Decision → `/api_e2e_engineer`
- Next action: API/E2E continues and carries the open gate to delivery

### SR-003 — The application owns its language

- Phase and classification: clarification of requirements; design unchanged
- Trigger: the user, 2026-12-29: internationalization "belong to individual application itself instead of dependent on our product or platform language". API/E2E was asked to hold meanwhile
- Decision: DEC-007. The user keeps the design: "Maybe I think your design is better. Basically, this is the first step, right? And later the application will need to prepare their own internationalization."
- Sections changed: AC-008, DEC-007, approval reference
- Intended behavior changed: `No`. Code, tests, the architecture review and the source review stay valid
- Effect: Delivery Engineer adds the sentence in `handoff.md` to the guide in its docs sync
- Next action: API/E2E resumes

### SR-004 — The separate message, without the compatibility reason

- Phase and classification: evidence-only clarification of the design's rationale
- Trigger: the user, 2026-12-29: applications are in development and nobody uses them; why not put the language in the start message?
- Decision: DEC-008. The separate message stays because one message covers the start and each switch
- Intended behavior, code, tests and earlier reviews: unchanged. No handoff needed

### SR-005 — The heavy checks run now, on this Mac

- Phase and classification: `Evidence Decision`; requirements and design unchanged
- Trigger: API/E2E, `evidence/API-04-load.txt`: load about 31 on 10 cores, API-04, 05, 07, 08, 09 not started
- Decision: DEC-009. Run them here now, one at a time, capped, with the load recorded
- Decided by: Solution Designer, 2026-12-29, on the user's standing word that no work pauses for the load
- Applied handoff rule: Evidence Decision → `/api_e2e_engineer`

### SR-006 — Delivery's GitHub access

- Phase and classification: external blocker resolved; requirements and design unchanged
- Trigger: DR-001: the GitHub integration's check found no connection in the run and forbids other logins
- Resolution: the user has already decided this for workspace deliveries: direct Git and `gh` on this Mac, as RELEASE.md describes (autobyteus-844, autobyteus-852), and "Of course ... we have always been using GitHub login" (autobyteus-884). The integration skill is not the route for this repository's finalization
- Limits: RELEASE.md's gates and DEC-006 stay; no release, no tag
- FU-001 and FU-002 sent to the Project Task Manager
- Next action: Delivery Engineer resumes
