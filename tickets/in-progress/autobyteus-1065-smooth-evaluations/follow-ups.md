# Follow-ups

| ID | What is wrong or missing, and where | Evidence | Why outside this ticket | Suggested Task | Urgent | Sent |
| --- | --- | --- | --- | --- | --- | --- |
| FU-001 | The package list in Settings counts shared agents, Team agents, Teams and applications, but not Agent Orgs. A package with only Orgs, importable after this ticket, reads as all zeros | `autobyteus-web/components/settings/AgentPackagesManager.vue:35`; `buildPackageSummary` in `package-root-summary.ts` | Shown text in the app's Settings; this ticket is about evaluations | Count Agent Orgs in the package summary and show them in the list | no | |
