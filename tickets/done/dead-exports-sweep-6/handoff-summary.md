# autobyteus-161 · Dead-exports sweep, part 6

**What changed.** Unused code is gone from application packages, update notifications and tool list updates, with the media storage, skill and MCP code they reach: 74 files, +400 −698 (34 source, 38 test, 1 new test helper, 1 module document). Nothing the node does changes. The `sourceKind` field of the GraphQL import input stays.

**Route.** Small / Low. Standing user rules: architecture review (ARCH-REV-001, Pass), code review (CRR-002, Pass, after CRR-001 Fail), then API/E2E → Delivery. API/E2E changed no durable test or source.

**Proof.** API-REV-001 Pass, 95%. AC-001 to AC-004 proven; delivery verified them from the evidence. A built server answered the same as the base's for application packages, update checks, tool list notices, package updates with user edits, and skills, MCP settings and media. No fault the base's tests catch gets past (46 caught against 42).

**One stale number.** AC-001 says 1582 flags remain in server source. The right number is 1579: code review removed three more exports after the criterion was written.

**Base.** `personal` had moved by the autobyteus-1031 records only (6 ticket files). Delivery merged it and ran the cheap gates, both typechecks included: 9 of 9 passed.

**Not tested.** Windows and macOS; real models, GitHub and listing publisher (stand-ins); an agent-runtime update on a live node; `agent-runtime-graphql.e2e.test.ts`.

**Found, older than this ticket, same on the base.** Installing an application folder that is already installed removes the application; installing it once more brings it back with its settings, secret and data (FU-010). Reload on a moved folder gives an unclear error (FU-011). Neither is marked urgent.

**Release.** None: no tag, version, publication or deployment (requirements DEC-010).

**To relay through the Solution Designer.** The merge commit, [follow-ups.md](follow-ups.md) and DEC-006: the application package registry no longer collects messages nobody was shown, so nobody is told about a missing package folder, as before (FU-003).

[Delivery](release-deployment-report.md) · [Docs](docs-sync-report.md) · [Validation](api-e2e-execution-coverage-report.md) · [Revision record](delivery-revision-record.md)
