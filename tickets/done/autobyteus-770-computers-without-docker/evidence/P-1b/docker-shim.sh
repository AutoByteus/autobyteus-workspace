#!/bin/bash
# autobyteus-770 P-1b probe shim: every docker call goes to the Lima engine. The only change: `docker info`'s
# OperatingSystem is reported as "Docker Desktop (Lima engine probe)" so the unchanged platform gate admits it;
# the real gate change is part of the build (REQ-006).
export DOCKER_HOST=unix:///private/tmp/ab770lima/home/ab770/sock/docker.sock DOCKER_CONFIG=/private/tmp/ab770lima/dockercfg
if [ "$1" = "info" ] && [ "$2" = "--format" ] && [ "$3" = "{{.OperatingSystem}}" ]; then
  /private/tmp/ab770lima/bin/docker/docker info --format '{{.OperatingSystem}}' >/dev/null || exit $?
  echo "Docker Desktop (Lima engine probe)"; exit 0
fi
exec /private/tmp/ab770lima/bin/docker/docker "$@"
