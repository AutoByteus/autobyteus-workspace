# Delivery · autobyteus-142

Small / Low direct with standing architecture and code reviews. RELEASE.md on origin/personal 1b4121f8d3, last revised a8485b2853. No deviations.

## Initial refresh and gates

Fetched origin/personal 1b4121f8d3, already the merge base of abfd754584. No incoming changes, conflicts, new readers, environment changes or shared-list edits. No merge into ticket or behavioral reruns needed. Only records changed after da42e9e3a6 through review ad7424c1e2 and API handoff. No new build input, contract, GraphQL or UI changes. Typecheck and web guard evidence stands.

evidence/DR-001-integration.log: strict pnpm check:module-cycles on abfd754584 against origin/personal (target/base 1b4121f8d3), python3 scripts/check_licensing.py, python3 scripts/check_repository_artifact_hygiene.py, pnpm check:test-catalog and scripts/check_secrets.sh origin/personal..HEAD passed. Graph unchanged 76/220/254, zero new pairs and no findings, matching API-06. Three transient shared-mount symlink reports in main matched HEAD on scoped status and link contents, no edits.

## Verification from evidence — Pass in scope

I checked the diff, implementation checks and API Cases and Acceptance-Criteria Proof against evidence/:

- AC-001: API-01 records the two original failures. IMP-03 confirms the only suite additions are one mock, four comment lines and a blank. Removing these recovers the byte-identical suite, 23 cases and 94 expectations unchanged. API-02 and API-03 passed all 23 each including NAS-07/NAS-11 and NAS-29 on a container. Clean and inherited runs both used isolated homes, private databases and loopback. Inheritance was from an allowlisted test parent with synthetic user, locale, time zone and CI settings, not live settings.
- AC-002: API-04 deliberately changed only the admission return in a private copy. Exactly NAS-07/NAS-11 (:311, GraphQL 200 rather than 403) and NAS-29 (:500, missing refusal line) failed, 21 passed. Three matching hashes, cmp and empty diff verify restoration.
- AC-003: IMP-04 11 network-admission units including NA-4 and six private-network resolver units passed. API-05a integration preparation and smoke passed, built unmocked helper true. API-05 separate HTTP contract 4/4 including 200 for owner GraphQL on a network that computer policy would refuse. No global override.
- AC-004: diff and API-01 name NA-4 and other flag consumers. IMP-03 confirms identical 151-byte emitted helper and unchanged policy source. IMP-06/07 zero production errors; test diagnostics match baselines (server 845 in 274 files, web 85 in 35). IMP-09 web guards and localization audit passed.
- AC-005: only the container host was available. As E8 explains, the real helper checks /.dockerenv once. Without that marker a computer already supplies false, exactly the value the suite now supplies to all in-process readers. This meets the explicit recorded-reason alternative. No native computer or VPN run claimed.
- Architecture outside scope (IMP-05/05b/05c): 84 passed, two failed. Missing voice-input test name NAS-80 reproduced on base (827 B). AFB-001–005 tree scan exceeded 5 s (17992 ms, focused 7667 ms; base 1733 ms). Inputs exclude the edits. No boundary assertion failed; the diagnostic 1954 ms pass does not replace the timeout. FU-001/002 record the recurrence and proposed wider work.
- API-REV-001 99.17% (100/100/100/95/100/N-A/100) sufficient. Actual Vitest and Studio handlers, injected network addresses and test-owned identities. Regression sensitivity and unmocked container policy directly checked. No broader validation needed, accepted unverified criteria or user check.

## Release decision

DEC-003 finalize only. No ticket branch publication under project workflow. No tag, version, release notes, packaging, publication, deployment, rollout or data migration. No frozen or rule files touched.

## Repository finalization

Archived under tickets/done/node-access-e2e-container-host on codex/node-access-e2e-container-host as 6ea8935e68. Ticket secret scan passed. Re-fetched unchanged target, merged --no-ff on finalize/node-access-e2e-container-host as 365188ed9876b335f3c8da317657df85a17a92b8. Confirmed second parent 6ea8935e68, first parent 1b4121f8d3 and tree identical to ticket before gates. Only records changed since handoff. Repeated strict pnpm check:module-cycles on 365188ed98 against origin/personal (target/base 1b4121f8d3), unchanged 76/220/254, zero new pairs and no findings. Licensing, hygiene, catalog and Secret Gate passed again.

Fetched unchanged target before push to personal and verified remote SHA. User's personal checkout fast-forwarded from 1b4121f8d3 to 365188ed98. Final records SHA and cleanup result in terminal receipt. Rollback if needed: git revert -m 1 365188ed98 restores host-dependent test setup and previous comment. No policy or external rollback.
