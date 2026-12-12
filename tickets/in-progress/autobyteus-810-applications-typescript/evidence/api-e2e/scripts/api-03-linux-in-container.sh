#!/bin/bash
# API-03L (AC-013 on Linux): inside a throwaway node:22-bookworm container (linux/arm64). Fresh depth-1 fetch of the commit under
# test from the repository mounted read-only at /src.git; frozen install; the devkit's test:engine-config with the
# repository's scripted runtime CLI as `agy` (agy-account=signedIn); then the bare-Escape "before Enter" case alone 3x.
set -uo pipefail
COMMIT=$1
echo "# API-03L $(uname -srm); $(. /etc/os-release; echo $PRETTY_NAME); node $(node -v); python $(python3 -V 2>&1); commit $COMMIT; $(date -u)"
git config --global --add safe.directory '*'
git init -q /w/clone && cd /w/clone && git fetch -q --depth 1 file:///src.git "$COMMIT" && git checkout -q FETCH_HEAD || { echo "CLONE FAILED"; exit 2; }
echo "HEAD $(git log --oneline -1)"
npm i -g -s pnpm@10.28.2 >/dev/null 2>&1; echo "pnpm $(pnpm -v)"
pnpm install --frozen-lockfile > /out/linux-install.log 2>&1; echo "install exit $?"
mkdir -p /w/fake/link /w/fake/bin /w/fake/state
ln -s /w/clone/autobyteus-server-ts/tests/fixtures/agent-runtimes-fake-cli.mjs /w/fake/link/agy
printf 'signedIn' > /w/fake/state/agy-account
printf '#!/bin/bash\nexport FAKE_RUNTIME_STATE_DIR=/w/fake/state\nexec node /w/fake/link/agy "$@"\n' > /w/fake/bin/agy; chmod +x /w/fake/bin/agy
export PATH=/w/fake/bin:$PATH; echo "which agy: $(which agy)"
echo "== test:engine-config (whole run)"
pnpm -C autobyteus-application-devkit test:engine-config 2>&1 | grep -vE "^\s*$" ; echo "== test:engine-config exit ${PIPESTATUS[0]}"
cd autobyteus-application-devkit
for i in 1 2 3; do echo "## alone run $i"; node --test --test-name-pattern="before Enter: the line still ends there" tests/application-config-terminal.test.mjs 2>&1 | grep -E "^(ok|not ok|# (tests|pass|fail))|Errno"; done
echo "== API-03L done $(date -u)"
