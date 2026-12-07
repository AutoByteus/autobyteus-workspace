// The devkit CLI as `dist/cli.js` runs it (`runCliProcess`: same commands, same message-only
// failure and exit code 1), but with no standard install location. A test that needs "no AutoByteus
// installation" then never finds the AutoByteus installed on the machine running it, such as
// /Applications/AutoByteus.app on a developer's Mac. --autobyteus and AUTOBYTEUS_INSTALLATION
// still work as they do for the real command.
//
//   node tests/helpers/cli-without-standard-locations.mjs <command> [options]
import { runCliProcess } from '../../dist/cli.js';

await runCliProcess(process.argv.slice(2), { standardLocations: [] });
