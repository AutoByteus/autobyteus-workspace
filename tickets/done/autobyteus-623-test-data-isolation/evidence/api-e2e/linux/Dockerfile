# autobyteus-623 DEC-007 (b): a Linux arm64 container that runs this branch's unpackaged Electron main under Xvfb with
# X authorization (xvfb-run), dbus and an unlocked gnome-keyring (real libsecret). Test-owned; nothing from the host.
FROM node:22-bookworm
RUN apt-get update && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
      xvfb xauth x11-utils dbus dbus-x11 gnome-keyring libsecret-tools python3-secretstorage imagemagick procps \
      libgtk-3-0 libnss3 libasound2 libgbm1 libxss1 libxtst6 libatk-bridge2.0-0 libdrm2 libxkbcommon0 libxcomposite1 \
      libxdamage1 libxrandr2 libcups2 libpango-1.0-0 libcairo2 git python3 build-essential ca-certificates \
    && rm -rf /var/lib/apt/lists/* && corepack enable
RUN useradd -m tester
USER tester
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
WORKDIR /home/tester/src
COPY --chown=tester:tester src.tar /tmp/src.tar
RUN tar -xf /tmp/src.tar -C /home/tester/src && rm /tmp/src.tar
RUN pnpm install --frozen-lockfile
RUN cd autobyteus-server-ts && pnpm prepare:source && pnpm build
RUN cd autobyteus-web && bash scripts/prepare-server.sh
RUN cd autobyteus-web && pnpm transpile-electron
COPY --chown=tester:tester probe.mjs keyring-items.py run-variant.sh /home/tester/probe/
