#!/bin/bash
# autobyteus-940 API/E2E: the throwaway Linux container node, on the test engine's own Docker only.
# Usage: container-node.sh <docker-wrapper> <work dir> <image> <port> <up|files|down>
# The node is run as the public launcher runs one (same env, volumes and capabilities), with no host folder mounted:
# every file it installs from is copied into it and exists only there.
set -eu
D="$1"; T="$2"; IMAGE="$3"; PORT="$4"; ACTION="$5"; NAME=ab940-node
case "$ACTION" in
  up)
    "$D" run -d --name "$NAME" \
      -e AUTOBYTEUS_DATA_DIR=/home/autobyteus/data -e AUTOBYTEUS_BIND_HOST=0.0.0.0 -e AUTOBYTEUS_SERVER_PORT=8000 \
      -e "AUTOBYTEUS_SERVER_HOST=http://localhost:${PORT}" -e APP_ENV=production -e LOG_LEVEL=INFO \
      -e AUTOBYTEUS_TEMP_WORKSPACE_DIR=/home/autobyteus/workspace \
      -v "$NAME-data:/home/autobyteus/data" -v "$NAME-root-home:/root" -v "$NAME-server-packages:/home/autobyteus/server-packages" \
      --cap-add SYS_ADMIN --security-opt seccomp=unconfined -p "127.0.0.1:${PORT}:8000" "$IMAGE"
    ;;
  files)
    # What a person would have on that machine: two releases of one application, a built folder, and the wrong paths.
    "$D" exec "$NAME" mkdir -p /home/autobyteus/Downloads "/home/autobyteus/Downloads/not-a-package/src"
    "$D" cp "$T/rolecheck-0.1.0.tar.gz" "$NAME:/home/autobyteus/Downloads/"
    "$D" cp "$T/rolecheck-0.2.0.tar.gz" "$NAME:/home/autobyteus/Downloads/"
    "$D" cp "$T/rolefolder-package" "$NAME:/home/autobyteus/rolefolder-package"
    "$D" exec "$NAME" sh -c 'cd /home/autobyteus/Downloads && cp rolecheck-0.1.0.tar.gz rolecheck-0.1.0.zip \
      && printf "not an archive" > broken.tar.gz && truncate -s 101M huge.tar.gz && id && ls -l . /home/autobyteus/rolefolder-package'
    ;;
  down)
    "$D" rm -f -v "$NAME"
    "$D" volume rm "$NAME-data" "$NAME-root-home" "$NAME-server-packages"
    ;;
esac
