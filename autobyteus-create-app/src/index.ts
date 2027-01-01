#!/usr/bin/env node
import { runCreateCommand } from '@autobyteus/application-devkit';

try {
  await runCreateCommand(process.argv.slice(2));
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
