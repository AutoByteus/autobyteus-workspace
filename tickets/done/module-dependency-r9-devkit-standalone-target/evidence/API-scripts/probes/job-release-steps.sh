set -u
rc=0
echo "=== node --test scripts/application-sdk/application-sdk-release.test.mjs"; node --test scripts/application-sdk/application-sdk-release.test.mjs; r=$?; echo "release test exit $r"; [ $r -ne 0 ] && rc=$r
echo "=== pnpm application-sdk:verify (no tag: the branch-push form)"; pnpm application-sdk:verify; r=$?; echo "application-sdk:verify exit $r"; [ $r -ne 0 ] && rc=$r
exit $rc
