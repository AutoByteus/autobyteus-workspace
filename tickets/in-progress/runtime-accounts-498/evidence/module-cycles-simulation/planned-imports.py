import os, sys
root = sys.argv[1] + "/autobyteus-server-ts/src/"
def rel(frm, to):
    r = os.path.relpath(root + to, os.path.dirname(root + frm))
    if not r.startswith("."): r = "./" + r
    return r[:-3] + ".js"
def new(path, imports=(), typeimports=()):
    os.makedirs(os.path.dirname(root + path), exist_ok=True)
    with open(root + path, "w") as f:
        for t in imports: f.write(f'import "{rel(path, t)}";\n')
        for t in typeimports: f.write(f'import type {{}} from "{rel(path, t)}";\n')
        f.write("export const stub = 1;\n")
def add(path, imports=(), typeimports=()):
    assert os.path.exists(root + path), path
    with open(root + path, "a") as f:
        for t in imports: f.write(f'\nimport "{rel(path, t)}";\n')
        for t in typeimports: f.write(f'\nimport type {{}} from "{rel(path, t)}";\n')
LEAF = "runtime-management/runtime-credentials/runtime-credential-env.ts"
RA = "runtime-management/runtime-accounts/"
new(LEAF)
new(RA + "account-folders/runtime-account-folder.ts")
new(RA + "account-folders/link-shared-entries.ts")
for k in ["claude", "codex", "grok", "antigravity"]:
    new(RA + f"account-folders/{k}-account-folder.ts", [RA + "account-folders/runtime-account-folder.ts", RA + "account-folders/link-shared-entries.ts", LEAF])
new(RA + "runtime-account-types.ts")
new(RA + "runtime-accounts-file.ts", [RA + "runtime-account-types.ts"])
new(RA + "runtime-accounts.ts", [RA + "runtime-accounts-file.ts", RA + "runtime-account-types.ts", RA + "account-folders/runtime-account-folder.ts",
    RA + "account-folders/claude-account-folder.ts", RA + "account-folders/codex-account-folder.ts", RA + "account-folders/grok-account-folder.ts", RA + "account-folders/antigravity-account-folder.ts"])
for f in ["runtime-management/claude/client/claude-sdk-spawn-environment.ts", "runtime-management/codex/client/codex-app-server-launch-config.ts",
          "runtime-management/grok/grok-build-launch-profile.ts", "runtime-management/antigravity-relay-launch.ts"]:
    add(f, [LEAF])
RAT = RA + "runtime-accounts.ts"
users = ["runtime-management/agent-runtimes/agent-runtime-status-service.ts", "runtime-management/agent-runtimes/agent-runtime-sign-in-reader.ts",
  "runtime-management/agent-runtimes/strategies/claude-agent-runtime-strategy.ts", "runtime-management/agent-runtimes/strategies/codex-agent-runtime-strategy.ts",
  "runtime-management/agent-runtimes/strategies/grok-agent-runtime-strategy.ts", "runtime-management/agent-runtimes/strategies/antigravity-agent-runtime-strategy.ts",
  "available-agent-runtimes/available-agent-runtimes-service.ts", "runtime-management/claude/client/claude-sdk-client.ts",
  "runtime-management/codex/client/codex-app-server-client-manager.ts", "runtime-management/acp/acp-agent-launch-profile.ts",
  "runtime-management/acp/acp-discovery-handshake.ts", "runtime-management/grok/grok-build-launch-profile.ts",
  "agent-execution/backends/claude/session/claude-session-query-options.ts", "agent-execution/backends/codex/thread/codex-thread-manager.ts",
  "agent-execution/backends/acp/session/acp-session-launcher.ts", "agent-execution/backends/antigravity/backend/agy-agent-run-backend-factory.ts"]
for u in users: add(u, [RAT])
MOVER = "agent-execution/services/runtime-account-run-mover.ts"
new(MOVER)
for o in ["standalone-agent-run-root/services/standalone-root-message-delivery.ts", "agent-collaboration/execution/backends/configured-agent-execution-handle.ts",
          "agent-execution/services/standalone-agent-run-lifecycle-service.ts"]:
    add(o, [], [MOVER])
# constructors of the mover (value imports)
add("agent-execution/services/agent-run-service.ts", [], [MOVER])
for c in ["compositions/collaboration-composition.ts", "compositions/agent-runtime-status-composition.ts", "compositions/build-studio-server.ts"]:
    add(c, [MOVER, RAT, "agent-execution/services/busy-runs.ts"])
print("ok")
