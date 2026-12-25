#!/bin/bash
# Build step 1 proof harness (autobyteus-834, throwaway, N-5), inside a test VM: this "computer" connects to the shared
# folder served on the host (through an SSH reverse tunnel to 127.0.0.1:20500), puts its own skill behind the design's
# place for skills in a share, and starts a real agent program in the shared workspace.
#   workspace/.claude/skills/codeword -> /Volumes/autobyteus-files/.skills/<hash> -> this computer's own skill folder
# usage: n5-computer.sh up|down|ask <name of this computer>
set -u
P=$HOME/proof; R=/Volumes/autobyteus-files; M=$R/projects; export PATH=$HOME/n/bin:/usr/bin:/bin:/usr/sbin:/sbin
NAME=${2:-x}
# The link's name: from the shared path, so every computer computes the same one.
HASH=$(printf '%s' "$M" | shasum -a 256 2>/dev/null | cut -c1-24); [ -n "$HASH" ] || HASH=$(printf '%s' "$M" | sha256sum | cut -c1-24)
case "$1" in
  up)
    mkdir -p $P/own-skills/codeword
    printf -- '---\nname: codeword\ndescription: Gives the codeword of this computer. Use it when asked for the codeword.\n---\nThe codeword is PINEAPPLE-%s. Reply with exactly that word.\n' "$NAME" > $P/own-skills/codeword/SKILL.md
    sudo mkdir -p $M $R/.skills && sudo chown "$(id -un)" $R $M $R/.skills
    cat > $P/n5-door.mjs <<'EOF'
import net from 'node:net'
import { writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { openDoor } from './door.mjs'
const token = randomBytes(16).toString('hex')
const link = () => new Promise((ok, no) => { const s = net.connect(20500, '127.0.0.1', () => { s.write(JSON.stringify({ uid: process.getuid(), gid: process.getgid(), token }) + '\n'); s.off('error', no); s.on('error', () => {}); ok(s) }); s.once('error', no) })
const door = await openDoor({ token, link })
writeFileSync(process.env.HOME + '/proof/n5-door.json', JSON.stringify({ port: door.port, token }), { mode: 0o600 })
EOF
    cp -n ~/p/door.mjs $P/door.mjs 2>/dev/null
    nohup node $P/n5-door.mjs >> $P/n5-door.log 2>&1 < /dev/null & echo $! > $P/n5-door.pid
    sleep 1
    PORT=$(node -p "require('$P/n5-door.json').port"); TOKEN=$(node -p "require('$P/n5-door.json').token")
    if [ "$(uname)" = Darwin ]; then
      chmod 555 $M
      /sbin/mount_nfs -o "vers=3,tcp,port=$PORT,mountport=$PORT,noresvport,locallocks,soft,intr,timeo=100,retrans=2,actimeo=3,dumbtimer" "127.0.0.1:/$TOKEN" $M
    else
      sudo chmod 555 $M
      sudo mount -i -t nfs -o "vers=3,proto=tcp,mountproto=tcp,addr=127.0.0.1,mountaddr=127.0.0.1,port=$PORT,mountport=$PORT,nolock,soft,timeo=600,retrans=0,actimeo=3,lookupcache=positive,noresvport,nosuid,nodev" "127.0.0.1:/$TOKEN" $M
    fi
    # This computer's link, in its own .skills; then the workspace's entry, the same text on every computer.
    ln -sfn "$P/own-skills/codeword" "$R/.skills/$HASH"
    for tool in .claude .codex; do
      mkdir -p $M/$tool/skills
      [ -L $M/$tool/skills/codeword ] || ln -s "$R/.skills/$HASH" $M/$tool/skills/codeword 2>/dev/null
    done
    echo "$NAME: entry -> $(readlink $M/.claude/skills/codeword)"; echo "$NAME: this computer's link -> $(readlink "$R/.skills/$HASH")" ;;
  ask)
    set -a; . $P/pass.env; set +a
    cd $M || exit 1
    echo "== $NAME claude, $(date +%H:%M:%S)"
    env HOME=$HOME PATH="$PATH" CLAUDE_CONFIG_DIR=$P/n5-claude ANTHROPIC_BASE_URL=http://127.0.0.1:$CLAUDE_PORT ANTHROPIC_AUTH_TOKEN=$CLAUDE_TOKEN CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1 \
      claude -p 'Use the codeword skill, then reply with the codeword only.' --output-format stream-json --verbose --model deepseek-v4-flash --permission-mode bypassPermissions 2>/dev/null |
      node -e 'require("readline").createInterface({input:process.stdin}).on("line",(l)=>{const m=JSON.parse(l); if(m.type==="system"&&m.subtype==="init") console.log("skills listed:", JSON.stringify(m.skills?.filter((s)=>s.includes("codeword")))); for(const b of Array.isArray(m.message?.content)?m.message.content:[]){ if(b.type==="tool_use") console.log("tool", b.name, JSON.stringify(b.input).slice(0,100)) } if(m.type==="result") console.log("result:", m.result)})'
    rm -rf $P/n5-codex; mkdir -p $P/n5-codex
    printf 'model = "gpt-6.1-terra"\nmodel_provider = "proof"\nmodel_reasoning_effort = "medium"\n[model_providers.proof]\nname = "proof"\nbase_url = "http://127.0.0.1:%s/v1"\nenv_key = "PROOF_TOKEN"\nwire_api = "responses"\n' "$OPENAI_PORT" > $P/n5-codex/config.toml
    echo "== $NAME codex, $(date +%H:%M:%S)"
    env HOME=$HOME PATH="$PATH" CODEX_HOME=$P/n5-codex PROOF_TOKEN=$OPENAI_TOKEN codex exec --skip-git-repo-check --sandbox danger-full-access '$codeword — reply with the codeword only.' 2>/dev/null | tail -3 ;;
  down)
    if [ "$(uname)" = Darwin ]; then /sbin/umount -f $M 2>/dev/null; else sudo umount -f $M 2>/dev/null || sudo umount -l $M 2>/dev/null; fi
    [ -f $P/n5-door.pid ] && kill "$(cat $P/n5-door.pid)" 2>/dev/null; rm -f $P/n5-door.pid "$R/.skills/$HASH" ;;
esac
