import sys
src, audit, dst = sys.argv[1:4]
lines = open(src).read().split('\n')
start = next(i for i, l in enumerate(lines) if l.startswith('describe.skipIf(!ENABLED)('))
end = next(i for i in range(start + 1, len(lines)) if lines[i] == '});')   # the first close after the main describe opens
add = open(audit).read().rstrip('\n').split('\n')
marker = 'const ENABLED = '
out = lines[:end] + add + lines[end:]
text = '\n'.join(out)
assert marker in text
text = text.replace(marker, 'const AUDIT_FROM = Date.now();\n' + marker, 1)
open(dst, 'w').write(text)
print('derived', dst, 'from', src, ': audit case inserted before line', end + 1, 'of the original (the close of the main describe, which opened at line', start + 1, ')')
