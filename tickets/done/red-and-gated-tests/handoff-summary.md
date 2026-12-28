# autobyteus-153 · The tests that failed on `personal` pass again

**What changed.** Test code and two module documents, 45 files, +387 −290; no `src/` file.

- `pnpm test:integration` passes again: 621 passed, 73 skipped, 0 failed.
- The gated suites pass: 523 passed, 59 skipped behind `RUN_AGY_FAILURE_E2E` and the two timing gates; the other gated suites and the token meter too.
- A built server that a test starts through a shared starter is now an ordinary computer's node, also on an AutoByteus image host, and does not ask Prisma's version service.
- Two module documents now say the standalone application host runs the credential proxy.

**Limits.**

- Standalone application hosts that a suite starts itself do not use the shared starters. They still ask `checkpoint.prisma.io` and, on an image host, stay image nodes (FU-006). The acceptance criteria cover the shared starters only; "any server test run" in UC-005 is wider than what is delivered.
- Live suites were not run (no test vault here). They now start ordinary nodes, which take agent programs from `PATH`.
- Still red, known before: NAS-86 in `node-access-boundaries`; `test:native-input-history` does not load (autobyteus-827); two cases that need a folder that cannot be removed fail as root and pass as `nobody`.
- One server start failed once in a long run and did not come back in 8 repeats; the starter hides why (FU-003).

**Route.** Medium / Low. Standing user rules: architecture review (ARCH-REV-002, Pass), code review (CRR-002, Pass 10/10), then API/E2E → Delivery. API/E2E changed no durable test.

**Proof.** API-REV-001 Pass, 95%. AC-001 to AC-008 proven; delivery verified them from the evidence.

**Release.** None: no tag, version, publication or deployment (standing rule). The change ships nothing.

**To relay through the Solution Designer.** The merge commit and [follow-ups.md](follow-ups.md) (FU-001 to FU-006, none urgent) go to the Project Task Manager.

[Delivery](release-deployment-report.md) · [Docs](docs-sync-report.md) · [Validation](api-e2e-execution-coverage-report.md) · [Revision record](delivery-revision-record.md)
