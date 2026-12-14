set -u
mkdir -p "$TMPDIR/tarballs"
echo "=== pnpm application-sdk:verify-packed --installed-pnpm-only --keep \$TMPDIR/tarballs   (the job runs it without --installed-pnpm-only, with the registry)"
timeout 600 pnpm application-sdk:verify-packed --installed-pnpm-only --keep "$TMPDIR/tarballs"; echo "verify-packed exit $?"
ls -la "$TMPDIR/tarballs" 2>/dev/null
