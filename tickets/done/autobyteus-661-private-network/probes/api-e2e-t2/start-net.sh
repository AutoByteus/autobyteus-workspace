#!/bin/bash
# start-net.sh <dir> [env assignments...]: one standalone test network (API/E2E probe), waits for its URLs.
dir=$1; shift; mkdir -p "$dir"; rm -f "$dir"/*
cd /tmp/661-api/t2/net && env ABN_E2E_SERVE="$dir" "$@" nohup go test ./internal/e2enet -run TestServeNetwork -count=1 -timeout 0 -v > "$dir.log" 2>&1 &
for i in $(seq 1 90); do [ -f "$dir/admin-url" ] && break; sleep 1; done
echo "control $(cat $dir/control-url) admin $(cat $dir/admin-url)"
