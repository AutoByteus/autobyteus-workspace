## What you need to do

- For the new terminal commands, use Application SDK 0.12.0 and the compatible AutoByteus version listed in the [developer guide](https://github.com/AutoByteus/autobyteus-workspace/blob/personal/docs/custom-application-development.md#versions-and-compatibility). The terminal commands become available when SDK 0.12.0 is on npm.
- In scripts, specify `--template react` or `--template vue` instead of `basic`. Remove `--studio-url`. Terminal installation connects to AutoByteus on the same Mac or Linux computer, under the same account. For Windows, Docker or a different computer, use `npm run release` and install the file on the destination.

## What's New

- Start with `npm create @autobyteus/app@latest my-app` or `pnpm create @autobyteus/app my-app`. Pick React or Vue, name your application and choose whether to install it in AutoByteus. Both TypeScript projects include a page, a backend and a writing agent. Draft a brief, revise it in chat and approve it. Each brief has its own conversation.
- Try changes in a browser with `npm run dev`. Use `npm run install:app` to install a build, or `npm run dev:studio` to reload on save. Reopen the application to see changes. The Applications page checks for new installations when you switch back to it.

## Improvements

- The templates use the project's Vite configuration and plugins. Type checks include React and Vue pages, including expressions in Vue templates. Existing projects can keep the default esbuild builder.

## Fixes

- If AutoByteus cannot use an updated application, the terminal shows the reason. Correct the problem and reload to use the application again with its data intact.
