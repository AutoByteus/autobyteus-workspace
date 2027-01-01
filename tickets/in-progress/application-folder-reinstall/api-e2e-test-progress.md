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
