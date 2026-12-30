#!/usr/bin/env bash
# prototype: check-oldest-node.sh <image> <package folder>
set -euo pipefail
image=$1 package=$2
version=$(node -p 'require(process.argv[1]).version' "$package/server-package.json")
name="abt1037-oldest-$$"
trap 'docker rm -f -v "$name" >/dev/null 2>&1 || true' EXIT
docker run -d --name "$name" -v "$package:/opt/autobyteus/server-package:ro" "$image" >/dev/null
answer=
for ((i=0;i<90;i++)); do
  answer=$(docker exec "$name" node /opt/autobyteus/starter/cli.mjs status 2>/dev/null || true)
  case $(node -e 'let a={};try{a=JSON.parse(process.argv[1])}catch{};console.log(a.state==="running"&&a.version===process.argv[2]?"ok":a.state==="needsNewImage"?"refused":"wait")' "$answer" "$version") in
    ok) if docker exec "$name" curl -fs --max-time 2 http://127.0.0.1:8000/rest/health; then echo " healthy after $((i*2)) s"; exit 0; fi ;;
    refused) echo "REFUSED: $answer"; exit 1 ;;
  esac
  sleep 2
done
echo "NOT HEALTHY: $answer"; docker logs --tail 40 "$name"; exit 1
