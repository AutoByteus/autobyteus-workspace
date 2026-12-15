set -u
# API-12: can the gated container e2e run here? what it needs, what exists
F=tests/e2e/runtime/runtime-management/agent-runtime-node-installs-container.e2e.test.ts
echo "=== what the file's gate needs (from its header): RUN_NODE_INSTALLS_CONTAINER_E2E=1, Docker, NODE_INSTALLS_CONTAINER_SERVER_PACKAGE (built with docker buildx), the image autobyteus/autobyteus-server:beta, the network (npm, nodejs.org, the vendors)"
grep -n -E "^const GATE|describe\.(skip|skipIf)|GATE \?|GATE\)" autobyteus-server-ts/$F | cut -c1-200
echo "=== Docker CLI and daemon in this sandbox"
echo "command -v docker: $(command -v docker || echo 'not found')"; echo "docker in PATH folders: $(for d in $(echo $PATH | tr ':' ' '); do [ -e $d/docker ] && echo $d/docker; done)<end>"
for s in /var/run/docker.sock /run/docker.sock; do if [ -e $s ]; then echo "PRESENT $s"; else echo "absent  $s"; fi; done
echo "env of this sandbox has RUN_NODE_INSTALLS_CONTAINER_E2E: $(env | grep -c '^RUN_NODE_INSTALLS_CONTAINER_E2E=')  NODE_INSTALLS_CONTAINER_SERVER_PACKAGE: $(env | grep -c '^NODE_INSTALLS_CONTAINER_SERVER_PACKAGE=')"
echo "=== network in this sandbox (loopback only): $(ip -br link show up | tr -s ' ' | tr '\n' ';'); routes: '$(ip route list)'"
echo "=== the file as the repository runs it, without the gate: it must report skipped, not passed"
pnpm -C autobyteus-server-ts exec vitest run $F --no-watch --reporter=verbose 2>&1 | grep -a -E "Test Files|Tests |↓|✓|×" | sed -E 's/^\s+//' | cut -c1-200
echo "=== does the file import the changed fixtures file? $(grep -c 'node-installs-fixtures' autobyteus-server-ts/$F) (0 = no)"
