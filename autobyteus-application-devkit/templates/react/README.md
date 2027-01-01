# __APPLICATION_NAME__

A small Brief Studio in React and TypeScript. Enter a topic and choose **Write a brief**.
Ask for changes in chat, then **Approve** the draft. Choose **+ New brief** in the
list for a separate conversation. Deleting a brief also deletes its conversation.

## Run it

Use Node.js 22.12 or later and npm (or pnpm). If you created the project with
`--template`, run `npm install` first. Keep `pnpm-workspace.yaml`: it approves esbuild.

- `npm run install:app` checks, builds and links this project to the running AutoByteus on
  this Mac or Linux computer. Open it on the Applications page. Repeat to reload without
  losing your briefs. Keep the project where it is: AutoByteus uses the built folder.
- `npm run dev:studio` also installs each change. Reopen the application after a reload.
  Ctrl-C stops watching but leaves the application installed.
- `npm run dev` tries it separately in a browser using the installed AutoByteus engine
  and separate data. Use `npm run dev -- --no-open` to open the printed URL yourself.
- `npm run typecheck` checks both sides; `npm test` exercises the backend with a temporary
  database. `npm run build` writes `dist/importable-package`; `npm run validate` checks it.
  `npm start` runs the built application standalone.
- `npm run release` makes a file in `dist/` to share, not a publication. On another computer,
  in Docker or on Windows, install the file on the Applications page.

The writer uses Codex (`codex_app_server`, `gpt-6.1-terra`). Sign in to Codex on this
computer. If standalone reports the slot needs setup, check your sign-in or change
`defaultLaunchConfig.runtimeKind` and `llmModelIdentifier` in
`src/agents/brief-writer/agent-config.json` to a runtime and model available to you.
In AutoByteus you can also choose them in the application's launch settings.

## Three changes to try

1. Edit `src/agents/brief-writer/agent.md` to ask for a different style. Start a new brief.
2. Change `write_brief` in `src/backend/index.ts` to trim the title. Tools are declared
   in `application.json` and assigned in the agent config. The backend uses
   `brief-store.ts` and `migrations/` for the database; change its test too.
3. Edit the topic question in `src/frontend/App.tsx` or the appearance in `styles.css`.
   The page starts at `index.html`; Vite copies `public/` into the package. Plugins
   go in `vite.config.ts`; `autobyteus-app.config.ts` selects Vite and the source folders.

Edit source, not `dist/` or `.autobyteus/` (generated types and standalone data).
For a larger example with two agents see [Brief Studio](https://github.com/AutoByteus/autobyteus-workspace/tree/personal/applications/brief-studio).
