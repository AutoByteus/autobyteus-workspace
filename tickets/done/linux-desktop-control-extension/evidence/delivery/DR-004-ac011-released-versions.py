import json, secrets, subprocess, sys, time
cred = "own_" + secrets.token_urlsafe(32)
def sh(*a, check=True):
    return subprocess.run(a, capture_output=True, text=True, timeout=300, check=check).stdout
def start(tag, name):
    boot = ("rm -f /.dockerenv; mkdir -p /tmp/node-data && printf 'APP_ENV=production\\nAUTOBYTEUS_SERVER_HOST=http://127.0.0.1:8000\\n' > /tmp/node-data/.env"
            " && cd /opt/autobyteus/server-package && exec node dist/app.js --host 127.0.0.1 --port 8000 --data-dir /tmp/node-data")
    sh("docker","run","-d","--name",name,"--init","-e","AUTOBYTEUS_DESKTOP_EMBEDDED_NODE=1","-e","AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL="+cred,
       "-e","AUTOBYTEUS_SERVER_HOST=http://127.0.0.1:8000","--entrypoint","bash",f"autobyteus/autobyteus-server:{tag}","-c",boot)
def inside(name, *a): return sh("docker","exec",name,*a, check=False)
def port(name):
    return "8000"
def gql(name, q, v=None):
    out = inside(name,"curl","-sS","-m","180","-H","content-type: application/json","-H","authorization: Bearer "+cred,
                 "-d",json.dumps({"query":q,"variables":v or {}}), f"http://127.0.0.1:{port(name)}/graphql")
    return json.loads(out)
F = "id state installedVersion catalogVersion notAvailableReason enabled ready message failureMessage"
def card(name):
    d = gql(name, "query { extensions(refreshCatalog: true) { catalog platform extensions { %s } } }" % F)["data"]["extensions"]
    c = [e for e in d["extensions"] if e["id"]=="desktop-control"]
    return d["catalog"], d["platform"], c[0] if c else None
for tag, name in (("1.5.21-beta.7","ab60d-ac011-b7"),("1.5.21-beta.8","ab60d-ac011-b8")):
    start(tag, name)
    for _ in range(100):
        if '"status"' in inside(name,"bash","-c",f"curl -s -m 3 http://127.0.0.1:{port(name)}/rest/health"): break
        time.sleep(3)
    print("==", tag)
    catalog, platform, c = card(name)
    print("catalog:", catalog, "| platform:", platform)
    print("card:", json.dumps(c, ensure_ascii=False))
    r = gql(name, 'mutation { installExtension(id: "desktop-control") { %s } }' % F)
    print("install:", json.dumps(r.get("errors") and [(e["message"], e.get("extensions",{}).get("code")) for e in r["errors"]] or r["data"]["installExtension"], ensure_ascii=False))
    time.sleep(8)
    print("card after:", json.dumps(card(name)[2], ensure_ascii=False))
    print("extension folder:", inside(name,"bash","-c",'d=/tmp/node-data/extensions/desktop-control; [ -d "$d" ] && grep -h -E "contractVersion|\\"version\\"" "$d/package/extension.json" | tr -d " \\n" || echo none').strip())
