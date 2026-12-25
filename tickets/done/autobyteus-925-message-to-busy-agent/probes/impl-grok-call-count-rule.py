# Ticket autobyteus-925 (SR-015), IR-009: grok-call-count-rule.py with a second variant to compare.
# usage: python3 -I impl-grok-call-count-rule.py [--amended] <case>.log ...
# as designed: a cut or failed added call is taken off. --amended: only when the prompt had no tool call.
import re, sys
bad = 0
AMENDED = sys.argv[1] == '--amended'
if AMENDED: del sys.argv[1]
print('rule: ' + ('amended: a cut call is taken off only in a prompt without a tool call' if AMENDED else 'as designed'))
print(f"{'case':36}{'prompt':8}{'end':11}{'true':>5}{'Grok':>6}{'rule':>6}")
for path in sys.argv[1:]:
    case = path.rsplit('/', 1)[-1][:-4]; prompt = 0
    answered = open_call = tools = False; extra = 0
    for line in open(path):
        if ' agent_message_chunk ' in line: answered = True
        elif re.search(r' tool_call ', line):
            answered = False; extra += open_call; open_call = False; tools = True
        elif 'steer_settled' in line and '"delivered"' in line:
            if answered: extra += open_call; open_call = True; answered = False
        elif '"sessionUpdate":"turn_completed"' in line:
            prompt += 1; stop = re.search(r'"stop_reason":"(\w+)"', line)[1]
            if open_call and (stop not in ('cancelled', 'error') or (AMENDED and tools)): extra += 1
            out = re.search(r'"outputTokens":(\d+)', line); calls = re.search(r'"modelCalls":(\d+)', line)
            if out and calls:
                true, named = int(out[1]) // 20, int(calls[1]); ok = true == named + extra; bad += not ok
                print(f"{case:36}{prompt:<8}{stop:11}{true:>5}{named:>6}{named + extra:>6}  {'' if ok else 'WRONG'}")
            else: print(f"{case:36}{prompt:<8}{stop:11}  no usage" if out is None else line)
            answered = open_call = tools = False; extra = 0
print('wrong:', bad)
