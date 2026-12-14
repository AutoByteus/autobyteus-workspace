set -u
BASE=4d7ac9f562f97fced3f83d7f5911ba2452bb2c2b
echo "HEAD $(git rev-parse HEAD)"
echo "tracked changes after all cases (git status --porcelain --untracked-files=no): $(git status --porcelain --untracked-files=no | wc -l)"
echo "staged changes (git diff --cached --name-only): $(git diff --cached --name-only | wc -l)"
echo "probe leftovers (zz-api probe files, untracked or tracked): $(git status --porcelain | grep -c 'zz-api' || true)"
echo "files that differ from the base, outside tickets (the product diff):"
git diff --name-status $BASE HEAD -- . ':!tickets'
echo "untracked entries (build outputs of the cases; same kind as in the previous tickets' final state, not in the commit):"
git status --porcelain | grep '^??' || echo "  (none)"
n=0; for p in $(pgrep -u 65534 node || true); do case "$(readlink /proc/$p/cwd 2>/dev/null)" in /tmp/api100r7/*) n=$((n+1));; esac; done
echo "processes of this run (cwd under /tmp/api100r7) still running: $n (other uid-65534 processes on this machine are not this run's)"
