# Solution Revision Record

## Revision Index

| Revision ID | Entry Point / Trigger | Prior Result | Current Result | Affected Canonical Artifacts |
| --- | --- | --- | --- | --- |
| SR-001 | Task autobyteus-703 from `/project_task_manager` (2026-12-03) | N/A | Lead: since autobyteus-29 an Org's agent is a unit run of its own, attributed by its own metadata, so EC-06's damaged Org tree no longer hides it. Likely test drift, to prove by bisect. Six wording items. Small / Low, direct | all |
| SR-002 | PM correction (2026-12-03): the five TESTING.md wordings were approved in the founder's name, which only the founder can give | Six wording items in one docs commit | Only the `TaskRoot.topRun` comment goes with 703; the five TESTING.md items are held until the PM passes the founder's answer. 703's own fix unchanged | requirements-doc (REQ-003, AC-004, scope), design-spec (step 5, Change Scope), investigation-notes |
| SR-003 | Design Impact IR-001 from `/implementation_engineer` (EC-05 product-side) | EC-05 cause unknown; Small / Low | Cause: a journal change in an Org unit's folder (under `agents/` since 29) refreshes an agent root, and scoped discovery names the unit by its definition, not as the Org member the start pass names. Rule REQ-004: a folder's record does not depend on scope; `rootOf` returns the full pass's root. EC-06 decision (test drift, fixed in `aca4db437e`) accepted. Medium / Low, direct. Approved within the Task's direction ("fix the product with a red test first") | requirements-doc (REQ-004, AC-006), design-spec (SR-003 section, Change Scope) |
