# Probe only (scratch clone): a product-side candidate: "ready" is printed after the watcher and the shutdown handlers are up.
import sys
p = sys.argv[1] + '/autobyteus-application-devkit/src/development/standalone-development-session.ts'
s = open(p, encoding='utf-8').read()
def sub(old, new):
    global s
    assert s.count(old) == 1, old
    s = s.replace(old, new)
sub("    console.log(`Standalone application ready: ${host.url}`);\n", "    readyUrl = host.url;\n    if (watcher) console.log(`Standalone application ready: ${host.url}`);\n")
sub("  let closePromise: Promise<void> | null = null;\n", "  let closePromise: Promise<void> | null = null;\n  let readyUrl = '';\n")
sub("    await waitForDevelopmentShutdown(closeSession, ENGINE_COMMAND_SHUTDOWN_BUDGET_MS);\n", "    const shutdown = waitForDevelopmentShutdown(closeSession, ENGINE_COMMAND_SHUTDOWN_BUDGET_MS);\n    console.log(`Standalone application ready: ${readyUrl}`);\n    await shutdown;\n")
open(p, 'w', encoding='utf-8').write(s)
