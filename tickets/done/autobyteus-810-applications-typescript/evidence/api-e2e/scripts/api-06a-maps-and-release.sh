#!/bin/bash
# API-06 (pre-steps) and API-07's file: DEC-003 / AC-004 alternate on the packed starter (probe app): `build` writes no
# source maps; `pack --source-maps` inlines them; `release` writes the package file without maps and prints a sha256
# equal to the file's own.
set -uo pipefail
P=/private/tmp/ab810-api/starter/ts-journey
cd "$P"
echo "# API-06a $(date); project $P (commit $(git rev-parse --short HEAD) of the starter's local git)"
maps() { echo "  .map files: $(find dist/importable-package -name '*.map' | wc -l | tr -d ' ')"; echo "  files with sourceMappingURL: $(grep -rl 'sourceMappingURL' dist/importable-package | wc -l | tr -d ' ')"; grep -rl 'sourceMappingURL=data:application/json' dist/importable-package | sed 's/^/    inline map in: /'; }
echo "== npm run build (default: no maps)"; npm run build 2>&1 | tail -3; maps
echo "== npx autobyteus-app pack --source-maps"; npx --no-install autobyteus-app pack --source-maps 2>&1 | tail -3; maps
echo "== npm run release"; npm run release 2>&1 | tee /tmp/ab810-api-release.out
F=$(ls dist/*.tar.gz); echo "file: $F"
echo "shasum -a 256: $(shasum -a 256 "$F")"
echo "printed:       $(grep '^sha256 ' /tmp/ab810-api-release.out)"
[ "$(shasum -a 256 "$F" | cut -d' ' -f1)" = "$(grep '^sha256 ' /tmp/ab810-api-release.out | cut -d' ' -f2)" ] && echo "SHA256 MATCH" || echo "SHA256 MISMATCH"
echo "== archive listing (tar -tzvf)"; tar -tzvf "$F"
echo "  maps in archive: $(tar -tzf "$F" | grep -c '\.map$')"
mkdir -p /private/tmp/ab810-api/release-files && cp "$F" /private/tmp/ab810-api/release-files/ && echo "copied to release-files/"
rm -f /tmp/ab810-api-release.out
