# Inside my VM: the server's production dependencies, from the lockfile.
set -e
export PATH=$HOME/n/bin:$PATH COREPACK_ENABLE_DOWNLOAD_PROMPT=0
cd ~/j/ab
corepack pnpm@10.28.2 install --frozen-lockfile --prod --fetch-timeout 60000 --fetch-retries 6 --reporter=append-only --filter "autobyteus-server-ts..." > ~/j/install.log 2>&1
cd autobyteus-server-ts
node node_modules/prisma/build/index.js generate --schema ./prisma/schema.prisma >> ~/j/install.log 2>&1
echo installed; du -sh ~/j/ab | cut -f1; df -h / | tail -1
