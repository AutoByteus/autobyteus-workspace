# J-CL: what the app's composer does while an agent is running
# command: isolated app (pnpm --silent isolated-app start --build), Chat view, Claude Agent SDK claude-sonnet-5-6; sent the 150 s command from the composer; 17 s later typed 'What is 17 + 25? Answer now. Your command stays valid.' into the composer and pressed Enter
# commit: 3d220edb446b5bde436bf842a33ad10dbfe0cbb0 (product code unchanged; the branch changes nothing under autobyteus-web)
# env: macOS 25.6.0, worktree desktop build, claude 2.1.357 (Claude Code)
# date: 2026-12-24T14:43:55Z
# case: J-CL

## Observed
- While the run shows Running the composer's only button is Stop (J-CL-composer-running-only-stop.png). With text typed there is still no Send button.
- Enter was pressed at 14:41:50.978 UTC. Claude's session record shows the running Bash call stopped at 14:41:50.986 and '[Request interrupted by user for tool use]'. The run went Idle, the command was stopped, the typed text stayed in the box (J-CL-composer-enter-stopped-run.png).

## Claude session record (extract)
14:41:31.709 user text: Use your Bash tool in the foreground (run_in_background false, timeout 600000) to run exactly this command, and tell me its last line when it ends: python3 -c "import time; [(print('tick', i, flush=True), time.sleep(1)) for i in range(1, 151)]; print('ALL-DONE-CL1')"
14:41:33.193 assistant tool_use Bash {"command": "python3 -c \"import time; [(print('tick', i, flush=True), time.sleep(1)) for i in range(1, 151)]; print('ALL-DONE-CL1')\"", "timeout": 600000, "run_in_background": false}
14:41:50.986 user tool_result: The user doesn't want to proceed with this tool use. The tool use was rejected (eg. if it was a file edit, the new_string was NOT written to the file). STOP what you are doing and wait for the user to tell you how to proceed. Correction to the text above: this call was stopped while running, not refused before it ran. It may have run in part or in full, and its changes may have been wri
14:41:50.987 user text: [Request interrupted by user for tool use]

## Code
autobyteus-web/services/runSubmission/agentPrimaryAction.ts:
29:  if (input.status === AgentStatus.Running) {
30-    return input.interruptPending ? { kind: 'stopping', enabled: false } : { kind: 'interrupt', enabled: true };
autobyteus-web/components/agentInput/AgentUserInputTextArea.vue:
381:  if (event.key === 'Enter' && !event.shiftKey && !event.ctrlKey && !event.altKey) {
382-    event.preventDefault();
383-    handlePrimaryAction();
That composer is the only one for an open run (ChatComposer.vue starts a new chat).
