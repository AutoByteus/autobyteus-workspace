// IMP-09 | autobyteus-830 | test-only preload: starts the poll of a reconfigured `alternate/frontend` folder 1 s late,
// as a busy thread pool delays its first read. Use: node --import <this file> --test ...
import { createRequire, syncBuiltinESMExports } from 'node:module';

const fs = createRequire(import.meta.url)('node:fs');
const watchFile = fs.watchFile;
fs.watchFile = (file, options, listener) => {
  if (!String(file).endsWith('/alternate/frontend')) return watchFile(file, options, listener);
  process.stderr.write('[delay-poll] alternate/frontend poll starts 1000 ms late\n');
  setTimeout(() => watchFile(file, options, listener), 1000);
  return undefined;
};
syncBuiltinESMExports();
