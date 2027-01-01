# Is the late tool record a fault of Grok or of our integration? (2027-01-01)

Real Grok CLI 2.0.31, grok-4.5, driven over ACP without AutoByteus (`probes/grok-acp-driver.mjs`, every message recorded, temporary home). The command writes a file when it starts and when it ends. Times are seconds after the prompt.

| Case | Call announced (no status) | Command started | `in_progress` | `completed` |
| --- | --- | --- | --- | --- |
| No approval, silent 15 s | 3.03 | 3.12 | never | 18.11 |
| No approval, prints every 4 s | 3.64 | 3.71 | 7.75, 11.77, 15.79, 19.79 (at each output) | 19.80 |
| No approval, two calls at once, 12 s | 2.92 and 3.00 | 3.00 and 3.06 | never | 15.01 and 15.05 |
| No approval, the command Grok asks about in approval mode | 3.71 | 3.82 | never | 11.86 |
| Approval mode, asked; approved at 10.09 | 4.05, request at 4.09 | 10.21 | never | 22.26 |
| Approval mode, not asked (Grok judged it harmless) | 7.03 | 7.10 | never | 22.13 |

- Grok uses `in_progress` to deliver output. It sends no message that a command has started. In approval mode `interaction_resolved` follows the approval.
- Without approval, the announcement came 0.06 to 0.11 s before the command started in every run, and Grok never asked.
- With approval, AutoByteus records the call at the approval already (`TOOL_APPROVED`, `runtime-memory-event-accumulator.ts`). A call Grok doesn't ask about stays late there too.

DeepSeek Harness 0.4.0-rc.2, the real program with a scripted local model, home files as the server writes them (`probes/dsh-acp-driver.mjs`): announced with `status: in_progress` at 0.07 s, command started at 0.13 s, completed at 10.19 s. It is not affected, through the same shared converter.

**Cause.** ACP reads a missing status as `pending`, "hasn't started running yet". Grok leaves it out while the command runs: Grok's deviation. Our shared converter is right. Our Grok profile doesn't make up for the deviation, though it could.

**Proof of the small fix.** With a stand-in that adds `in_progress` to Grok's announcement (`probes/grok-start-status-stand-in.cjs`) in front of the real CLI, the unchanged built server recorded the call at 2.5 s (announced at 2.32 s, command `sleep 20`, result at 23.7 s). Without it the record comes with the result (RT-03).

Not checked: MCP tools without approval, Grok's own hooks or rules that refuse a call, a Team or an Org (they use the same run backend).
