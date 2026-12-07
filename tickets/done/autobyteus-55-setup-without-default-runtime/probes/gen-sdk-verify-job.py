# A local runner script for the `verify` job of release-application-sdk.yml (branch run).
import sys, yaml
wt, commit, F = sys.argv[1:4]
w = yaml.safe_load(open(f"{wt}/.github/workflows/release-application-sdk.yml"))
L = ["set -euo pipefail", "export PATH=/tmp/sm-bin:$PATH", f"ROOT={F}/sdk", "rm -rf $ROOT && mkdir -p $ROOT/runner-temp",
     f"git clone --no-local {wt} $ROOT/clone", f"cd $ROOT/clone && git checkout --quiet {commit} && git log --oneline -1",
     "export RUNNER_TEMP=$ROOT/runner-temp GITHUB_ENV=$ROOT/github-env GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace", "touch $GITHUB_ENV",
     'echo "node $(node --version) pnpm $(pnpm --version) npm $(npm --version)"']
CHOICES = {"REF_TYPE": "branch", "REF_NAME": "autobyteus-55-setup-without-default-runtime"}
for st in w["jobs"]["verify"]["steps"]:
    name = st.get("name") or st.get("uses")
    if "uses" in st:
        L.append("echo '== SKIP (action, emulated): " + name + "'")
        continue
    L.append("echo '== STEP: " + name + "'")
    L.append("( cd $ROOT/clone")
    for k in (st.get("env") or {}):
        L.append("export " + k + "='" + CHOICES[k] + "'")
    if "${{" in st["run"]:
        raise SystemExit("expression in " + name)
    L.append(st["run"])
    L.append(")")
L.append("echo SDK_VERIFY_JOB_DONE")
open(f"{F}/sdk-job.sh", "w").write("\n".join(L) + "\n")
