# Implementation Revision Record — autobyteus-512

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture reviewer, design-review-report.md, round 2 | N/A | `Initial Baseline` | SR-003, SR-004, ARCH-REV-002 | Implemented; ready for code review |
| IR-002 | Architecture reviewer, design-review-report.md, ARCH-REV-003 | AR-006 | `Requirement change` | SR-005, ARCH-REV-003; prior CRR-001, CRR-002, API-REV-001 | Implemented; ready for code review |

## Revision Entries

### IR-001 — `search_memory` searches semantic and episodic memory

- Triggering role, report path, and round: architecture reviewer, [design-review-report.md](design-review-report.md), round 2 (Pass)
- Triggering finding IDs: N/A
- Classification: `Initial Baseline`
- Prior authoritative result: N/A
- Current authoritative result: implemented at `c4a51296db`; `Medium` / `High` confirmed
- Related solution revision IDs: SR-003, SR-004
- Related architecture-review revision IDs: ARCH-REV-002
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline or implementation revision is recorded: initial implementation handoff
- Approved behavior or requirement IDs affected: UC-001 to UC-005; REQ-001 to REQ-009
- Implementation delta: semantic memory search; two result groups and `memory_type`; approved description; past-work notes name episodic memory; `search` renamed to `searchEpisodicMemory`; docs and glossary
- Changed files or areas: `autobyteus-server-ts/src/{agent-tools/memory,memory-search,utils,agent-execution/prompt}`, its tests, docs, `GLOSSARY.md`
- Local validation and result: IMP-01 to IMP-09 pass; the one remaining red test is red on the base ([follow-ups.md](follow-ups.md) FU-001)
- Next recipient or routing: code review
- Remaining limitations or risks: AC-007 live run open; real embedding model not exercised; the accepted model-switch risk

### IR-002 — semantic search covers every agent's memory and names each owner

- Triggering role, report path, and round: architecture reviewer, [design-review-report.md](design-review-report.md), ARCH-REV-003 (Pass)
- Triggering finding IDs: AR-006 (Low)
- Classification: `Requirement change` (SR-005: Ryan changed whose documents the search covers)
- Prior authoritative result: SR-004 built, code review passed (CRR-001, CRR-002), API/E2E passed (API-REV-001)
- Current authoritative result: SR-005 implemented at `dd39e06de2`; `Medium` / `High` confirmed
- Related solution revision IDs: SR-005
- Related architecture-review revision IDs: ARCH-REV-003
- Related code-review revision IDs: CRR-001, CRR-002
- Related API/E2E revision IDs: API-REV-001
- Related delivery revision IDs: N/A
- Why this baseline or implementation revision is recorded: the approved behavior changed after validation, so the reviewed and validated result no longer holds for semantic search
- Approved behavior or requirement IDs affected: UC-001, UC-002; REQ-002, REQ-003, REQ-006; AC-001, AC-002, AC-008, AC-011; QR-001
- Implementation delta: every agent's folder searched, one meaning collection; `owner` replaces `scope`; `MemoryOwners`, `agentFolders`, `definitionIdOf`; `asking-agent.ts` removed; new description; AR-006 sentence removed; CR-001 and CR-002 resolved
- Changed files or areas: `autobyteus-server-ts/src/{memory-search,agent-memory,agent-tools/memory,built-in-agents/templates/model-router}`, unit, architecture and E2E tests (the API/E2E engineer's two `search_memory` files rewritten for the new behavior), docs, `GLOSSARY.md`
- Local validation and result: IMP-10 to IMP-17 pass, IMP-02 reused; the two red tests left are outside this change (FU-001, FU-003)
- Next recipient or routing: code review
- Remaining limitations or risks: AC-007 live run open; real embedding model not exercised; search cost on a large node not measured
