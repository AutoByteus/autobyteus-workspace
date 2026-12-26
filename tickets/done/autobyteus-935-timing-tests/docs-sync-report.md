# Docs Sync Report — autobyteus-935

## Scope

- Ticket: autobyteus-935, tests that fail now and then in the extensions repository
- Trigger: API/E2E round 1 Pass (`API-REV-001`), direct low-risk route (`task_size` `Medium`, `architectural_risk` `Low`)
- Bootstrap base reference: superrepo `origin/personal` `a7fef927d4`; extensions `origin/main` `ae4dba9`; Tailscale `origin/main` `00d00b5`
- Integrated base reference used for docs sync: the same three commits (none had moved; fetched on 2026-12-26)
- Post-integration verification reference: not needed, no new base commit

## Why Docs Were Updated

- Summary: no long-lived document was updated.
- Why this should live in long-lived project docs: N/A

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| extensions `DESIGN.md` | project design rules; the change sits in two server parts | No change | no rule is touched; the ticket's limit forbids changing it |
| extensions `TESTING.md` | six test files changed | No change | its commands and layers are as before (`npm test`, fresh-start build); it names no test count or timing |
| extensions `RELEASE.md` | finalization followed it | No change | followed as written |
| extensions `README.md`, "Computer Engine" | `run()` now kills the group again until it is empty | No change | "its `limactl` process group killed" is still true, and the node's 5 s bound holds (API-09: slowest stop 214 ms) |
| extensions `README.md`, "Shared File System" | `look()` changed | No change | the "Don't Allow" paragraph describes the behavior the fix restores |
| extensions `README.md`, "Tests" | tests changed | No change | still describes what the suite runs |
| Tailscale `README.md`, protocol | `ready` is now written before the watch | No change | it already says `ready` comes "once, first"; the program now does that always |
| superrepo `DESIGN.md`, `TESTING.md`, `RELEASE.md` | ticket documents land here | No change | no superrepo code changed |

## Docs Updated

None.

## Durable Design / Runtime Knowledge Promoted

None to a project document. The one general finding (on macOS a single group signal can miss a program that is being
started) is said in the code comment at `run()` in `computer-engine/server/index.mjs`. The small-delay run that found
four more timing faults stays this ticket's own check (`DEC-004`: a rule in `TESTING.md` needs the founder's yes).

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| fixed waits in tests (20 ms, 200 ms, 100 ms load) | waiting for the state that is checked | the tests themselves |

## No-Impact Decision

- Docs impact: `No impact`
- Rationale: the two product fixes and the one program fix make the code do what the READMEs already say; the test
  repairs change no command, layer or setup step.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: finalization, after the Tailscale repository's CI is green
- Notes: —
