# Evidence decision DEC-006 (autobyteus-878)

- Asked by: `/api_e2e_engineer`, 2026-12-30. Decided by: `/solution_designer`, on the user's approval of changes on the server ("You are free to make changes on the server", 2026-12-30)
- Criteria: AC-011, AC-012, AC-015, the real-server part of AC-004, and the time the website's own host needs for a `HEAD` to the mirror
- Decision: they are proven on the real server when it is installed, before the merge. They are not accepted as unverified. API/E2E doesn't wait: these parts are no gap in its round; it lists them for delivery
- Who installs: the Delivery Engineer, with RELEASE.md, "Install the mirror"

## What delivery checks, before the merge

| Check | Passes when |
| --- | --- |
| Comparison before and after (AC-012) | Ports, services, other sites, an unknown name and every other service behind the same web server answer the same. If anything differs: undo with the guide at once, then report |
| First copy (AC-004) | All files of the newest three complete stable releases are there with GitHub's size and SHA-256; at least one large file is downloaded whole over HTTPS and hashed |
| Speed (AC-011) | At least 0.6 MB/s with one download running; GitHub over one connection measured from the server at the same time |
| Certificate (AC-015) | The test renewal succeeds and the web server reloads |
| `HEAD` from the website's host | Under 3 s, ten times in a row, for a file that is there |

- If a check fails: no merge; back through the handoff rules
- Since DEC-008 (2026-12-30) the address is `www.niuzhirui.tech` and needs no DNS record; its own answer may differ in the comparison. Before that: the DNS record is missing. Without it, the script, its user, service and timer can already be installed and the first copy (4 to 14 hours) can run: this opens no port and touches no web server file. The web server part and the certificate wait for the record
- The list of private services for the comparison: ask the Solution Designer; it goes by message, never into a file
- Left unproven: the speed at a home connection in China (ASM-001). No client is available; the result must say so
