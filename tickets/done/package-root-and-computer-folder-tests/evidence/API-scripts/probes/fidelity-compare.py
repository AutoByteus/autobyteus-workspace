import re, sys
E = "/home/autobyteus/workspace/.codex/worktrees/package-root-and-computer-folder-tests/tickets/in-progress/package-root-and-computer-folder-tests/evidence/"
def table(name):
    rows = {}
    for line in open(E + name, errors="replace"):
        m = re.search(r"TABLE (.*?) => (\S+)\s*$", line)
        if m: rows[m.group(1)] = m.group(2)
    return rows
kernel = table("API-08-recording-unprivileged.log")   # ordinary user: the real kernel refuses, stand-in inactive
root = table("API-08-recording-real-root.log")        # real root: stand-in raised (kernel permits everything)
caps = table("API-08-recording-namespace-caps.log")   # permission-ignoring uid 65534: stand-in raised
print(f"rows: kernel {len(kernel)}, real-root stand-in {len(root)}, namespace-caps stand-in {len(caps)}")
print(f"{'call on the 0o000 folder (or below it)':48} | {'kernel (ordinary user)':22} | {'stand-in (real root)':22} | {'stand-in (ns caps)':22} | same as kernel")
same = 0
diffs = []
for k, v in kernel.items():
    r, c = root.get(k, "-"), caps.get(k, "-")
    ok = (r == v and c == v)
    same += ok
    if not ok: diffs.append(k)
    print(f"{k:48} | {v:22} | {r:22} | {c:22} | {'yes' if ok else 'NO'}")
print(f"\nidentical to the kernel's answer: {same} of {len(kernel)}; different: {len(diffs)}")
for k in diffs: print("  differs:", k, "| kernel:", kernel[k], "| stand-in:", root.get(k), "/", caps.get(k))
print("real-root and namespace-caps tables identical:", root == caps)
