# Follow-ups — autobyteus-684

| ID | Found by | What, where | Evidence | Why outside | Urgent | Suggested Task | Sent |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-684-01 | Solution Designer | The stop probe's frame capture (`autobyteus-web/tests/e2e/fixtures/stop-generation-wire.mjs:33`, `KEEP`) leaves out `ROOT_EXECUTION_EVENT` frames, so a stall's recorded frames look as if nothing live arrived; that misled 654's FU-003 diagnosis | notes §1 | A test aid; the fix does not need it | No | Record `ROOT_EXECUTION_EVENT` frames (type and event kind only) in the stall evidence of the stop and send probes | |
| FU-684-02 | Solution Designer | MSP-82 and MSP-87 were red from 2026-11-24 (628 FU-002 named them) until this ticket: a red phone probe case that a delivery calls "known" can hide a regression for days | Task comment (PM) | Process, not code | No | Decide a rule: a whole-probe red that a ticket did not cause becomes its own Task within a day | |
