# Native accepted-input history integration

Run from the workspace root:

```sh
pnpm test:native-input-history
```

This workspace-owned harness composes two independent product boundaries:

- native/server input acceptance, raw history, pending FIFO, and the run's stream (sequence, snapshot and handler);
- the renderer's stream service, snapshot application and conversation feed with its pending tray.

Between them only the socket is replaced, so what a page shows is what it would show.

The dependency direction is **workspace harness → native/server and web**.
No web source, local test, setup or configuration imports this harness or the
core through it. The harness explicitly imports core runtime classes itself;
it is not a core re-export for web tests. The existing mandatory web guard and
its scan remain unchanged, and the root command runs it before the harness.

The config reuses the installed renderer Nuxt test environment and its setup
files, but selects only this external harness. Dependency deduplication shares
test tools, Pinia and presentation contracts with that environment; it does
not alias the core. No production dependency or workspace install change.
Ordinary web tests still use their normal config and supported contract input.

Use current core `dist` outputs (build changed core source first). The server's
native recovery fixture produces fresh serialized accepted input. Models,
provisioning, Apollo and the Team member lookup are controlled. It runs for a
run's own page and for a Team member's page (its own stream, named with its
Team). It checks that held A and queued B each show once however often the page
is opened, with A's files and time, that opening sends nothing, and that a new C
authorizes recovery and A/B/C are consumed once.

A held input whose turn has started is a row of the conversation with no mark of
its own; the page knows the run waits from its recoverable block
(autobyteus-688 C-3). An input not yet in a turn waits after the rows.

API-owned native fixtures and fakes are imported read-only. Temporary runs/memory are
closed by the fixture. No old capture is patched or used as the acceptance
oracle. This is narrow in-process coverage, not a packaged renderer reload,
HTTP/WS, external-provider or complete desktop-build signoff.
