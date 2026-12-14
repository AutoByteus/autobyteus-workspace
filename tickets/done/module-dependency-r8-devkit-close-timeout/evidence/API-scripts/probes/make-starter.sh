set -u
K=autobyteus-application-devkit; R=$PWD
S=$TMPDIR/starter-real; rm -rf $S; mkdir -p $S/sample-app
node --input-type=module -e "
import fs from 'node:fs/promises';
import path from 'node:path';
import { materializeApplicationTemplate, packApplicationProject } from '$R/$K/dist/index.js';
const target = '$S/sample-app';
await materializeApplicationTemplate({ targetDirectory: target, applicationId: 'sample-app', applicationName: 'Sample App', force: true });
await fs.mkdir(path.join(target, 'node_modules', '@autobyteus'), { recursive: true });
for (const [name, dir] of [['application-devkit', '$K'], ['application-frontend-sdk', 'autobyteus-application-frontend-sdk'], ['application-backend-sdk', 'autobyteus-application-backend-sdk'], ['application-sdk-contracts', 'autobyteus-application-sdk-contracts']]) {
  await fs.symlink('$R/' + dir, path.join(target, 'node_modules', '@autobyteus', name), 'dir');
}
await packApplicationProject({ projectRoot: target });
console.log('starter packed at', target);
"
echo "importable package: $(ls $S/sample-app/dist/importable-package | head -5 | tr '\n' ' ')"
echo "config standalone.enabled: $(grep -rn "standalone" $S/sample-app/application-devkit.config.* 2>/dev/null | head -3 | tr '\n' ' ')"
