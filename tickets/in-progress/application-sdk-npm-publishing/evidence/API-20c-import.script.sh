#!/usr/bin/env bash
# API-20 part C (rerun on its own): Import into AutoByteus, the same public GraphQL call Settings → Application Packages → Import Package makes, against the test-owned node.
set -uo pipefail
source /root/.autobyteus-e2e/ab45-api/scripts/lib.sh
NODE_DIR=$W/final/studio-node; URL=http://127.0.0.1:18990; CRED=$(cat $NODE_DIR/credential.secret)
gql() { curl -s -m 20 -X POST -H 'content-type: application/json' -H "authorization: Bearer $CRED" -d "$1" $URL/graphql; }
PKG=$W/final/walk/b/ci-app/dist/importable-package
ID="application-local:$(node -e 'process.stdout.write(encodeURIComponent(process.argv[1]))' "$PKG")"
echo "(the first walkthrough run imported this same path and the folder was recreated by the rerun; the node still holds that stale entry)"
echo "-- remove the stale entry of my own earlier import (test data on the test-owned node): $(gql "{\"query\":\"mutation{ removeApplicationPackage(packageId:\\\"$ID\\\"){ packageId } }\"}" | cut -c1-200)"
echo "absolute path entered: $PKG"
echo "-- import: $(gql "{\"query\":\"mutation(\$input: ImportApplicationPackageInput!){ importApplicationPackage(input:\$input){ packageId } }\",\"variables\":{\"input\":{\"sourceKind\":\"LOCAL_PATH\",\"source\":\"$PKG\"}}}" | cut -c1-400)"
echo "-- the node lists the package and the application:"
gql '{"query":"{ applicationPackages { packageId } listApplications { localApplicationId packageId } }"}' | node -e 'const d=JSON.parse(require("fs").readFileSync(0,"utf8")).data; console.log("packages:",d.applicationPackages.map(p=>decodeURIComponent(p.packageId.split(":")[1])).join(" | ")); console.log("applications:",d.listApplications.map(a=>a.localApplicationId).join(", "))'
echo "-- importing the source project root instead (the docs: never import it): $(gql "{\"query\":\"mutation(\$input: ImportApplicationPackageInput!){ importApplicationPackage(input:\$input){ packageId } }\",\"variables\":{\"input\":{\"sourceKind\":\"LOCAL_PATH\",\"source\":\"$W/final/walk/b/ci-app\"}}}" | cut -c1-300)"
