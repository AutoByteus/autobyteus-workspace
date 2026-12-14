set -u
BASE=2bd95c6998750fdf118f10490f58db23273f50f1; HEADSHA=655c6c05bd81de64a19e734174951feda9fd465d
K=autobyteus-application-devkit
back() { rm -rf $K/dist; git checkout -q --detach $HEADSHA; pnpm -C $K build > /dev/null 2>&1; echo "returned to $(git rev-parse HEAD), dist rebuilt at HEAD; tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"; }
trap back EXIT
rm -rf $K/dist; git checkout -q --detach $BASE; pnpm -C $K build > /dev/null 2>&1
echo "=== at the base $(git rev-parse HEAD) (devkit rebuilt from the base; the server build is shared, no server file differs): resolver imports development: $(grep -c 'development/' $K/src/standalone/standalone-application-target.ts)"
bash /tmp/api103r9/probes/real-journeys.sh base
