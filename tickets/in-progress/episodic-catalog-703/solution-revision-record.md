# Solution Revision Record

## Revision Index

| Revision ID | Entry Point / Trigger | Prior Result | Current Result | Affected Canonical Artifacts |
| --- | --- | --- | --- | --- |
| SR-001 | Task autobyteus-703 from `/project_task_manager` (2026-12-03) | N/A | Lead: since autobyteus-29 an Org's agent is a unit run of its own, attributed by its own metadata, so EC-06's damaged Org tree no longer hides it. Likely test drift, to prove by bisect. Six wording items. Small / Low, direct | all |
| SR-002 | PM correction (2026-12-03): the five TESTING.md wordings were approved in the founder's name, which only the founder can give | Six wording items in one docs commit | Only the `TaskRoot.topRun` comment goes with 703; the five TESTING.md items are held until the PM passes the founder's answer. 703's own fix unchanged | requirements-doc (REQ-003, AC-004, scope), design-spec (step 5, Change Scope), investigation-notes |
