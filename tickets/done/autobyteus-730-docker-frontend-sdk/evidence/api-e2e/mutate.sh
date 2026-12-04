#!/bin/bash
# mutate.sh <name> <python mutation over the tree copy at $T>: copy the tree with the proposed Dockerfile, apply, run both guards.
set -u; N=$1; shift; T=/tmp/735-docker/mut-$N; rm -rf $T; cp -R /tmp/735-docker/check-proposed $T
( cd $T && python3 -c "$1" ) || { echo "$N: mutation failed"; exit 1; }
cd $T; r1=$(env -i PATH="$PATH" HOME="$(mktemp -d)" python3 -m unittest scripts/tests/test_install_from_lockfile.py 2>&1 | tail -1)
r2=$(env -i PATH="$PATH" HOME="$(mktemp -d)" python3 -m unittest scripts/tests/test_docker_build_context_sources.py 2>&1 | tail -1)
echo "$N: install_from_lockfile=[$r1] build_context_sources=[$r2]"
