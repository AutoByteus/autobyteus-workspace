import json, sys, re, collections
rows = [json.loads(l) for l in open(sys.argv[1]) if l.strip()]
stores = len(rows)
roots = set(); outside = collections.Counter(); inside = collections.Counter(); kinds = collections.Counter(); outside_with_rt = []
runtimes_in_tmp = collections.Counter(); max_folders = 0
for r in rows:
    tmp = r["tmp"].rstrip("/")
    max_folders = max(max_folders, len(r["rows"]))
    for f in r["rows"]:
        m = re.match(re.escape(tmp) + r"/(node-installs-[A-Za-z0-9]+)/(image-bin|system-bin)$", f["folder"])
        if m:
            roots.add(m.group(1)); inside[m.group(2)] += 1
            if m.group(2) == "system-bin" and f["count"] != 0: kinds["system-bin NOT EMPTY"] += 1
            for rt in f["runtimes"]: runtimes_in_tmp[(m.group(2), rt)] += 1
        else:
            outside[f["folder"]] += 1
            if f["runtimes"]: outside_with_rt.append((f["folder"], f["runtimes"]))
print(f"    stores opened: {stores} over {len(roots)} temp roots; folders per store: at most {max_folders}")
print(f"    folders under the test's own temp root: {dict(inside)}; system-bin entries non-empty: {kinds.get('system-bin NOT EMPTY', 0)}")
print(f"    folders OUTSIDE the temp root: {sum(outside.values())} {dict(outside)}")
print(f"    outside folders that hold one of the five runtimes (count of stores): {len(outside_with_rt)}" + (f"; e.g. {outside_with_rt[0]}" if outside_with_rt else ""))
print(f"    runtimes found inside image-bin (test-created fakes), by name: {dict(collections.Counter(rt for (k, rt) in runtimes_in_tmp.elements() if k == 'image-bin'))}")
