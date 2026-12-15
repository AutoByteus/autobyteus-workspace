import subprocess, shutil, sys, re
wt = '/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-843-windows-per-user-install'
mut = '/private/tmp/i843b/mut'  # a scratch copy of the committed classifier, its two neighbours and its test; the worktree is never touched
inc = f'{mut}/src/remote-access/services/network-interface-classifier.ts'
saved = '/private/tmp/i843b/data/classifier.real'
shutil.copy(inc, saved)
real = open(saved).read()

def rep(old_, new_):
    assert real.count(old_) == 1, old_
    return real.replace(old_, new_)

DNS = 'const confirmed = isTailscaleDnsName(reverseName)\n        || '
V6 = '\n        || tailscaleRangeAddressesOf(input.entries, entry.interfaceName).some((address) => isIP(address) === 6);'
variants = {
 'M0 the classifier as before this change (carrier-grade rule first, tunnels only)': open('/private/tmp/i843b/data/classifier.base').read(),
 'M1 no .ts.net mark': rep(DNS, 'const confirmed = false\n        || '),
 'M2 no Tailscale-IPv6 mark': rep(V6, ';'),
 'M3 no tailscale* interface-name mark': rep('entry.interfaceName.toLowerCase().startsWith("tailscale")', 'false'),
 'M4 the hardware-address rule runs before the marks': rep('      const reverseName = input.reverseNames.get(entry.address) ?? null;\n', '      if (hasHardwareAddress(entry)) {\n        continue;\n      }\n      const reverseName = input.reverseNames.get(entry.address) ?? null;\n'),
 'M5 an unconfirmed address with a hardware address goes to the local network': rep('} else if (!hasHardwareAddress(entry)) {', '} else {'),
 'M6 only addresses without a hardware address are looked up': rep('isConsidered(entry) && isIpv4TailscaleRange(parseIpv4Address(entry.address)!))\n    .map', 'isConsidered(entry) && !hasHardwareAddress(entry) && isIpv4TailscaleRange(parseIpv4Address(entry.address)!))\n    .map'),
 'M7 the IPv6 zone suffix is not removed': rep('entry.address.split("%", 1)[0] ?? entry.address', 'entry.address'),
 'M8 the IPv6 mark is read from any interface': rep('tailscaleRangeAddressesOf(input.entries, entry.interfaceName).some((address) => isIP(address) === 6)', 'input.entries.some((other) => tailscaleRangeAddressesOf(input.entries, other.interfaceName).some((address) => isIP(address) === 6))'),
 'M9 the helper returns every address of the interface': rep('    .filter((entry) => tailscaleNetworks.contains(entry.address, entry.family))\n', ''),
}
ENV = ['env', '-i', 'PATH=/Users/normy/.local/bin:/Users/normy/.nvm/versions/node/v22.21.1/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin', 'HOME=/private/tmp/i843b/home', 'TMPDIR=/private/tmp/i843b/tmp', 'LANG=C.UTF-8']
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
