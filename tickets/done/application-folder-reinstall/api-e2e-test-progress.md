# API/E2E Test Progress · autobyteus-162 `application-folder-reinstall`

- Execution coverage report: [api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md)
- Planned cases: [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md)

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-30T10:39:39Z | API-01 | Started | - | build head server, then base control |
| 2026-12-30T10:41:36Z | REL-01 | Started | - | fresh clone of df63240059, Linux ARM64 desktop job, background |
| 2026-12-30T10:50:48Z | REL-01 | Checkpoint | - | steps 01-05 passed; step 06 failed first on my own temp folder owner (EACCES, root-made folder, run as nobody), folder chowned and resumed: 06 and 07 passed, 08-build running |
| 2026-12-30T11:17:05Z | REL-01 | Completed | Pass | all 15 steps of the clean rerun exit 0; clean-image step not run (no Docker) |
| 2026-12-30T11:17:12Z | API-01 | Started | - | journey probe: head, then base control |
| 2026-12-30T11:20:42Z | API-03 | Started | - | built server as nobody: head, then base control |
| 2026-12-30T11:20:42Z | API-09 | Started | - | same run, steps 6-8: the other linked folder unreadable |
| 2026-12-30T11:24:26Z | API-01 | Completed | Pass | head every step as labelled; differences from base only the changed behaviour |
| 2026-12-30T11:24:26Z | API-03 | Completed | Pass | steps 1-5 all checks pass on head; base control shows the old key loss; clean data root, two runs |
| 2026-12-30T11:24:26Z | API-09 | Completed | Pass | install and key stay after failed Reload and Replace; recovery behaviour identical on base (follow-up) |
| 2026-12-30T11:24:40Z | API-02 | Started | - | replace and reload while running, with conversations (head) |
| 2026-12-30T11:26:15Z | API-02 | Completed | Pass | 9 of 9 after fixing my own assertion (first run 7 of 9) |
| 2026-12-30T11:26:21Z | API-04 | Started | - | devkit pack fails half-way, install again, Reload, fix |
| 2026-12-30T11:27:32Z | API-04 | Completed | Pass | all checks pass; second run, after correcting the probe's premise about where pack fails |
| 2026-12-30T11:27:32Z | API-05 | Started | - | base installs a folder and saves data; head on the same data root |
| 2026-12-30T11:28:04Z | API-05 | Completed | Pass | old data read unchanged; ask, replace, value/secret/note kept; second run, after opening the app before reading the note |
| 2026-12-30T11:28:23Z | REPO-01 | Started | - | container suite and five standalone-host suites |
| 2026-12-30T11:30:48Z | REPO-01 | Completed | Pass | 6 files, 18 tests passed, none skipped |
| 2026-12-30T11:30:48Z | REPO-02 | Started | - | pnpm test:e2e:application-listing |
| 2026-12-30T11:32:13Z | REPO-02 | Completed | Pass | P01-P14 pass, no product findings |
| 2026-12-30T11:32:13Z | BRW-01 | Started | - | folder Replace question and moved-folder Reload in the browser |
| 2026-12-30T11:33:54Z | BRW-01 | Completed | Pass | 8 steps, 0 browser errors, screenshots looked at |
| 2026-12-30T11:34:12Z | REPO-03 | Started | - | server application E2E and web application specs on the final head |
| 2026-12-30T11:46:59Z | REPO-03 | Completed | Pass | server 26 files 145 tests passed (4 files live-only skipped); web specs passed |
| 2027-01-01T14:50:31Z | REPO-04 | Started | - | tests of the modules b55fc6459c touched that no later run covered |
| 2027-01-01T14:52:44Z | REPO-04 | Completed | Pass | 20 files, 167 tests passed, 2 skipped (root-only guards) |
| 2027-01-01T14:52:44Z | API-06 | Completed | Pass | hygiene, licensing, secrets, test catalog on 4c3553c2c7 |
| 2027-01-01T15:29:21Z | ROUND-2 | Checkpoint | - | merged tree 2c1b144566; server dist verified against source; devkit rebuilt |
| 2027-01-01T15:29:59Z | REPO-01 | Started | - | round 2, shard 1 |
| 2027-01-01T15:29:59Z | REPO-03 | Started | - | round 2, shards 1-3, private tests/.tmp each |
| 2027-01-01T15:29:59Z | REPO-04 | Started | - | round 2, shard 1 |
| 2027-01-01T15:31:42Z | API-02 | Started | - | round 2, folder-replace probe derived from the autobyteus-87 suite |
| 2027-01-01T15:33:48Z | API-02 | Completed | Pass | 9/9 on 2c1b144566; API-02-r2-replace-while-running.log |
| 2027-01-01T15:36:50Z | REPO-01 | Completed | Pass | 6 files, 18 passed; REPO-01-r2-container-and-standalone-suites.log |
| 2027-01-01T15:36:50Z | REPO-03 | Completed | Pass | 28 files (25 passed, 3 live-gated skipped), 123 passed, 15 skipped; REPO-03-r2-application-e2e.log |
| 2027-01-01T15:36:50Z | REPO-04 | Completed | Pass | 20 files, 167 passed, 2 skipped; REPO-04-r2-tests-of-touched-modules.log |
| 2027-01-01T15:37:07Z | REPO-02 | Started | - | round 2 |
| 2027-01-01T15:38:09Z | API-10 | Started | - | with API-11 and API-09, built node as nobody, real autobyteus-app install |
| 2027-01-01T15:38:18Z | REPO-05 | Started | - | round 2 |
| 2027-01-01T15:38:41Z | API-10 | Completed | Pass | all checks of steps 1-5 and 10; API-10-r2-terminal-and-page-install.log |
| 2027-01-01T15:38:41Z | API-11 | Completed | Pass | steps 6-8; API-11-r2-blocked-build-then-replace.log |
| 2027-01-01T15:38:41Z | API-09 | Completed | Pass | step 9: nothing lost; FU-004 still reproduces, FU-005 does not on 2c1b144566; API-09-r2-other-folder-unreadable.log |
| 2027-01-01T15:38:53Z | REPO-02 | Completed | Pass | P01-P14; REPO-02-r2-application-listing-probe.log |
| 2027-01-01T15:40:25Z | API-03 | Started | - | round 2 rerun as nobody: own folder unreadable |
| 2027-01-01T15:40:54Z | API-03 | Completed | Pass | round 2, as nobody; API-03-r2-nonroot-permissions.log |
| 2027-01-01T15:40:54Z | REPO-05 | Completed | Pass | NL-01..NL-15; REPO-05-r2-application-name-language.log |
| 2027-01-01T15:43:02Z | API-06 | Started | - | round 2, after the documents commit |
| 2027-01-01T15:43:35Z | API-06 | Completed | Pass | four gates on 59e3fd8aed; API-06-r2-repository-gates.log |
