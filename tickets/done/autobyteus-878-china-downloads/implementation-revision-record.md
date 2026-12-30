# Implementation Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | architecture reviewer, `design-review-report.md`, ARCH-REV-004 | AR-009, AR-010 | `Initial Baseline` | `SR-004`, `ARCH-REV-004` | Implemented; ready for code review |
| IR-002 | architecture reviewer, `design-review-report.md`, ARCH-REV-005 (DEC-008) | None open | `Design Change` | `SR-007`, `SR-008`, `ARCH-REV-005`, `DR-002` | Address changed; ready for code review |

## Revision Entries

### IR-001 — Download mirror for mainland China: server, Windows app, website

- Triggering role, report path, and round: architecture reviewer, `design-review-report.md`, ARCH-REV-004 (`Pass`)
- Triggering finding IDs: `N/A` (baseline); AR-009 and AR-010 were left to implementation and are settled here
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: implemented; `task_size=Medium`, `architectural_risk=High` confirmed
- Related solution revision IDs: `SR-004`. The server part was started under SR-003, which ARCH-REV-004 leaves unchanged for it
- Related architecture-review revision IDs: `ARCH-REV-004`
- Related code-review / API/E2E / delivery revision IDs: `N/A`
- Why this baseline is recorded: first implementation handoff
- Approved behavior or requirement IDs affected: REQ-001 to REQ-009
- Implementation delta: see `implementation-handoff.md`
- Changed files or areas: workspace `autobyteus-web/electron/windows/`, `scripts/release/download-mirror/`, `scripts/tests/`, documents; website `server/downloads/`, `server/routes/rest/`, tests, documents
- Local validation and result: IMP-01 to IMP-12 in the handoff
- Next recipient or routing: `/code_reviewer`
- Remaining limitations or risks: nothing installed on the server (DNS record missing); no packaged-app network record (AC-016); no real Windows PC run

### IR-002 — The mirror is at www.niuzhirui.tech

- Triggering role, report path, and round: architecture reviewer, `design-review-report.md`, ARCH-REV-005 (`Pass`, round 5)
- Triggering finding IDs: `N/A`; the user's decision DEC-008 changed the design
- Classification: `Design Change`
- Prior authoritative result: `IR-001`, passed code review (CRR-001) and API/E2E (API-REV-001)
- Current authoritative result: implemented; `task_size=Medium`, `architectural_risk=High` unchanged
- Related solution revision IDs: `SR-007`; `SR-008` changes no code
- Related architecture-review revision IDs: `ARCH-REV-005`
- Related code-review / API/E2E / delivery revision IDs: `CRR-001`, `CRR-002`, `API-REV-001`, `DR-001`, `DR-002`
- Why recorded: the mirror's address changed, and with it the install: the bare domain's site file on the server also names `www` and is read first
- Approved behavior or requirement IDs affected: REQ-008, AC-012 (one more name answers differently), C-1 and C-2 (the address)
- Implementation delta: website default address, its test, `.env.web.template`, `README.md`; the site file renamed to `www.niuzhirui.tech.conf`; `RELEASE.md`: the address everywhere, `www` taken out of the bare domain's `server_name` lines at install and put back at removal, a reload that stops on nginx's "conflicting server name" warning for that name, the emergency-off note; `GLOSSARY.md`
- Changed files or areas: website `21168c4`; workspace `c660b66e87`
- Local validation and result: IMP-13 to IMP-16, all pass
- Next recipient or routing: `/code_reviewer`
- Remaining limitations or risks: the web server part is not installed (delivery); the installation edits one existing site file; after an emergency-off the website can send China visitors to the mirror for up to 5 minutes more
