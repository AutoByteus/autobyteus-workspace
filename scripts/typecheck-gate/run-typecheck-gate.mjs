// The type gate's runner, shared by the packages' `scripts/typecheck.mjs`. Each package passes its projects, baseline
// and test-file rule; this runner owns the sequence and the exit policy:
// - every project's compiler runs with the package's pinned version (resolved from `packageRoot`);
// - production files (every file that is not a test file by the package's rule, including other packages' sources a
//   project reaches) must have no type errors;
// - test files may not exceed their counts in the baseline; a lower count also fails until `--update-baseline`
//   shrinks the baseline, which refuses any growth;
// - it fails closed: a compiler that cannot be found or started, ends by a signal, exits non-zero without a
//   diagnostic, or prints an error without a file or a line the rules do not know fails the gate.
//   Counts are then incomplete: report errors seen, but never claim that a file has fewer errors.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import {
  compareWithBaseline,
  countTestFileErrors,
  parseCompilerOutput,
  readBaseline,
  shrinkBaseline,
} from './typecheck-gate-rules.mjs';

function log(message) {
  console.log(`[typecheck] ${message}`);
}

function runProject(project, packageRoot, requireFromPackage) {
  const label = `${project.name} (${project.config})`;
  let compilerPath;
  try {
    compilerPath = requireFromPackage.resolve(project.compiler);
  } catch (error) {
    return { label, failures: [`${label}: the compiler ${project.compiler} cannot be found: ${error.message}`], diagnostics: [] };
  }
  const started = Date.now();
  const heapArgs = project.heapMb ? [`--max-old-space-size=${project.heapMb}`] : [];
  const result = spawnSync(process.execPath, [...heapArgs, compilerPath, '-p', project.config, '--noEmit', '--pretty', 'false'], {
    cwd: packageRoot,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  });
  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  if (result.error) {
    return { label, failures: [`${label}: the compiler could not be started: ${result.error.message}`], diagnostics: [] };
  }
  const stdout = parseCompilerOutput(result.stdout, packageRoot);
  const stderr = parseCompilerOutput(result.stderr, packageRoot);
  const diagnostics = [...stdout.diagnostics, ...stderr.diagnostics];
  if (result.signal) {
    // Name the cause when the compiler printed one (for example V8's "Reached heap limit" before SIGABRT).
    const fatal = `${result.stderr}\n${result.stdout}`.split('\n').find((line) => /FATAL ERROR/.test(line));
    return { label, failures: [`${label}: the compiler ended by signal ${result.signal}${fatal ? ` (${fatal.trim()})` : ''}`], diagnostics };
  }
  const failures = [];
  for (const line of [...stdout.unattributed, ...stderr.unattributed]) failures.push(`${label}: an error without a file: ${line}`);
  for (const line of stdout.unexpected) failures.push(`${label}: unexpected compiler output: ${line}`);
  if (result.status !== 0 && diagnostics.length === 0 && failures.length === 0) {
    const stderrText = result.stderr.trim();
    failures.push(`${label}: the compiler exited with ${result.status} without a diagnostic${stderrText ? `: ${stderrText}` : ''}`);
  }
  for (const line of stderr.unexpected) log(`${label} stderr: ${line}`);
  log(`${label}: ${diagnostics.length} errors, exit ${result.status}, ${seconds}s`);
  return { label, failures, diagnostics };
}

function printDiagnostics(heading, diagnostics) {
  if (diagnostics.length === 0) return;
  console.error(`\n${heading}`);
  for (const diagnostic of diagnostics) console.error(diagnostic.lines.join('\n'));
}

/**
 * Runs one package's gate and returns its exit code (0 pass, 1 fail).
 * @param {object} options
 * @param {string} options.packageRoot absolute package root; compilers and project configs resolve from it
 * @param {string} options.baselinePath the package's `typecheck-baseline.json`
 * @param {{ name: string, compiler: string, config: string, heapMb?: number }[]} options.projects
 * @param {(packagePath: string) => boolean} options.isTestFile the package's test-file rule
 * @param {boolean} options.updateBaseline shrink the baseline instead of judging it
 */
export function runTypecheckGate({ packageRoot, baselinePath, projects, isTestFile, updateBaseline }) {
  let baseline;
  try {
    if (!fs.existsSync(baselinePath)) throw new Error(`${path.basename(baselinePath)} is missing`);
    baseline = readBaseline(fs.readFileSync(baselinePath, 'utf8'));
  } catch (error) {
    console.error(`[typecheck] FAIL: cannot read the baseline: ${error.message}`);
    return 1;
  }

  const requireFromPackage = createRequire(path.join(packageRoot, 'package.json'));
  const results = projects.map((project) => runProject(project, packageRoot, requireFromPackage));
  const failures = results.flatMap((result) => result.failures);
  const incomplete = failures.length > 0;
  const diagnostics = results.flatMap((result) => result.diagnostics);
  const productionDiagnostics = diagnostics.filter((diagnostic) => !isTestFile(diagnostic.file));
  const counts = countTestFileErrors(diagnostics, isTestFile);
  const { added, higher, lower } = compareWithBaseline(counts, baseline);
  const testErrorTotal = Object.values(counts).reduce((sum, count) => sum + count, 0);
  const baselineTotal = Object.values(baseline).reduce((sum, count) => sum + count, 0);

  for (const failure of failures) console.error(`[typecheck] FAIL: ${failure}`);
  printDiagnostics('Production files must have no type errors:', productionDiagnostics);
  const growingFiles = new Set([...added, ...higher].map(({ file }) => file));
  printDiagnostics(
    'Test files above their baseline count:',
    diagnostics.filter((diagnostic) => growingFiles.has(diagnostic.file)),
  );
  for (const { file, count } of added) console.error(`[typecheck] new test file with errors: ${file} (${count})`);
  for (const { file, count, baseline: listed } of higher) console.error(`[typecheck] more errors than the baseline: ${file} (${count}, baseline ${listed})`);
  if (!incomplete) {
    for (const { file, count, baseline: listed } of lower) {
      console.error(`[typecheck] fewer errors than the baseline: ${file} (${count}, baseline ${listed})`);
    }
  }

  log(`production errors: ${productionDiagnostics.length}; test-file errors: ${testErrorTotal} in ${Object.keys(counts).length} files `
    + `(baseline ${baselineTotal} in ${Object.keys(baseline).length} files)`
    + (incomplete ? '; counts incomplete because of the failure above' : ''));

  if (incomplete || productionDiagnostics.length > 0) {
    if (updateBaseline) console.error('[typecheck] the baseline was not updated');
    console.error('[typecheck] FAIL');
    return 1;
  }

  if (updateBaseline) {
    const shrunk = shrinkBaseline(counts, baseline);
    if (shrunk.refused) {
      console.error('[typecheck] FAIL: the baseline only shrinks; fix the new or higher test-file errors above');
      return 1;
    }
    fs.writeFileSync(baselinePath, `${JSON.stringify(shrunk.baseline, null, 2)}\n`);
    log(`baseline written: ${testErrorTotal} errors in ${Object.keys(shrunk.baseline).length} files (was ${baselineTotal} in ${Object.keys(baseline).length})`);
    return 0;
  }

  if (added.length > 0 || higher.length > 0) {
    console.error('[typecheck] FAIL: fix the new type errors in the test files above');
    return 1;
  }
  if (lower.length > 0) {
    console.error('[typecheck] FAIL: test-file errors went down; shrink the baseline with `pnpm typecheck:update-baseline`');
    return 1;
  }
  log('PASS');
  return 0;
}
