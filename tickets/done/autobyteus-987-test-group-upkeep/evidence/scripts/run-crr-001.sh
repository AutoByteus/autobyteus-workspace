out=$1; cd $2; f() { git ls-files | grep -E "/$1$" | grep -v tickets; }
step() { local n=$1; shift; h=$(cd "$(mktemp -d)" && pwd -P); env -i PATH="$PATH" HOME="$h" USER=$USER TMPDIR=$TMPDIR "$@" > $out/$n.log 2>&1; echo "$n $?"; rm -rf "$h"; }
x=$(f 'AboutSettingsManager(\.autoCheck)?\.spec\.ts' | sed 's#^autobyteus-web/##'); step about pnpm -C autobyteus-web test:nuxt $x --run --reporter=default --reporter=json --outputFile.json=$out/about.json
x=$(f 'agent-org-role-labels-probe.mjs'); step probe-roles pnpm -C autobyteus-web exec node ${x#*/} --output-dir=$out/roles
x=$(f '(model-routing-settings|agent-runtimes-now)-probe.mjs'); step probe-now pnpm -C autobyteus-web exec node ${x#*/} --output-dir=$out/now
