from pathlib import Path
import re,sys,shutil
src=Path('/private/tmp/a801/ev')
dest=Path('/Users/normy/autobyteus_org/api-e2e-reports/autobyteus-801-computer-engine-live/evidence')
for suite in sys.argv[1:]:
 d=dest/suite
 d.mkdir(exist_ok=True)
 lines=(src/suite/'run.log').read_text().splitlines()
 report='\n'.join(l for l in lines if re.search('✓ |× |↓ |Test Files| Tests +[0-9]| Duration | Start at |FAIL |Error: ',l))
 print(suite,report[-200:])
 (d/'run.txt').write_text(report+'\n')
 for f in (src/suite).glob('*.json'):
  if re.fullmatch(r'[A-Z]+-(?:\d+|cleanup)\.json',f.name):shutil.copy(f,d/f.name)
 if (src/suite/'remaining.txt').exists(): (d/'run.txt').open('a').write('Remaining test-labeled containers: '+str(len((src/suite/'remaining.txt').read_text().splitlines()))+'\n')
