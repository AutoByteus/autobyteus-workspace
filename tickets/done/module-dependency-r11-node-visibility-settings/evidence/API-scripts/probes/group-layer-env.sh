set -u
# usage: group-layer-env.sh GROUP LAYER : like group-layer.sh with the scripted AGY fixture env (fixture in the repo, no real provider)
export RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=$PWD/autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs
exec bash /tmp/api106r11/probes/group-layer.sh "$@"
