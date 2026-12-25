# Implementation Revision Record: autobyteus-69

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, `solution-handoff.md` | N/A | `Initial Baseline` | `SR-001`, `SR-002` | Implemented; ready for API/E2E |

## Revision Entries

### IR-001 — The run list decides only about the rows it holds

- Triggering role, report path, and round: Solution Designer, `solution-handoff.md`, first round
- Triggering finding IDs: N/A
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: implemented; `Small` / `Low` confirmed
- Related solution revision IDs: `SR-001`, `SR-002`
- Related architecture-review / code-review / API/E2E / delivery revision IDs: `N/A`
- Why recorded: initial implementation baseline
- Approved behavior or requirement IDs affected: REQ-001 to REQ-005; UC-001 to UC-009
- Implementation delta: the list refresh acts only on listed runs (D-1) and Teams (D-2); shared helper `flattenWorkspaceAgentRuns`
- Changed files or areas: `autobyteus-web/stores/{runHistoryLoadActions,runHistoryStoreSupport,topLevelRunSources}.ts`; one new and one updated spec; two docs. Commits `c2a7a99784`, `fb933883d7`
- Local validation and result: new spec failing before and passing after; R1-R11 right on the real system; typechecks and gates pass; the red tests left are on the base (FU-003, FU-004, FU-27-10, autobyteus-823 FU-001). Details: `implementation-handoff.md`, Checks Run
- Next recipient or routing: `/api_e2e_engineer` (direct route)
- Remaining limitations or risks: an unlisted run keeps its connection after it ended, and retries a lost one only on its stream's own schedule; phone and packaged app not checked
