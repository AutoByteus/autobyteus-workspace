# Handoff Summary — autobyteus-910 (agents keep computers)

## What this delivers

- A new agent tool `stop_computer` stops one of the user's computers. Its files, sign-ins and settings stay. It is
  refused with `COMPUTER_IN_USE` while the computer starts or a command runs in it.
- `create_computer { name }` makes a computer that stays: it is the user's, is in his list, and only he deletes it.
- At most 8 computers can stay (it was 4); 4 run at once, unchanged.
- Every Stop of a computer that stays (user, agent, idle) first closes its browser, so a sign-in made just before is
  not lost (DEC-017).
- Test repairs the ticket took on, and the phone Settings menu's text following the App font size (DEC-011 to DEC-013).

## Classification and route

- `task_size` Medium, `architectural_risk` High. Reviewed route.
- Requirements and design SR-013; design reviews ARCH-REV-003 and ARCH-REV-006; implementation IR-001 and IR-002;
  source review CRR-003 (pass); API/E2E API-REV-002 (pass, 93%); test-code review CRR-004 (pass, no findings).

## Integrated state

- Ticket branch `codex/autobyteus-910-agent-kept-computers`, reviewed and validated at `5cf0193aab`
  (base `2adb47d78c`).
- `origin/personal` `e19bc82c07` merged into it as `bc9c5d22d6` (merge, no conflicts). The base brought
  autobyteus-512 and autobyteus-912.
- The rerun plan passed on the merged state; details and commands in `release-deployment-report.md`.
- Delivery changed one long-lived doc line (`computers.md`, CR-003); see `docs-sync-report.md`.

## Verification

Verified from the evidence; no user check needed. Every acceptance criterion is proven, the three critical ones on a
real Computer Engine. The per-criterion record is in `release-deployment-report.md`.

## Release

Beta, by Ryan's decision (DEC-016): "Do you know that for this ticket we need a beta release?". No stable release.

Released as `v1.5.20-beta.10` on 2026-12-22: merged into `personal` as `4c59bbfbab`, release commit `08e2a74b86`. All
four workflows succeeded (iOS on the second attempt, after GitHub gave the job no runner). The beta also carries
autobyteus-912. It is offered to desktop installs with beta updates on. Its GitHub notes are the generated changelog;
`release-notes.md` holds the user-facing text for the next stable release. No user action is needed.

## Limits, stated in the release notes

- A sign-in made in the last half minute before AutoByteus quits, Restart now, or the Computer Engine being turned off
  or updated can still be lost (FU-910-11, DEC-017).
- Open browser tabs do not come back after a stop and start. They did not come back with the browser closing switched
  off either, so the fix does not change that.

## Not proven

- The idle stop, and a stop during a start, were not run on the real engine.
- Which tool a real model picks from the texts was not observed (the agent in the runs was scripted).
- Apple silicon Mac only.
- The skill cases SKL-01 to SKL-12 were not run again.

## Red without this change

- `node-access-boundaries.test.ts`, for NAS-86 alone (FU-910-06, DEC-014).
- FU-910-07, FU-910-08, FU-910-10.
- `server-package-contents.test.ts` when the server is built (FU-910-12).

Ryan decided against more repairs of base failures in this ticket (DEC-015).

## Follow-ups

`follow-ups.md`, FU-910-01 to FU-910-12. FU-910-01 (the public skill and agent definitions learn `stop_computer` and
the named `create_computer`) can start now that this beta is out. The Solution Designer sends follow-ups.
