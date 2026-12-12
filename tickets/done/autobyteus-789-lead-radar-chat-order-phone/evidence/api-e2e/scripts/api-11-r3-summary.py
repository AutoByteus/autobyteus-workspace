"""API-11: combine scratch browser ledgers; retain unknown console counts and reject unaccounted errors."""
import datetime, json, pathlib, sys
e = pathlib.Path(__file__).resolve().parents[1] / 'logs'
pending = set((e/'API-11-remaining.log').read_text().strip().splitlines()[-1].split(','))
assert len(pending) == 66
runs = {}
covered = set()
for label in sys.argv[1:]:
    raw = json.loads((pathlib.Path('/private/tmp/api789/phone') / label / 'mobile-shell-probe.json').read_text())
    part = {key: raw[key] for key in ('startedAt','finishedAt','result','error','summary','cleanup')}
    errors = [x['case'] for x in raw['browserErrors'] if not x['known']]
    part['unknownByCase'] = errors
    assert raw['cleanup'] == dict(frontendExited=True, serversLeft=0, rootRemoved=True)
    assert raw['error'] is None
    if errors:
        assert label == 'reconnect' and errors == ['MSP-27'] * 4 and raw['result'] == 'Fail'
    elif label == 'restored':
        assert raw['result'] == 'Fail' and raw['summary']['cases']['MSP-83-5'] == 'Fail'
        part['failure'] = raw['cases']['MSP-83-5']
    else:
        assert raw['result'] == 'Pass'
    if label == 'dual-wire':
        part['concurrentPhones'] = raw['cases']['MSP-83-5']
    for case, verdict in raw['summary']['cases'].items():
        if label == 'restored' and case == 'MSP-83-5': continue
        assert verdict == 'Pass'
        if case not in errors: covered.add(case)
    runs[label] = part
assert not covered - pending
data = dict(step="API-11 IR-004 205b517820 macOS arm64 phone-probe.sh --cases (commands in API-11-r3-*.log)",
            recordedAt=datetime.datetime.now().astimezone().isoformat(),
            runs=runs, previouslyPassed=85, passed=len(covered), remaining=sorted(pending-covered))
print(json.dumps(data,indent=2))
