/**
 * Every test process is an ordinary computer's node, where the user installs the agent runtimes, whatever computer
 * runs the tests (autobyteus-151). An AutoByteus image marks itself with this file. There the node instead installs
 * and updates the agent runtimes itself, so a server started by a test asked the real npm registry for versions and
 * downloaded real runtimes into its data folder.
 *
 * The test setup runs it before every test file; a started server process gets it with `--import <this file>`. The
 * rules for an image's node are tested with facts passed in (`agent-runtime-node-policy.test.ts`), and a real image
 * node in containers (`agent-runtime-node-installs-container.e2e.test.ts`).
 */
import fs from 'node:fs';

const IMAGE_MARKER = '/opt/autobyteus/system-level';
const existsSync = fs.existsSync;

fs.existsSync = (path) => path !== IMAGE_MARKER && existsSync(path);
