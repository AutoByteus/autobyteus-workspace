#!/bin/bash
# Extensions catalog check (RELEASE.md): public data only; the private signing key is never opened.
# usage: catalog-check.sh <label> [git-ref of the source to read, default: the working tree]
set -u
LABEL="${1:-check}"; REF="${2:-}"
WT=/Users/normy/autobyteus_org/autobyteus-worktrees/release-v1.5.15-beta.5
SRC=autobyteus-server-ts/src/extensions/catalog/extension-catalog-source.ts
W=$(mktemp -d /tmp/dlv-686-catalog.XXXXXX)
echo "# Extensions catalog check ($LABEL) at $(date -u +%FT%TZ); source: ${REF:-working tree @ $(git -C $WT rev-parse --short=10 HEAD)}; public data only"
if [ -n "$REF" ]; then git -C "$WT" show "$REF:$SRC" > "$W/source.ts"; else cp "$WT/$SRC" "$W/source.ts"; fi
gh api repos/AutoByteus/autobyteus-extensions/contents/catalog-public-key.pem --jq .content | base64 -d > "$W/repo-key.pem"
( cd "$W" && gh release download catalog --repo AutoByteus/autobyteus-extensions --pattern 'extensions-catalog.json*' --dir . --clobber >/dev/null 2>&1 )
gh release view catalog --repo AutoByteus/autobyteus-extensions --json assets --jq '"catalog release assets: " + ([.assets[].name]|join(", "))'
node -e '
const fs=require("fs"),crypto=require("crypto");const w=process.argv[1];
const src=fs.readFileSync(w+"/source.ts","utf8");
const m=src.match(/EXTENSIONS_CATALOG_PUBLIC_KEY_PEM\s*=\s*`([^`]*)`/);
const built=m?m[1]:"";
console.log("built-in key present and not empty:",built.trim().length>0);
const repoKey=fs.readFileSync(w+"/repo-key.pem","utf8");
console.log("built-in key equals the repository catalog-public-key.pem:",built.trim()===repoKey.trim());
const bytes=fs.readFileSync(w+"/extensions-catalog.json");const sig=fs.readFileSync(w+"/extensions-catalog.json.sig","utf8").trim();
const cat=JSON.parse(bytes.toString("utf8"));const ids=(cat.extensions||[]).map(e=>e.id);
console.log("catalog top-level keys:",JSON.stringify(Object.keys(cat)),"| ids:",JSON.stringify(ids),"| lists voice-input:",ids.includes("voice-input"));
const sigBytes=Buffer.from(sig,"base64");console.log("signature file:",sig.length,"chars, base64 decodes to",sigBytes.length,"bytes");
const key=crypto.createPublicKey(built);
console.log("key type:",key.asymmetricKeyType,"| catalog bytes:",bytes.length,"| signature verifies with the built-in key:",crypto.verify(null,bytes,key,sigBytes));
console.log("catalog sha256:",crypto.createHash("sha256").update(bytes).digest("hex"));
for(const e of cat.extensions||[]){console.log("entry:",e.id,e.version,"sha256",e.sha256||(e.artifact&&e.artifact.sha256)||"?");}
' "$W"
rm -rf "$W"
