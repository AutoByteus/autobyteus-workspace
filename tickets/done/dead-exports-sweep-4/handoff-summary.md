# autobyteus-152 · Dead-exports sweep, part 4

**What changed.** Unused code is gone from `agent-org-definition` and `agent-package-definitions`: 28 server files (20 source, 8 test), +193 −234. Nothing the node does changes. A built server answered the same as the base's, apart from the marker that shows which build ran.

**Route.** Small / Low. Standing user rules: architecture review (ARCH-REV-002, Pass), code review (CRR-001, Pass 10/10), then API/E2E → Delivery. API/E2E changed no durable test or source.

**Proof.** API-REV-001 Pass, 96%. AC-001 to AC-004 proven; delivery verified them from the evidence.

**Base.** `personal` had moved by the application SDK 0.10.0 release (7 files, none of this ticket's). Delivery merged it and ran the cheap gates, both typechecks included.

**Not tested.** The live GitHub import suite (needs GitHub; not edited). Web and desktop (not edited). File events on Linux only.

**Known, not from this change.** Saving an AgentOrg whose files are already broken is refused with a "changed since you loaded it" message that does not say the file is broken (FU-005). A refused create or update leaves a staging folder that then shows as a broken AgentOrg (FU-003).

**Release.** None: no tag, version, publication or deployment (standing rule).

**To relay through the Solution Designer.** The merge commit and [follow-ups.md](follow-ups.md) (FU-001 to FU-005, none marked urgent) go to the Project Task Manager.

[Delivery](release-deployment-report.md) · [Docs](docs-sync-report.md) · [Validation](api-e2e-execution-coverage-report.md) · [Revision record](delivery-revision-record.md)
