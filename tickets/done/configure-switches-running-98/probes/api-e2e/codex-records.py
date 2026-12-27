# Which model and effort ran each marked turn, from the test's own Codex session records; also the hand-over in that turn.
import glob, json, re, sys
home, markers = sys.argv[1], sys.argv[2].split(',')
files = glob.glob(home + '/sessions/**/*.jsonl', recursive=True)
print('session files read:', len(files))
for marker in markers:
    found = []
    for f in files:
        lines = [json.loads(l) for l in open(f) if l.strip()]
        for at, l in enumerate(lines):
            p = l.get('payload', {})
            if l.get('type') != 'response_item' or p.get('role') != 'user':
                continue
            text = '\n'.join(c.get('text', '') for c in p.get('content', []) if isinstance(c, dict))
            if not re.search(r'(^|\n)%s\b' % marker, text):
                continue
            context = next((x for x in reversed(lines[:at + 1]) if x.get('type') == 'turn_context'), None)
            found.append({'session': f[-41:-6], 'model': context['payload'].get('model') if context else None,
                          'effort': context['payload'].get('effort') if context else None,
                          'handOverInTurn': '[System: runtime hand-over]' in text, 'at': l.get('timestamp', '')[11:19]})
    print(marker, json.dumps(found))
