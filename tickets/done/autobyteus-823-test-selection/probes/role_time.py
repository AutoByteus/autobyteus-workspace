"""Time per role per ticket from the agents' raw traces (autobyteus-823).

Usage: python3 -I role_time.py <agent_teams dir> <since YYYY-MM-DD> [role ...]
For each Software Engineering Team run and each role (default: implementation_engineer, api_e2e_engineer):
  busy_h    the union of the role's turns (first to last event of a turn) and of its own background runs (launch to
            completion notice): the time the role was working or waiting for its own run.
  test_h    the union of the intervals of commands that run a test suite, a test file or a probe (foreground: start to
            result; background: launch to completion notice).
  whole_h   the part of test_h in whole-suite or whole-probe runs (a suite script with no path, case or name filter).
  build_h   the union of build, install, prepare and typecheck commands.
  wait_bg_h the part of test_h + build_h spent in background runs while the role had no turn open (pure waiting).
The ticket is the ticket folder the role's commands name most often.
"""
import json, os, re, sys, glob, datetime, collections

root, since = sys.argv[1], sys.argv[2]
roles = sys.argv[3:] or ["implementation_engineer", "api_e2e_engineer"]
since_ts = datetime.datetime.strptime(since, "%Y-%m-%d").timestamp()

TEST = re.compile(r"vitest|test:unit|test:integration|test:e2e|test:nuxt|test:electron|test:conversation-order|test:native-input|"
                  r"mobile-shell|probe|unittest|node --test|xcodebuild[^|\n]*test|connectedAndroidTest|pnpm (-C \S+ )?test\b|"
                  r"application-sdk:verify|release_smoke|suites?\.sh|phone-probe", re.I)
BUILD = re.compile(r"\bbuild(:\S+)?\b|nuxt prepare|pnpm install|typecheck|prepare:source|test:integration:prepare|gradlew|prepare-demo-web", re.I)
WHOLE = re.compile(r"(test:unit|test:integration|test:e2e|test:nuxt|test:electron|test:e2e:mobile-shell)(?![:\w-])(?![^\n;&|]*?(tests?/|\.spec|\.test|--cases|\s-t\s|--testNamePattern))", re.I)

def union(iv):
    iv = sorted(i for i in iv if i[1] > i[0]); out = []
    for s, e in iv:
        if out and s <= out[-1][1]: out[-1][1] = max(out[-1][1], e)
        else: out.append([s, e])
    return out
def total(iv): return sum(e - s for s, e in union(iv))
def minus(a, b):
    """Length of union(a) not covered by union(b)."""
    a, b = union(a), union(b); t = 0.0
    for s, e in a:
        cur = s
        for bs, be in b:
            if be <= cur or bs >= e: continue
            if bs > cur: t += bs - cur
            cur = max(cur, be)
        if cur < e: t += e - cur
    return t

def command_of(e):
    a = e.get("tool_args") or {}
    c = a.get("command") or a.get("cmd") or ""
    if isinstance(c, list): c = " ".join(map(str, c))
    return c

print("\t".join(["ticket", "role", "team", "start", "busy_h", "test_h", "whole_h", "build_h", "wait_bg_h", "rounds"]))
for team in sorted(glob.glob(os.path.join(root, "software_engineering_team_*"))):
    for role in roles:
        for run in glob.glob(os.path.join(team, f"{role}_*")):
            ev = []
            for f in sorted(glob.glob(os.path.join(run, "raw_traces_*.jsonl"))):
                for line in open(f, errors="replace"):
                    try: ev.append(json.loads(line))
                    except Exception: pass
            ev.sort(key=lambda e: e.get("ts", 0))
            if not ev or ev[0].get("ts", 0) < since_ts: continue
            names = collections.Counter()
            for e in ev:
                names.update(re.findall(r"tickets/(?:in-progress|done)/([\w.-]+)", command_of(e)))
            ticket = names.most_common(1)[0][0] if names else "?"
            turns = collections.defaultdict(list)
            for e in ev: turns[e.get("turn_id")].append(e["ts"])
            turn_iv = [[min(v), max(v)] for v in turns.values()]
            rounds = sum(1 for e in ev if e.get("trace_type") == "user" and "You received a message" in (e.get("content") or ""))
            calls = {e["tool_call_id"]: e for e in ev if e.get("trace_type") == "tool_call" and e.get("tool_call_id")}
            notices = [(e["ts"], e.get("content") or "") for e in ev if e.get("trace_type") == "system_task_notification"]
            test_iv, whole_iv, build_iv, bg_iv = [], [], [], []
            for e in ev:
                if e.get("trace_type") != "tool_result": continue
                c = calls.get(e.get("tool_call_id"))
                if not c: continue
                cmd = command_of(c)
                if not cmd: continue
                a = c.get("tool_args") or {}
                s, en, bg = c["ts"], e["ts"], False
                if a.get("run_in_background"):
                    desc = a.get("description") or ""
                    hit = next((t for t, txt in notices if t > s and desc and desc in txt), None)
                    if hit is None: continue
                    en, bg = hit, True
                if TEST.search(cmd):
                    test_iv.append([s, en])
                    if WHOLE.search(cmd): whole_iv.append([s, en])
                elif BUILD.search(cmd): build_iv.append([s, en])
                else: continue
                if bg: bg_iv.append([s, en])
            busy = total(turn_iv + bg_iv)
            wait_bg = minus(bg_iv, turn_iv)
            print("\t".join([ticket, role.replace("_engineer", ""), os.path.basename(team)[-8:],
                             datetime.datetime.fromtimestamp(ev[0]["ts"]).strftime("%m-%d"),
                             f"{busy/3600:.1f}", f"{total(test_iv)/3600:.1f}", f"{total(whole_iv)/3600:.1f}",
                             f"{total(build_iv)/3600:.1f}", f"{wait_bg/3600:.1f}", str(rounds)]))
