/**
 * A built server started with `--import <this file>` is a node on a computer, not in a container, also when the tests run
 * in one: Docker marks a container with this file. For a suite about something AutoByteus does not offer in a container,
 * such as the Computer Engine. What a node does in a container is tested with facts passed in
 * (`extension-availability.test.ts`).
 */
import fs from 'node:fs';

const CONTAINER_MARKER = '/.dockerenv';
const existsSync = fs.existsSync;

fs.existsSync = (path) => path !== CONTAINER_MARKER && existsSync(path);
