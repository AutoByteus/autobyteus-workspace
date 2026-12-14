# API/E2E Revision Record · module-dependency-r11-node-visibility-settings

The latest coverage investigation (`api-e2e-coverage-investigation.md`) and execution coverage report (`api-e2e-execution-coverage-report.md`) remain authoritative. This record keeps the baseline and later deltas.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Implementation Engineer handoff (direct route, Small / Low), Round 1 | SR-001, SR-002 (solution), ARCH-REV-001 (architecture review), IR-001 (implementation), CRR-001 (code review) | N/A | Pass / 95.7% |

## Revision Entries

### API-REV-001 — Baseline: independent validation of the server's node visibility without the settings-service import (`private-network` no longer imports `services`)

- Triggering role, report path, and round: Implementation Engineer, `implementation-handoff.md`, Round 1 (Task autobyteus-106 / Task 98 Round 11), with the user's standing rule DEC-004; code review CRR-001 (Pass 10/10 in all 11 categories, no findings, review commit `7e539c2497`) arrived during planning
- Triggering finding or case IDs: none (first round)
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-001, SR-002; ARCH-REV-001; IR-001; CRR-001; delivery `N/A`
- Why this baseline was recorded: first completed validation result of the ticket
- Coverage decisions or durable test paths changed: none by me. The implementer's one test path (`autobyteus-server-ts/tests/unit/private-network/node-info.test.ts`, +48 −3, four new `NodeVisibility` cases) judged `Still Valid`: the four new cases also pass against the base module (API-06 P2), and 23 of my 25 mutants of `node-visibility.ts` are killed (API-07). The two survivors (the stored key-name literals `PRIVATE_NETWORK_VISIBLE` and `LOCAL_NETWORK_VISIBLE`) sit on lines this ticket does not touch and have no durable pin; the journey catches them (API-11b Y4, Y5); recorded as FU-002 (not urgent) rather than a new test, because a new test would reopen code review (DEC-004).
- Cases added, changed, removed, or rechecked: API-01 to API-19 (see the report's Cases table); no implementer result was reused: every implementer claim was rerun first hand at the validated commit (server typecheck 848 in 275, the 11-file private-network and settings set, the cycle result equal to SD-01, the new cases against the base module); added by me: the inventory and scope oracle (API-03), the emitted-output comparison against the base (API-08, API-09b: 2378 of 2378 `.js` byte-identical), type-drift mutants of both sides of the narrow type (API-07b), 25 own mutants (API-07), the two-server e2e on the built server with its four negative controls (API-10, API-10b), my own journey over one built server with six negative controls (API-11, API-11b), the `remote-collaboration` and `settings` layers (API-05d/e, API-12b, API-13a/b), the cause of the two NAS-08 failures (API-05f), the cause of the known `native-input-history` red (API-15f), the trial merge of the moved base with strict cycles (API-17)
- Commands, environment, fixture, or broader-validation delta: a fresh clone of `7e539c2497` (product tree `e846f0ec03`) in a loopback-only, unprivileged sandbox (`/tmp/api106r11`, removed); frozen install; cycle check first, then catalog, licensing, hygiene; server build and `test:integration:prepare`; base-vs-HEAD runs in one clone; the journey drove one built server (free loopback port, synthetic launch credential, existing data folders, restart); server and web typechecks; the always-run `others` group. Environment lesson: my first sandbox variant kept the namespace's capabilities, which made one unrelated server test (`node-file-reader`) fail by bypassing file permissions; the second variant drops them (API-05c, API-05d).

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (all sections); `api-e2e-execution-coverage-report.md` (all sections); `api-e2e-test-progress.md`; `follow-ups.md` (FU-001 evidence appended, FU-002 added); `evidence/API-*.log` and `evidence/API-scripts/`
- Prior result and confidence: N/A
- Current result and confidence: Pass, 95.7% overall (97 / 97 / 94 / 95 / 96 / N/A / 95); no applicable category below 90%
- New or remaining failure IDs: none (`Fail`: none). Non-green cases, each closed with a cause: the two NAS-08 resolver cases (they fail on the base commit too, because the sandbox container has `/.dockerenv`; with the marker hidden all six pass, API-05f; FU-001, already sent by the implementer and in earlier tickets, Task autobyteus-16); API-05b (my sandbox's capabilities, API-05c); API-12a (my missing prerequisite, API-12b); API-15a (corepack offline in the sandbox, API-15b); `native-input-history` (known red since round 6: the harness imports a module deleted by `c17a11f2ef`; absent at the base and at HEAD; FU-002 of round 6, Task autobyteus-827 confirmed open 2026-12-14); API-13c (`Not Tested`, no multicast in the sandbox)
- Recommended owner: `/delivery_engineer` (Pass on the direct Small / Low route; no test-code review required)
- Remaining risks, blocked evidence, or untested scope: the real local-network announcement (mDNS) was not run on a real multicast network (the gated test needs `RUN_LOCAL_NETWORK_MDNS=1` and a network; it builds its announcer with a plain `{state}` stub and does not reach `NodeVisibility`); `peer-background-task-status` (gated) and `peer-host-refused` (needs `lvh.me` DNS) skipped; `native-video-node.mjs` needs `ffmpeg` and a phone; Linux aarch64 and Node v22.23.5 only; the origin moved from `5b7bc71aea` to `f8e276e709` during the round (no overlap with our paths; a trial strict module-cycle run on the merged tree passes with server `src` 83/672/76, 306/1943/113, 397/2484/133 and totals 90/225/259); the strict run on delivery's own merge is delivery's (DEC-005)
