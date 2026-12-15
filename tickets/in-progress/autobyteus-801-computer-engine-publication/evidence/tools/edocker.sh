#!/bin/bash
# Runs the Computer Engine's OWN docker CLI against the engine's OWN socket inside the isolated instance's machine.
# Never the user's Docker Desktop: DOCKER_HOST and DOCKER_CONFIG are always set here, under env -i.
set -eu
ROOT=/private/tmp/ab801i/server-data
CLI="$ROOT/extensions/computer-engine/data/docker/docker"
SOCK="$ROOT/vm/c8ce75/c/sock/docker.sock"
CONF="$ROOT/extensions/computer-engine/data/docker-config"
[ -x "$CLI" ] || { echo "edocker: the engine's docker CLI is missing ($CLI)" >&2; exit 3; }
[ -S "$SOCK" ] || { echo "edocker: the engine's docker socket is not there ($SOCK): the machine is stopped" >&2; exit 3; }
exec env -i PATH=/usr/bin:/bin HOME=/private/tmp/ab801h DOCKER_HOST="unix://$SOCK" DOCKER_CONFIG="$CONF" "$CLI" "$@"
