# Follow-ups

| ID | Found by | What is wrong, and where | Evidence | Why outside this ticket | Suggested Task | Urgent | Sent |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-001 | Solution Designer | A node that installs its own agent runtimes (the server image) can't get Grok 2.x: it installs Grok from npm, and npm has only 1.x (`agent-runtime-install-catalog.ts`, entry `grok`) | npm `@xai-official/grok` on 2026-12-20: `latest` 1.0.116, `alpha` 1.0.117 | The report is about a Mac. Moving a whole node to the vendor's new product line is a product decision and a new install source | Decide whether nodes that install their own runtimes should offer Grok 2.x, from the vendor's unified script, or wait until npm has it | No | |
| FU-002 | Solution Designer | A successful real switch from the button, and a signed-in AutoByteus agent run on Grok 2.x, were never tested by us | Only the signed-out commands and the ACP `initialize` were checked | Needs an account and quota; this Task forbids paid calls | With the founder's word, press Switch once with a signed-in Grok 1.x in an isolated home, then run the live Grok tests (`RUN_GROK_E2E`) on 2.x | No | |
