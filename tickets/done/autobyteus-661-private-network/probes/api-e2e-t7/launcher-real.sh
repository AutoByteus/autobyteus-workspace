#!/bin/bash
# API/E2E (autobyteus-661 T-7): the bash Docker launcher (scripts at 17cb3dc5b8) against the REAL Docker daemon with a
# test image running this branch's server (025024419c). Isolation: a temp HOME and state dir; the docker shim refuses
# any pull but abx661-* and any change to a container or volume other than autobyteus-server-3; no volume of
# autobyteus-server-3 exists before; everything of it is removed after each case.
set -u
T=/tmp/661-api/t7; L=$T/launcher/scripts/public/docker/autobyteus-docker.sh; OUT=$T/launcher-real; mkdir -p $OUT
NODE=autobyteus-server-3; export T7_ALLOWED_NODES=$NODE T7_SHIM_LOG=$OUT/docker-shim.log
REALDOCKER=/Applications/Docker.app/Contents/Resources/bin/docker
LANIP=$(ipconfig getifaddr en0); TSIP=$(tailscale ip -4 | head -1)
founders_before=$($REALDOCKER ps -a --format '{{.Names}} {{.ID}} {{.Status}}' | grep -E '^autobyteus-server-[0-2] ' | sort)
pass=0; fail=0
ok() { if [[ "$1" == 1 ]]; then pass=$((pass+1)); echo "PASS $2"; else fail=$((fail+1)); echo "FAIL $2"; fi; [[ -z "${3:-}" ]] || echo "     $3"; }
decode() { node -e 'const c=process.argv[1].replace(/^abps_/,"");console.log(JSON.stringify(JSON.parse(Buffer.from(c,"base64url").toString())))' "$1"; }
field() { node -e 'console.log(JSON.parse(process.argv[1])[process.argv[2]])' "$1" "$2"; }
exchange() { curl -s -o /dev/null -w '%{http_code}' -X POST -H 'content-type: application/json' --data "{\"setupCode\":\"$2\",\"desktopName\":\"API/E2E T-7\"}" "http://$1/rest/node-access/setup-exchanges"; }
cleanup_node() {
  $REALDOCKER rm -f -v $NODE >/dev/null 2>&1
  for v in $($REALDOCKER volume ls -q | grep -E "^${NODE}-"); do $REALDOCKER volume rm "$v" >/dev/null; done
  rm -rf "$LHOME"
}
guard() {
  [[ -z "$($REALDOCKER ps -aq --filter name=^/${NODE}$)" ]] || { echo "GUARD: $NODE exists"; exit 9; }
  [[ -z "$($REALDOCKER volume ls -q | grep -E "^${NODE}-")" ]] || { echo "GUARD: $NODE volumes exist"; exit 9; }
  for i in 0 1 2; do [[ -n "$($REALDOCKER ps -aq --filter name=^/autobyteus-server-$i$)" ]] || { echo "GUARD: index $i free: new-container would not pick $NODE"; exit 9; }; done
}
launcher() { # launcher <case> <tailscale: real|none> args...
  local c=$1 ts=$2; shift 2
  local path="$T/shim:$PATH"; [[ "$ts" == none ]] && path="$T/shim-nots:$path"
  local start=$SECONDS
  env -i PATH="$path" HOME="$LHOME" TMPDIR="$TMPDIR" T7_ALLOWED_NODES=$NODE T7_SHIM_LOG=$OUT/docker-shim.log \
    AUTOBYTEUS_DOCKER_STATE_DIR="$LHOME/state" AUTOBYTEUS_DOCKER_SHARED_WORKSPACE_DIR="$LHOME/shared" \
    bash "$L" "$@" > $OUT/$c.stdout 2> $OUT/$c.stderr
  local rc=$?; echo "$rc $((SECONDS-start))"
}
code_of() { grep -oE "Access code for $NODE: abps_[A-Za-z0-9_-]+" "$1" | head -1 | sed 's/.*: //'; }

run_new() { # run_new <case> <tailscale> <expected host> [--allow-local-network]
  local c=$1 ts=$2 host=$3; shift 3
  LHOME=$T/lh-$c; rm -rf $LHOME; mkdir -p $LHOME; guard
  read rc secs < <(launcher $c $ts new-container --image abx661-t7:local "$@")
  local code; code=$(code_of $OUT/$c.stdout)
  local dec=""; [[ -n "$code" ]] && dec=$(decode "$code")
  local addr=""; [[ -n "$dec" ]] && addr=$(field "$dec" address)
  ok $([[ "$rc" == 0 && -n "$code" && "$addr" == "$host:"* ]] && echo 1 || echo 0) "$c new-container ($ts Tailscale $*): exit 0, prints an access code carrying $host:<port>" "rc=$rc ${secs}s address=$addr; stdout: $(grep -E 'Access code|Valid once|Only AutoByteus' $OUT/$c.stdout | sed 's/abps_[A-Za-z0-9_-]*/abps_…/' | tr '\n' '|')"
  echo "$code" > $OUT/$c.code
  [[ -n "$dec" ]] && { local x; x=$(exchange "$addr" "$(field "$dec" setupCode)"); ok $([[ "$x" == 201 ]] && echo 1 || echo 0) "$c the code's address reaches the node: exchange over $addr → 201" "http $x"; }
  echo "$dec" > $OUT/$c.decoded
}

echo "env: LAN $LANIP; Tailscale $TSIP; founders before:"; echo "$founders_before"

# ---- L-01..L-04: published on this computer only (no Tailscale)
run_new L-01 none 127.0.0.1
note=$(grep -c "Only AutoByteus on this computer can use it" $OUT/L-01.stdout)
ok $([[ "$note" == 1 ]] && echo 1 || echo 0) "L-01 the 'this computer only' note" "$(grep 'Only AutoByteus' $OUT/L-01.stdout)"
read rc secs < <(launcher L-02 none access-code --name $NODE)
c2=$(code_of $OUT/L-02.stdout); d2=$(decode "$c2"); a2=$(field "$d2" address)
ok $([[ "$rc" == 0 && -n "$c2" && "$c2" != "$(cat $OUT/L-01.code)" && "$a2" == 127.0.0.1:* ]] && echo 1 || echo 0) "L-02 access-code --name: a new code, same address" "rc=$rc address=$a2 stdout lines: $(wc -l < $OUT/L-02.stdout | tr -d ' ') :: $(sed 's/abps_[A-Za-z0-9_-]*/abps_…/' $OUT/L-02.stdout | tr '\n' '|')"
x1=$(exchange "$a2" "$(field "$(cat $OUT/L-01.decoded)" setupCode)"); x2=$(exchange "$a2" "$(field "$d2" setupCode)"); x3=$(exchange "$a2" "$(field "$d2" setupCode)")
ok $([[ "$x1" == 401 && "$x2" == 201 && "$x3" == 401 ]] && echo 1 || echo 0) "L-02 used code refused by the node (401); the new one 201 once, then 401" "$x1 $x2 $x3"
read rc secs < <(launcher L-03 none setup-code --name $NODE)
ok $([[ "$rc" != 0 ]] && grep -q "setup-code is now access-code" $OUT/L-03.stderr $OUT/L-03.stdout && echo 1 || echo 0) "L-03 setup-code: fails, pointing to access-code" "rc=$rc: $(cat $OUT/L-03.stderr $OUT/L-03.stdout | tail -2 | tr '\n' '|')"
# The PowerShell launcher's client JS (17cb3dc5b8), run inside the real node, as the Windows launcher runs it.
ps=$($T/shim/docker exec $NODE node -e "$(cat $T/ps-client.js)" /home/autobyteus/data/node-access/local-control.sock "$a2" 2>&1); psrc=$?
psc=${ps%% *}; psd=$(decode "$psc" 2>/dev/null); psx=$(exchange "$(field "$psd" address)" "$(field "$psd" setupCode)")
ok $([[ "$psrc" == 0 && "$psx" == 201 ]] && echo 1 || echo 0) "L-04 the PowerShell launcher's client JS in the real node: a valid code; exchange 201" "rc=$psrc address=$(field "$psd" address) exchange=$psx"
cleanup_node

# ---- L-05: --allow-local-network without Tailscale → the LAN address
run_new L-05 none "$LANIP" --allow-local-network
ok $([[ "$(grep -c 'Only AutoByteus' $OUT/L-05.stdout)" == 0 ]] && echo 1 || echo 0) "L-05 no 'this computer only' note"
cleanup_node

# ---- L-06: this computer's Tailscale → the Tailscale address
run_new L-06 real "$TSIP"
cleanup_node

# ---- L-07: a node older than access codes (the released image)
LHOME=$T/lh-L-07; rm -rf $LHOME; mkdir -p $LHOME; guard
read rc secs < <(launcher L-07 none new-container --image abx661-old:local)
ok $([[ "$rc" != 0 ]] && grep -q "runs a server older than access codes: update it (autobyteus-docker update --name $NODE)" $OUT/L-07.stderr && echo 1 || echo 0) "L-07 an older node: fails with 'update it'" "rc=$rc ${secs}s: $(grep -E 'older|Waiting|Still waiting' $OUT/L-07.stderr | tr '\n' '|')"
ok $([[ "$secs" -lt 90 ]] && echo 1 || echo 0) "L-07 fails as soon as the started node answers, not after the 90 s bound" "total ${secs}s including the container start"
read rc secs < <(launcher L-07b none access-code --name $NODE)
ok $([[ "$rc" != 0 && "$secs" -le 5 ]] && grep -q "older than access codes: update it" $OUT/L-07b.stderr && ! grep -q "aiting" $OUT/L-07b.stderr && echo 1 || echo 0) "L-07b access-code --name on the running older node: 'update it' at once (no waiting line)" "rc=$rc ${secs}s: $(grep -vE '^\s*$' $OUT/L-07b.stderr | tail -2 | tr '\n' '|')"
old_ps=$($T/shim/docker exec $NODE node -e "$(cat $T/ps-client.js)" /home/autobyteus/data/node-access/local-control.sock 127.0.0.1:1 2>&1); old_rc=$?
old_answer=$($T/shim/docker exec $NODE node -e 'const s=require("net").createConnection(process.argv[1],()=>s.write("access-code\n"));let d="";s.on("data",c=>d+=c);s.on("end",()=>console.log(d.trim()))' /home/autobyteus/data/node-access/local-control.sock 2>&1)
ok $([[ "$old_rc" == 3 ]] && echo 1 || echo 0) "L-07 the PowerShell client against the older node: exit 3" "rc=$old_rc '$old_ps'; the older node answers access-code with: $old_answer"
cleanup_node

founders_after=$($REALDOCKER ps -a --format '{{.Names}} {{.ID}} {{.Status}}' | grep -E '^autobyteus-server-[0-2] ' | sort)
ok $([[ "$(echo "$founders_before" | cut -d' ' -f1,2)" == "$(echo "$founders_after" | cut -d' ' -f1,2)" ]] && echo 1 || echo 0) "L-08 the founder's nodes untouched (same containers, still up)" "$(echo "$founders_after" | tr '\n' '|')"
ok $([[ -z "$($REALDOCKER volume ls -q | grep -E "^${NODE}-")" && -z "$($REALDOCKER ps -aq --filter name=^/${NODE}$)" ]] && echo 1 || echo 0) "L-08 nothing of $NODE left"
ok $([[ "$(grep -c REFUSED $OUT/docker-shim.log)" == 0 ]] && echo 1 || echo 0) "L-08 the shim refused nothing the launcher asked" "$(grep REFUSED $OUT/docker-shim.log | head -3 | tr '\n' '|')"
echo "SUMMARY $pass/$((pass+fail)) pass"
