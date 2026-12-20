# Coverage investigation · autobyteus-142 · node-access-e2e-container-host
2026-12-20 · 1b4121f8d3 → da42e9e3a6 → ad7424c1e2 · Small / Low · standalone task
## Independent Group Pick (before opening implementation plan)
Root AGENTS.md, TESTING.md (especially clean environment and per-worktree preparation), TEST-CATALOG.md and autobyteus-server-ts (S) AGENTS.md unchanged since previous validation. Read suite header, S package scripts, Vitest isolation and DB setup, test:integration:prepare, source and test diff. Searched across tests including gated consumers for runs-in-container, runsInContainer, NAS-07, NAS-11 and NAS-29. Enumerated pnpm test-catalog:files groups:
- node-access: update only node-access-model setup and comment, keep all cases and assertions. Exercise clean and controlled inherited environments, and temporary negative control. Keep network-admission test for NA-3/NA-4. Owner and other node users keep unchanged credential behavior.
- server-lifecycle: keep studio-server-http-contract.integration, real unmocked host branch checks 200 for unlisted client with owner credential on container. Keep private-network-resolver as existing pinning precedent.
- remote-access, remote-collaboration, extensions, phone, migrations: retain tests, no changes to any production reader (network facts, addresses, roles, extension availability) or shared setup. No reason to exercise unrelated browser, phone or migration flows.
- others: architecture, catalog and gates. Other groups unaffected: only this test file mocks the fact, no runtime, data, credential, policy, UI or build changes. No full server suite, live provider, release, shared setup edits or new permanent tests. No non-container host available; E8 is explicitly allowed.

## Union and plan
SR-001/002, E1–10, ARCH-REV-001, IR-001, CRR-001. Add computers per implementation: its readers have no changed logic. private-network-resolver belongs to remote-collaboration. No shared setup, compatibility or persistence change; no supplementary contract. Reuse unchanged IMP-02–09 (including 17 unit passes and web guards). The matched Round 31 API-02 baseline is evidence of the original failure, not a candidate result.
- API-01 UC-001–004 AC-001/003/004/005: confirm identity, diff, retained cases, JS, readers and unit coverage; E8 host reason. Record unrelated scan exceptions.
- API-02 UC-001 AC-001: clean node-access-model per header; expect 23 passes including NAS-07/11 and NAS-29.
- API-03 UC-001 AC-001: same unaltered file from a controlled test-owned parent with synthetic user, locale, timezone and CI markers inherited. No live shell settings.
- API-04 UC-001 AC-002: same suite against the specified single-line negative control, only on scratch bytes bound over that module in private mount namespace. Require the exact two failures; restore on exit, compare original and restored bytes, show empty git diff.
- API-05 UC-003 AC-003: S test:integration:prepare then unmocked Studio HTTP contract in separate process, owner request from unlisted address expected 200 for NA-4. Keep distinct from suite mock.
- API-06 ticket mode cycle check before integration.
All server commands under allowlisted env -i, scratch HOME and TMPDIR, offline pnpm and Prisma tools, private loopback, private tests/.tmp mount, test-issued credentials and ephemeral ports. S exec vitest run --no-watch --maxWorkers=1 --reporter=verbose; one job at a time. Keep safe logs, remove owned scratch; no real user node, user data or external services.
