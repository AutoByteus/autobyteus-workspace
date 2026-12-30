# autobyteus-158 · A refused Team or AgentOrg save leaves nothing behind and names the broken file

**What changed.**

- A refused save of a Team or AgentOrg leaves no folder on disk, so no phantom broken definition shows up.
- When the definition's own file is broken or missing, the save is refused with the file's path and the reason, not "changed after this draft was loaded". The file is not overwritten.
- 8 files: 4 server source (+49 −27), 2 new or extended test files, 2 module documents. No web, schema or stored-data change.

**Route.** Small / Low, direct: implementation → API/E2E → Delivery. Architecture review, code review and test-code review: not required by the route.

**Proof.** API-REV-001 Pass, 96%. AC-001 to AC-006 proven on a running server, through GraphQL and on both edit pages; delivery verified them from the evidence. One figure in the report is corrected: the browser journey log holds 17 passing checks, not 19 (the other two lines are toast timings).

**Base.** `personal` had moved by 28 commits (application page language, the 1.5.22-beta.7 and SDK 0.10.0 releases; no file in common). Delivery merged it and ran the cheap gates, both typechecks included.

**Not tested.** macOS and Windows.

**Known limits.**

- Folders left by earlier refused saves are not removed (DEC-002). The definitions page lists each as broken, with its path, and the user can delete it.
- On the Team edit page the refusal is a toast that closes after 3 seconds (FU-003). On a Markdown error the message shows the path twice.

**Release.** None: no tag, version, publication or deployment (ticket constraint).

**To relay through the Solution Designer.** The merge commit and [follow-ups.md](follow-ups.md) (FU-001 to FU-003, none marked urgent) go to the Project Task Manager.

[Delivery](release-deployment-report.md) · [Docs](docs-sync-report.md) · [Validation](api-e2e-execution-coverage-report.md) · [Revision record](delivery-revision-record.md)
