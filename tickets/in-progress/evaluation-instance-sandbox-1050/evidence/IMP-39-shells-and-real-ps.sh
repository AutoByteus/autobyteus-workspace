#!/bin/sh
# Which programs inside the Mac sandbox's program rules reach the real ps (autobyteus-1050). Prints counts only.
# usage: sh IMP-39-shells-and-real-ps.sh <autobyteus-server-ts folder>
work=$(mktemp -d /tmp/imp39.XXXXXX) || exit 1
node -e 'const fs = require("fs"); const source = fs.readFileSync(process.argv[1], "utf8");
fs.writeFileSync(process.argv[2], source.split("const PROGRAM_RULES = `")[1].split("`;")[0]);' \
  "$1/src/evaluation-instances/macos-sandbox.ts" "$work/rules.sb" || exit 1
count='n=$(/bin/ps -axo pid= 2>/dev/null | /usr/bin/wc -l); echo lines=$n'
inside() { /usr/bin/sandbox-exec -f "$work/rules.sb" "$@" 2>&1; }
for shell in /bin/sh /bin/bash /bin/zsh /bin/dash; do echo "$shell: $(inside "$shell" -c "$count")"; done
echo "dash started by bash: $(inside /bin/bash -c "/bin/dash -c '$count'")"
echo "node exec: $(inside node -e 'require("child_process").exec("/bin/ps -axo pid=", (error, out) => console.log(error ? "refused, status " + error.code : "lines=" + out.trim().split("\n").length))')"
echo "outside, as the control: $(/bin/dash -c "$count")"
sleep 20 & other=$!
echo "signal from dash to another program: $(inside /bin/dash -c "kill $other 2>/dev/null && echo sent || echo refused")"
kill "$other" 2>/dev/null
rm -rf "$work"
