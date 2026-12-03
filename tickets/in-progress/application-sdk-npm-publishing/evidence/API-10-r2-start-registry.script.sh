#!/usr/bin/env bash
# start-registry.sh <aged|fresh>: the scoped registry on 18874; aged = publication time 2026-11-01 (a release older than pnpm 11's one-day release age), fresh = the tarballs' own mtime (just packed = just published)
W=/root/.autobyteus-e2e/ab45-api
mode=$1
[ -f $W/registry.pid ] && kill $(cat $W/registry.pid) 2>/dev/null && sleep 1
if [ "$mode" = aged ]; then export REGISTRY_PUBLISHED_AT=2026-11-01T00:00:00.000Z; else unset REGISTRY_PUBLISHED_AT; touch $W/rt-api01/application-sdk-tarballs/*.tgz; fi
nohup node $W/scripts/scoped-registry.mjs $W/rt-api01/application-sdk-tarballs 18874 > $W/registry-$mode.log 2>&1 &
echo $! > $W/registry.pid; sleep 1; echo "registry $mode pid $(cat $W/registry.pid): $(curl -s http://127.0.0.1:18874/@autobyteus%2fapplication-devkit | node -e 'const d=JSON.parse(require("fs").readFileSync(0,"utf8")); console.log(d.name, Object.keys(d.versions).join(","), "published", JSON.stringify(d.time))')"
