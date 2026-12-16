# Follow-ups · autobyteus-119

| ID | Found by (role, document) | What is wrong, where | Evidence | Why it is outside this ticket | Urgent (`Yes`/`No`) | Suggested Task description | Sent (to, date) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-001 | Implementation, IR-001 | In the separate, untouched M/stories.py module, line 3 imports Refused and addr_of_def without reading either. | [IMP-01 AST](evidence/IMP-01-oracle.log), [IMP-02 callers](evidence/IMP-02-refs.log); consumers import STORIES or standalone, not these names. | No effect on the fixture or new-run result. Only model.py and the generated JSON are in SR-002. | No | Remove only the two unused imports from tickets/done/delegated-copies-outlive-delegator-461/evidence/collaboration-model/stories.py; verify identical exports and rendered text without writing the archived documents. | Not sent: absorbed into this ticket by SR-003 (DEC-005; the model folder is one module), Solution Designer, 2026-12-15 |
