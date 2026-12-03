HOME=/root CODEX_HOME=/root/.codex node /tmp/ab45/real-engine-probe.mjs 2>&1 | grep -E "^(installation|validate|host ready|GET /|IPC stop|connection refused|second stop|Using the)"
echo "probe exit=${PIPESTATUS[0]}"
echo "engine runner processes left: $(ps -eo args= | grep -c '[a]utobyteus-engine-runner' || true)"
