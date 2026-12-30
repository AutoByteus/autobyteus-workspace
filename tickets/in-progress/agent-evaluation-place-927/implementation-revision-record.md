# Implementation Revision Record — autobyteus-927, part 1

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | architecture reviewer, `design-review-report.md`, round 3 (`Pass`) | N/A | `Initial Baseline` | `SR-047`, `SR-049`, `ARCH-REV-003` | Implemented; ready for source review |
| IR-002 | code reviewer, `code-review-report.md`, rounds 1 and 2; architecture reviewer, `design-review-report.md`, round 5 | CR-001..004, AR-017 | `Design Impact` (CRR-002), answered by SR-053 | `SR-053`, `ARCH-REV-005`, `CRR-001`, `CRR-002`, `API-REV-001` | Implemented; held for `SR-054` |

## Revision Entries

### IR-001 — the evaluation instance tools

- Triggering role, report path, and round: architecture reviewer, `design-review-report.md`, round 3
- Triggering finding IDs: `N/A`
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: implemented; `Medium` / `High`; route: code review
- Related solution revision IDs: `SR-047`, `SR-049`
- Related architecture-review revision IDs: `ARCH-REV-003` (its Low, AR-013, followed: the environment table is applied)
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Why this baseline or implementation revision is recorded: first implementation handoff
- Approved behavior or requirement IDs affected: REQ-012, REQ-016, REQ-023; AC-012, AC-013, AC-023, AC-025
- Implementation delta: new area `src/evaluation-instances/`; the tools `start_evaluation_instance` and
  `stop_evaluation_instance` for every runtime; a broken parent channel stops a server; module document, node access
  model, glossary and test catalog
- Changed files or areas: `autobyteus-server-ts/` (source, tests, docs), `GLOSSARY.md`, `TEST-CATALOG.md`. Commits
  `8c5c6bb348..6d5ade92b9`
- Local validation and result: `implementation-handoff.md`, Checks Run (IMP-01 to IMP-17)
- Next recipient or routing: `/code_reviewer`
- Remaining limitations or risks: Windows untried; added accounts and a copied real key untried; test prompts are taken
  out of a Grok history file that also holds the user's lines (handoff, "Choices Made Beyond The Design", 2)

### IR-002 — chats only, and a reason in the refusal (SR-053)

- Triggering role, report path, and round: architecture reviewer, `design-review-report.md`, round 5, after
  `code-review-report.md` round 2 (API/E2E failure origin)
- Triggering finding IDs: CR-004 (API-22: a tested Grok agent's long output stays) and CR-001 to CR-003; AR-017
- Classification: `Design Impact` (CR-004), decided by the user (DEC-040): leave files we do not control
- Prior authoritative result: IR-001 passed source review (CRR-001, 9.9/10); API/E2E failed API-22 (API-REV-001)
- Current authoritative result: implemented; `Medium` / `High`; held before source review because of `SR-054`
- Related solution revision IDs: `SR-053` (`SR-051` and `SR-052` withdrawn; nothing was built from them)
- Related architecture-review revision IDs: `ARCH-REV-005` (its Low, AR-017, followed in the module document)
- Related code-review revision IDs: `CRR-001`, `CRR-002`
- Related API/E2E revision IDs: `API-REV-001`
- Related delivery revision IDs: `N/A`
- Why this baseline or implementation revision is recorded: the approved design changed after the first handoff
- Approved behavior or requirement IDs affected: AC-012, REQ-012, REQ-016
- Implementation delta:
  - `vendor-chat-removal.ts`: `removeGrokPrompts`, `chatIdOf` and their test are out; the source equals its form before
    them, plus one header sentence
  - `evaluation-instances.ts`, `evaluation-instance-tool-contract.ts`: `EVALUATION_INSTANCE_UNAVAILABLE` names its reason
    (CR-001)
  - `agent_tools_mcp_server.md` lists the two tools (CR-002); `evaluation_instances.md` says the rule and what stays
    (CR-003, AR-017)
  - one type line in API/E2E's lifecycle E2E, which failed the server typecheck gate
  - `follow-ups.md`: FU-005
- Changed files or areas: commits `6a9c931d61`, `562f897c63`
- Local validation and result: `implementation-handoff.md`, Checks Run (IMP-18 to IMP-24), all pass
- Next recipient or routing: the architecture reviewer is told (who gave this task); no source-review handoff until
  SR-054 passes architecture review and is built
- Found for SR-054: `STOP_EVALUATION_INSTANCE_TOOL_DESCRIPTION` says the stop deletes "the chats its test runs made";
  its change list does not name the tool text
- Remaining limitations or risks: the changed code has not run with a vendor runtime, in the built app or in E2E; API-22
  is to be run again with its new expectation; DEC-039 (force quit) holds delivery and waits for the user
