# autobyteus-22 API-13: the release job's runner OS (ubuntu-22.04) with what GitHub's image provides that the Linux x64
# job uses (C toolchain for node-gyp, python3, git, file) plus the job's own apt step (libarchive-tools).
# Node 22, pnpm (corepack) and Go 1.27.4 are mounted from the host at the same paths.
FROM ubuntu:22.04
RUN apt-get update && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
      build-essential python3 git file ca-certificates libarchive-tools curl xz-utils \
    && rm -rf /var/lib/apt/lists/*
RUN useradd -u 1000 -M -d /home/ryan-ai -s /bin/bash builder
