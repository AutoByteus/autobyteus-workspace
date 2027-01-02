# API/E2E Test Progress — autobyteus-7

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 2027-01-02 06:59 | API-14 | Started |  | fresh build in my container (attempt 2, apt retries); scratch folder name in /tmp/ab7e2e-current |
| 2027-01-02 06:59 | API-02 | Started |  | shared-folder unit case (CR-001) |
| 2027-01-02 07:01 | API-02 | Completed | Pass | 20/20; with the base line only the new case fails (API-02-negative-control.log) |
| 2027-01-02 07:07 | API-03 | Started |  | built node E2E for UC-001..004; log evidence/api-e2e/API-03-old-skill-links-e2e.log |
| 2027-01-02 07:12 | API-14 | Completed | Pass | AppImage built from a fresh container (docker exit=0), contains the new mutation and code; my container removed |
| 2027-01-02 07:17 | API-03 | Checkpoint |  | first run 3/5; the 2 failures were harness faults (team command has no answer when accepted; a never-started run is removed at node start). Suite fixed; rerunning whole file |
| 2027-01-02 07:19 | API-03 | Checkpoint |  | control: dist with removal cleanup and replace() disabled, suite must fail; dist backed up in scratch, restore by checksum |
| 2027-01-02 07:21 | API-03 | Completed | Pass | 5/5 (API-03-old-skill-links-e2e.log); control without cleanup and replace fails 4/5, dist restored |
| 2027-01-02 07:23 | API-04 | Started |  | delegated agent and application agent refusals; log API-04-without-a-card-e2e.log |
| 2027-01-02 07:27 | API-04 | Completed | Pass | 2/2; delegator and application each got both texts (DELEGATOR_GOT / APPLICATION_GOT lines) |
| 2027-01-02 07:29 | API-05 | Started |  | phone probe case MSP-7-1, output in scratch probe-msp7 |
| 2027-01-02 07:30 | API-05 | Completed | Pass | MSP-7-1 Pass (API-05-phone-probe.json, 3 screenshots); note: refused first message is not kept on screen or in the box |
| 2027-01-02 07:31 | API-06 | Started |  | 416 server unit+integration files of teams, orgs, collaboration, restart-resume, run-history, run-list, app-runtime, app-pages, streaming |
| 2027-01-02 07:38 | API-06 | Completed | Pass | 416/416 files, 3120 tests; 23 needed the built Brief Studio package (rerun log) |
| 2027-01-02 07:39 | API-07 | Started |  | 14 server E2E files under env -i with RUN_AGY_FAILURE_E2E |
| 2027-01-02 07:42 | API-07 | Completed | Pass | 13 files, 108 tests, no skips (includes the CR-003 file) |
| 2027-01-02 07:42 | API-08 | Started |  | server typecheck and repository gates over the committed test edits |
| 2027-01-02 07:46 | API-08 | Completed | Pass | typecheck at baseline (src 0, tests 711/242); licensing, hygiene, secrets (rerun with gitleaks on PATH), catalog, contract dist, module cycles exit 0 |
| 2027-01-02 07:46 | API-09 | Started |  | demo build of the phone screens (prepare-demo-web.sh --build), alone |
| 2027-01-02 07:47 | API-09 | Completed | Pass | 286 compiled operations handled or listed unreachable; DemoWeb and dist-mobile-demo removed again |
| 2027-01-02 07:47 | API-10 | Started |  | live workspace skill links: Claude haiku, Codex gpt-6.1-terra, Grok grok-4.7 |
| 2027-01-02 07:50 | API-10 | Completed | Pass | 9/9 (claude haiku, codex gpt-6.1-terra, grok grok-4.7); dsh not installed |
| 2027-01-02 07:50 | API-11 | Started |  | live mid-run skill add/remove: Claude haiku, Codex gpt-6.1-terra |
| 2027-01-02 07:52 | API-11 | Completed | Pass | 3/3 (claude haiku, codex gpt-6.1-terra, claude without auto-execute) |
| 2027-01-02 07:53 | API-21 | Started |  | desktop: beta.7 then fresh build on one data root (second computer), Claude haiku; driver scripts in scratch desk/scripts |
| 2027-01-02 07:58 | API-21 | Completed | Pass | single agent left open came back after the forced quit and kept its link; refusal named it; terminate, send again: answered from the GitHub copy; old chat continued |
| 2027-01-02 07:58 | API-26 | Started |  | desktop: team member links, beta.7 then fresh build on data root R26, Claude haiku |
| 2027-01-02 08:07 | API-26 | Completed | Pass | unheld member link cleared by Remove, held one kept; reviewer silent both ways; coordinator held by the resumed team: named, stop, send works; link went before GitHub files |
| 2027-01-02 08:07 | API-22 | Started |  | desktop: beta.7 leaves the link and replaces the package; fresh build shows the card on a new chat; data root R22 |
| 2027-01-02 08:11 | API-22 | Completed | Pass | card on a new chat's first message and on a continued chat; Use new location removed the link; sent again: answered from GitHub copy; old chat then continued |
| 2027-01-02 08:11 | API-23 | Started |  | desktop: team member card after beta.7 left two members' links and replaced the package; data root R23 |
| 2027-01-02 08:14 | API-23 | Completed | Pass | member card; one press removed both members' links (AC-005); sent again: both answered from the GitHub copy; FU-004 second card seen |
| 2027-01-02 08:14 | API-24 | Started |  | desktop, fresh build: running agent on the old copy, package moved, second start refused, first still answers; data root R24 |
| 2027-01-02 08:15 | API-24 | Completed | Pass | second start refused naming the running agent; the first answered again; after terminating it the second answered from the GitHub copy |
| 2027-01-02 08:15 | API-25 | Started |  | desktop, fresh build, real Codex gpt-6.1-terra with a throwaway CODEX_HOME; data root R25 |
| 2027-01-02 08:18 | API-25 | Completed | Pass | link Codex found itself stayed on removal while the run was open; second start named it; after terminating: card, Use new location, answered from the GitHub copy |
| 2027-01-02 08:20 | API-04 | Checkpoint |  | both new server E2E files in one invocation on the committed tree, then leftover check |
| 2027-01-02 08:24 | API-02 | Checkpoint |  | rerun only to save the passing output beside the negative control |
| 2027-01-02 08:40 | API-03 | Started |  | round 2 (CR-004): the file as it is now, after a fresh server build |
| 2027-01-02 08:43 | API-03 | Completed | Pass | round 2: 5/5 on 1fc1c9e6ce |
| 2027-01-02 08:43 | API-27 | Started |  | scratch copies with a 6 s pause before each kill and after each start: the fixed file, then the file as it was at 9e23e14a8d |
| 2027-01-02 08:48 | API-27 | Completed | Pass | fixed file 5/5 with all pauses, no run brought back; control (file at 9e23e14a8d) 2 failed, 3 passed; scratch copies removed |
| 2027-01-02 08:48 | API-05 | Started |  | round 2 (CR-005): MSP-7-1 with the card count fixed |
| 2027-01-02 08:49 | API-05 | Checkpoint |  | attempt 1 stopped at setup, the case did not run: dist/public held a later non-phone web build; rebuilding with build:mobile-web |
| 2027-01-02 08:51 | API-05 | Completed | Pass | round 2: MSP-7-1 passes with one .error-segment, on 1fc1c9e6ce and a fresh phone bundle |
| 2027-01-02 08:51 | API-28 | Started |  | control: a second card without the button put into the page before the count (temporary edit) |
| 2027-01-02 08:52 | API-28 | Completed | Pass | control failed as expected on 'one card' (old count 1, new count 2); case file restored |
