import json, os, re, sys
repo = sys.argv[1]
total = missing = 0
for pkg in ["package.json", "autobyteus-web/package.json", "autobyteus-server-ts/package.json", "autobyteus-ts/package.json"]:
    d = os.path.dirname(pkg)
    for name, cmd in json.load(open(os.path.join(repo, pkg)))["scripts"].items():
        for m in re.finditer(r"(?:^|[\s\"'=])((?:\.\./|\./)?(?:tests|scripts|test-support|docker|electron|autobyteus-[\w-]+)/[\w./@-]+\.(?:mjs|js|ts|py|mts))", cmd):
            p = m.group(1)
            if "*" in p: continue
            total += 1
            if not os.path.exists(os.path.join(repo, d, p)):
                missing += 1; print(f"MISSING {pkg} {name}: {p}")
print(f"{total} file paths in package scripts; {missing} missing")
