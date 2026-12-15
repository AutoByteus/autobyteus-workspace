import subprocess, shutil, sys, re
wt = '/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-843-windows-per-user-install'
mut = '/private/tmp/i843c/mut'  # a scratch copy of the committed classifier, its two neighbours and its test; the worktree is never touched
inc = f'{mut}/src/remote-access/services/network-interface-classifier.ts'
saved = '/private/tmp/i843c/data/classifier.real'
shutil.copy(inc, saved)
real = open(saved).read()

def rep(old_, new_):
    assert real.count(old_) == 1, old_
    return real.replace(old_, new_)

CAND = '!hasHardwareAddress(entry) || (wslNetworking === "mirrored" && entry.cidr?.endsWith("/32") === true)'
DNS = 'const confirmed = isTailscaleDnsName(reverseName)\n        || '
V6 = '\n        || tailscaleRangeAddressesOf(input.entries, entry.interfaceName).some((address) => isIP(address) === 6);'
variants = {
 'M0 the round 2 classifier (marks on any hardware-address interface)': open('/private/tmp/i843c/data/classifier.round2').read(),
 'M1 the candidate rule ignores the mode (any /32 with a hardware address)': rep(CAND, '!hasHardwareAddress(entry) || entry.cidr?.endsWith("/32") === true'),
 'M2 the candidate rule ignores the prefix (mirrored mode only)': rep(CAND, '!hasHardwareAddress(entry) || wslNetworking === "mirrored"'),
 'M3 a null prefix length counts as /32': rep('entry.cidr?.endsWith("/32") === true', 'entry.cidr?.endsWith("/32") !== false'),
 'M4 the lookup list ignores the candidate rule': rep(' && isTailscaleCandidate(entry, wslNetworking))\n    .map', ')\n    .map'),
 'M5 the classifier ignores the candidate rule': rep('      if (!isTailscaleCandidate(entry, input.wslNetworking)) {\n        continue;\n      }\n', ''),
 'M6 an unconfirmed candidate with a hardware address goes to the local network': rep('} else if (!hasHardwareAddress(entry)) {', '} else {'),
 'M7 a tunnel needs the mirrored mode too': rep('!hasHardwareAddress(entry) || (wslNetworking', 'wslNetworking === "mirrored" && (!hasHardwareAddress(entry) || wslNetworking'),
 'M8 no .ts.net mark': rep(DNS, 'const confirmed = false\n        || '),
 'M9 no Tailscale-IPv6 mark': rep(V6, ';'),
 'M10 no tailscale* interface-name mark': rep('entry.interfaceName.toLowerCase().startsWith("tailscale")', 'false'),
 'M11 the IPv6 mark is read from any interface': rep('tailscaleRangeAddressesOf(input.entries, entry.interfaceName).some((address) => isIP(address) === 6)', 'input.entries.some((other) => tailscaleRangeAddressesOf(input.entries, other.interfaceName).some((address) => isIP(address) === 6))'),
 'M12 the IPv6 zone suffix is not removed': rep('entry.address.split("%", 1)[0] ?? entry.address', 'entry.address'),
}
ENV = ['env', '-i', 'PATH=/Users/normy/.local/bin:/Users/normy/.nvm/versions/node/v22.21.1/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin', 'HOME=/private/tmp/i843c/home', 'TMPDIR=/private/tmp/i843c/tmp', 'LANG=C.UTF-8']
try:
    for name, text in variants.items():
        open(inc, 'w', encoding='utf-8').write(text)
        r = subprocess.run(ENV + ['/bin/bash', '-c', f'cd {mut} && nice -n 10 {wt}/autobyteus-server-ts/node_modules/.bin/vitest run --root {mut} --no-watch 2>&1'], capture_output=True, text=True)
        out = re.sub(r'\x1b\[[0-9;]*m', '', r.stdout)
        fails = sorted({l.split(' > ')[-1].strip() for l in out.splitlines() if l.startswith(' FAIL ') and ' > ' in l})
        summary = [l.strip() for l in out.splitlines() if l.strip().startswith('Tests ')]
        print(f'== {name}')
        print('   ' + ' | '.join(summary))
        for f in fails: print('   fails:', f[:150])
        sys.stdout.flush()
finally:
    shutil.copy(saved, inc)
print('restored identical:', open(inc).read() == real)
