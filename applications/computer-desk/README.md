# Computer Desk

A very small sample of computers for applications (autobyteus-752): one agent creates and uses computers, the page
lists them and shows a screen, and the backend records their ready and removed events.

- `src/agents/computer-desk-agent/`: the agent. Its `agent-config.json` ticks the Computer Engine
  (`"extensionIds": ["computer-engine"]`), which gives it the computer tools (`create_computer`, `run_in_computer`,
  `destroy_computer` and the rest) and their skill, `autobyteus-computers`.
- `src/backend/index.ts`:
  - command `ask` sends the prompt to the agent (it starts the agent's run on the first prompt);
  - command `removeComputer` removes a computer with `context.computers.remove` (`removed_by_application`);
  - `eventHandlers.computerReady` and `computerRemoved` record each event once (by `eventId`) and notify the page
    (`computers.changed`);
  - query `computerEvents` returns the recorded events, newest first.
- `application.json`: `"requiredExtensions": ["computer-engine"]`, so AutoByteus says on the application's page when the
  Computer Engine is not ready. The page asks too: on Send it reads `applicationClient.requiredExtensions.list()` and,
  when something is missing, says it there instead of asking the agent.
- `src/frontend/app.ts`: a prompt box, the list from `applicationClient.computers.list()` (with Show and Remove), the
  chosen computer in the SDK's ready-made viewer (`mountComputerViewer` from
  `@autobyteus/application-frontend-sdk/computer-viewer`), and the events the backend received. The viewer has the
  screen, Take over / Give back, Maximize and what is said when the screen ends; the page keeps none of that. On a paired
  phone, Take over, Maximize or a tap on the picture open AutoByteus's viewer of the computer, and leaving it brings the
  picture back in View only.

Computers need AutoByteus Studio on an Apple silicon Mac with the Computer Engine installed (Settings → Extensions).
Develop it in Studio:

```bash
pnpm build
pnpm dev:studio
```

`pnpm typecheck` checks the backend (Node) and the page (DOM) as the starter's `tsconfig.json` layout does; `pnpm build`
type-checks before it packs. The page's `backend.query` and `backend.command` calls are typed from the backend
(`startApplication<typeof backend>`). `pnpm test` runs the backend handler tests (`src/backend/index.test.ts`).

On a standalone host (`pnpm dev`) the page shows "Computers need AutoByteus Studio.", and Send says "computer-engine is
not available here." (that host knows an extension only by its id) and asks nothing of the agent. See "Computers" in [`docs/custom-application-development.md`](../../docs/custom-application-development.md).
