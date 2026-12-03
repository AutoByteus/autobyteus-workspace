// Test-only preload: `node --import <this file> dist/cli.js dev …` starts the project's file
// watcher late (slow-watcher-hooks.mjs), as a loaded machine does.
//
// `dev` can report "ready" before its watcher is up, and the watcher ignores what is already
// on disk. A test that edits a source file the moment it reads "ready" then passes only when
// the watcher happens to be quick. With the watcher late on purpose such a test fails every
// time instead of once in a while on a busy machine.
import { register } from 'node:module';

register('./slow-watcher-hooks.mjs', import.meta.url);
