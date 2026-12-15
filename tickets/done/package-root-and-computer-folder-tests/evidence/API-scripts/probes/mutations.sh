set -u
export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=safe.directory GIT_CONFIG_VALUE_0='*'
echo "=== environment: uid $(id -u), $(grep CapEff /proc/self/status), HEAD $(git rev-parse HEAD)"
python3 -I /tmp/api109r14/probes/mutants.py "$@"
