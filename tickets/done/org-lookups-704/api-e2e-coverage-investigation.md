# API/E2E Coverage Investigation — autobyteus-704 (org-lookups-704)

- Package: requirements-doc.md (REQ-001…004, AC-001…004), design-spec.md (SR-001), implementation-handoff.md (IR-001,
  commit `b30d982f43`, base `12ee8f0e34`), follow-ups.md (FU-001, the founder's product question, not urgent).
- Classification: Medium / Low, direct route.
  - Web source: `AgentOrgRunMemberTree.vue`, +7 lines.
  - Server: a doc comment only (`models.ts`), plus `projects.md`.
  - Probes: SDV-08 in its own module, and the phone case MSP-704-1.
- Testing guideline: `TESTING.md`. Whole suites (web row): `test:nuxt`, not run in IR-001, and the whole phone probe, which
  is due because the phone bundle includes the changed component (API-001). The server change is a comment, so only the
  server typecheck applies as a cheap gate.
- **Validated tree:** my own checkout of `b30d982f43` under `/tmp/api704` (everything this ticket creates stays under it).

## Reuse decisions

| Check | Decision | Why |
| --- | --- | --- |
| IMP-01 (SDV-08 on the base component: L-3 red, L-2 and L-1 pass) | Reused | the base component does not change; the log names L-3's failure |
| IMP-02 (the Org-tree spec red, then 10/10) | Reused | ran on this commit; red and green logs |
| IMP-03 (MSP-704-1 on the phone) | Reused, and covered again by my whole phone probe | — |
| IMP-04 (SDV-01…07 on the web change) | Reused | since it ran, only SDV-08's module and its registration in the probe file changed, not SDV-01…07 or the component |
| IMP-05 (SDV-08 on the final tree: L-1, L-2, L-3, browser) | Reused | this commit; screenshots (I looked at `sdv-08-l3-team-located.png`: the squad row's "Team work." link and its card highlighted) |
| IMP-06 (web typecheck) | rerun as a gate | own checkout |

## Plan (what no record covers)

| Case | Proves | How |
| --- | --- | --- |
| API-001 | whether the whole phone probe is due | build the phone bundle and search it for the changed component |
| API-002 | AC-004, whole suites | both typechecks, the guards, `test:nuxt --maxWorkers=2`, the whole phone probe |
| API-003 | AC-004 | the two doc spots against the GraphQL type and `listedTopRunOf` |
