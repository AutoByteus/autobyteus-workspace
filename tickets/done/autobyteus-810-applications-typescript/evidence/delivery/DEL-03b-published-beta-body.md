## What you need to do

- **If you used computers with Docker Desktop (they were in beta): install Computer Engine.** Open **Settings → Extensions → Computer Engine** and press **Install** (about 1 GB). Computers no longer use Docker Desktop, even when it is running.
- **At the first start after this update**, the computers that ran in Docker Desktop are removed once: their records, their paired entries and their containers in Docker Desktop. Their result folders are kept, and Docker nodes and every other container in Docker Desktop are not touched. If Docker Desktop does not answer at that start, the node records a warning that names the containers to remove by hand in Docker Desktop (their names start with `autobyteus-cmp_`); it does not ask again, and the node never calls Docker Desktop afterwards.

## What's New

- **Computers no longer need Docker Desktop.** Agents' computers (the disposable Linux desktops with a browser that an agent creates with `create_computer`) now run in the **Computer Engine**, an extension you turn on in **Settings → Extensions**. One Install downloads everything a computer needs, with no administrator password and no restart. This version supports Apple silicon Macs; it uses about 4 GB of disk after a download of about 1 GB, runs only while a computer needs it, and Remove frees it all.
- **A turn that ends in an error shows what happened, and you can continue it.** A failed turn is one card where it happened, with the runtime's message and what to do next, on the desktop and the phone; the run reads "Error" instead of "Offline" or "Stopped"; **Continue** starts a new turn on the same run, and **Switch model** changes the model and continues in one step.

### Applications in TypeScript

- **Applications are written, checked and run in TypeScript, with the commands you use in any TypeScript project.** A new application (`npx @autobyteus/application-devkit create`) comes with `typecheck`, `build`, `dev`, `test` and `release` scripts and four small `tsconfig` files: the settings they share, one program for the page (browser types), one for the backend (Node types), and the file that names the two programs. `typecheck` and `build` stop on a type error and name the file and line. `dev` shows type errors in its terminal as you save, and keeps reloading the application while you fix them. A project without a `tsconfig.json` is not checked and builds as before.
- **The page's calls to its backend are typed from the backend itself.** Import the backend's definition as a type in the page; a misspelled query or command name, a wrong or missing input field, and the shape of the answer (a date arrives as text, as it does over the wire) are checked by the compiler. A query or command handler can declare its input type; `defineApplication` keeps it.
- **Agent-tool inputs and settings are typed from `application.json`.** A tool handler sees the input its `application.json` schema declares (a required `title`, an optional `count`), and `context.configuration` reads only the settings the file declares, with the right type (a choice is the union of its options). Every value you read from a setting can be `null`: AutoByteus answers `null` for a saved value that no longer fits its declaration (for example after an update removed an option), also when the field has a default, so the types say so and the guide shows the one-line `??` check. The declarations are generated into the project (`.autobyteus/types/`, ignored by git) and refreshed by every command and on every change during `dev`.
- **Test a backend handler like any other function.** The starter has a `test` script and an example test in TypeScript. `createTestHandlerContext` (from `@autobyteus/application-backend-sdk/testing`) builds a handler context with only the parts your test needs (for example just `storage`).
- **One command makes the file you share.** `release` type-checks the project, runs the package checks and writes `dist/<app-id>-<version>.tar.gz` (the version comes from your `package.json`), then prints the file's path, its sha256 and a listing entry with `version`, `packageUrl` (to fill in) and `requires`. It refuses a type error, a failed check, or a version that is not `x.y.z`, and says why. AutoByteus installs that file through **Install from file or folder**.
- **A backend error shows where it happened.** When a handler throws, its stack, with your `.ts` files and lines and with secrets removed, is written to the application's `logs/worker.stderr.log` and, when you run `dev` or `start`, to that terminal. The page still gets the message only, as before. A `build` carries no source maps, so a package you share contains no source; `pack --source-maps` adds them when you ask.
- **`autobyteus-app.config.ts`.** The devkit reads its configuration from a TypeScript file; an `autobyteus-app.config.mjs` still works. A project with both is refused, and the message names both files.
- **The examples are TypeScript, front and back.** Brief Studio, Socratic Math Teacher and Computer Desk are checked by `typecheck`, have `test` scripts, and their pages are written in TypeScript. Computer Desk uses the typed page calls, and Brief Studio's agent tool is typed from its declaration.

#### Also in this version

- The application developer guide has a TypeScript section (the `tsconfig` layout, shared types, Node types in the page program and what that means, React and TSX, declared inputs that are **not** validated at run time, the `null` check on settings, and tests) and a **Release it** section that replaces the hand-made `tar` and checksum steps. The devkit's and the SDK packages' READMEs say the same.

## For app developers

- Application SDK 0.3.0 (the four `@autobyteus/application-*` packages on npm, published with this release) carries these changes. It is a new minor version because the handler types changed: a handler's input and result are now typed by the definition, and code that used the old, unused type parameters must drop them. Existing applications build and run unchanged: nothing runs or is validated differently, no contract version changes, and an untyped handler still compiles. The devkit refuses an AutoByteus older than 1.5.16-beta.6. To type-check an existing project, copy the starter's four `tsconfig` files and its `typecheck` and `test` scripts.
- The `reason` of `COMPUTER_REMOVED` gains `computer_engine_stopped` (see the Computer Engine entry of this release); the SDK lists it.

## Not changed

- The package format, the manifest, the contract versions and what AutoByteus runs. Type information is removed when an application is built; the installed package is compiled JavaScript.

## Not checked automatically

- Source maps for a handler's `.ts` lines were proven in the AutoByteus desktop app on macOS (Apple silicon). Windows and Linux use the same Electron and Node feature and were not run.

**Full Changelog**: https://github.com/AutoByteus/autobyteus-workspace/compare/v1.5.16-beta.5...v1.5.16-beta.6

