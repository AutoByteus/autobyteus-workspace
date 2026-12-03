#!/bin/bash
# AC-008: in-repo run of both sample applications against the workspace server folder.
export PATH=/tmp/sm-bin:$PATH
export HOME=/root CODEX_HOME=/root/.codex
W=/home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing
cd "$W"
pgid_alive() { ps -eo pgid=,pid=,args= | awk -v g="$1" '$1==g' ; }
wait_for() { # file pattern seconds
  for _ in $(seq 1 "$3"); do grep -q "$2" "$1" 2>/dev/null && return 0; sleep 1; done; return 1; }
for app in brief-studio socratic-math-teacher; do
  echo "== $app: pnpm build"; (cd applications/$app && pnpm build 2>&1 | tail -3; echo "build exit=${PIPESTATUS[0]}")
  echo "== $app: pnpm validate"; (cd applications/$app && pnpm validate 2>&1 | tail -4; echo "validate exit=${PIPESTATUS[0]}")
done

run_session() { # label command port seconds
  local label="$1" cmd="$2" port="$3" log="/tmp/ab45/$1.out"
  : > "$log"
  (cd applications/brief-studio && setsid bash -c "exec $cmd" > "$log" 2>&1 &) ; sleep 1
  local pid; pid=$(ps -eo pid=,pgid=,args= | awk -v c="$cmd" 'index($0,c) && !/awk/ {print $2; exit}')
  echo "$pid"
}

echo "== brief-studio: pnpm start --port 18801"
cd applications/brief-studio
: > /tmp/ab45/start.out
setsid pnpm start --port 18801 > /tmp/ab45/start.out 2>&1 &
LEADER=$!
wait_for /tmp/ab45/start.out "Standalone application ready" 90 && echo "start: ready" || echo "start: NOT READY"
cat /tmp/ab45/start.out | grep -E "Using the AutoByteus|ready"
echo "GET / -> $(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:18801/)"
echo "processes in the session before Ctrl-C:"; pgid_alive "$LEADER" | sed 's/^/  /' | cut -c1-160
kill -INT -"$LEADER"
for _ in $(seq 1 40); do [ -z "$(pgid_alive "$LEADER")" ] && break; sleep 0.5; done
echo "processes in the session after Ctrl-C: $(pgid_alive "$LEADER" | wc -l)"
echo "port 18801 after stop: $(curl -s -o /dev/null -w '%{http_code}' --max-time 2 http://127.0.0.1:18801/ || true)"
grep -E "did not close|stopped unexpectedly|Error" /tmp/ab45/start.out || echo "no shutdown error lines"

echo "== brief-studio: pnpm dev --no-open --port 18803"
: > /tmp/ab45/dev.out
setsid pnpm dev --no-open --port 18803 > /tmp/ab45/dev.out 2>&1 &
LEADER=$!
wait_for /tmp/ab45/dev.out "Standalone application ready" 120 && echo "dev: ready" || echo "dev: NOT READY"
echo "GET / -> $(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:18803/)"
MARK="ab45-edit-$(date +%s)"
echo "// $MARK" >> frontend-src/app.js
wait_for /tmp/ab45/dev.out "Application source changed" 60 && echo "dev: saw the source change" || echo "dev: NO change seen"
for _ in $(seq 1 120); do [ "$(grep -c 'Standalone application ready' /tmp/ab45/dev.out)" -ge 2 ] && break; sleep 1; done
echo "ready lines: $(grep -c 'Standalone application ready' /tmp/ab45/dev.out)"
echo "GET / after restart -> $(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:18803/)"
git checkout -- frontend-src/app.js && echo "reverted the edit: $(git status --short frontend-src | wc -l) changed files in frontend-src"
kill -INT -"$LEADER"
for _ in $(seq 1 60); do [ -z "$(pgid_alive "$LEADER")" ] && break; sleep 0.5; done
echo "processes in the session after Ctrl-C: $(pgid_alive "$LEADER" | wc -l)"
echo "port 18803 after stop: $(curl -s -o /dev/null -w '%{http_code}' --max-time 2 http://127.0.0.1:18803/ || true)"
grep -E "did not close|stopped unexpectedly" /tmp/ab45/dev.out || echo "no shutdown error lines"
echo "--- dev output (head) ---"; grep -vE "^\s*$" /tmp/ab45/dev.out | head -30 | cut -c1-200
