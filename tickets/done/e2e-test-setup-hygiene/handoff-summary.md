# autobyteus-151 · Tests stay on this computer and describe an ordinary one

**What changed.** Test code only, 28 files, +256 −191; no `src/` file.

- In an e2e run without a live gate, a `fetch` to any host other than this computer is refused, names the host, and fails the test file.
- Every server test process sees an ordinary computer, not an AutoByteus image, so tests no longer download agent runtimes on an image host.
- The vault setup of seven suites is one helper.
- The two suites that failed on `personal` pass.

**Limit.** The guard covers the global `fetch` of the test process only. Programs a test starts (built servers, Prisma, `claude`, `agy`, `npm`) still look up outside hosts (FU-012), and `undici`, `node:http` and `axios` are not refused (FU-013).

**Route.** Small / Low. Standing user rules: architecture review (ARCH-REV-002, Pass), code review (CRR-001, Pass 10/10), then API/E2E → Delivery. API/E2E changed no durable test.

**Proof.** API-REV-001 Pass, 96%. AC-001 to AC-007 proven; delivery verified them from the evidence. Whole server e2e on this image host without a gate: 167 files passed, 2 failed (both fail the same with base's setup), 212 skipped (gated); no refused request.

**Not tested.** Live suites. The live cases of `github-credential-proxy-runtime-shells` (test vault and real GitHub); its changed setup and teardown ran.

**Release.** None: no tag, version, publication or deployment (standing rule). The change is test code only.

**To relay through the Solution Designer.** The merge commit and [follow-ups.md](follow-ups.md) go to the Project Task Manager. FU-009 is marked urgent (`pnpm test:integration` fails on `personal`). The proposed `TESTING.md` text there needs the user's yes.

[Delivery](release-deployment-report.md) · [Docs](docs-sync-report.md) · [Validation](api-e2e-execution-coverage-report.md) · [Revision record](delivery-revision-record.md)
