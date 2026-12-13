import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { caseModulesOf, duplicateCaseIds } from '../../helpers/mobile-shell-case-ids.mjs';

/** The mobile-shell probe's case-ID guard (autobyteus-546 A11, AC-008). */
describe('mobile-shell probe case IDs', () => {
  const source = (name: string, ...ids: string[]) => ({ name, text: ids.map((id) => `await runCase('${id}', async () => {});`).join('\n') });

  it('refuses a duplicate of the existing form, across files and through journey()', () => {
    expect(duplicateCaseIds([source('a-cases.mjs', 'MSP-12'), source('b-cases.mjs', 'MSP-12')])).toEqual([['MSP-12', ['a-cases.mjs', 'b-cases.mjs']]]);
    expect(duplicateCaseIds([source('probe.mjs', 'MSP-53'), { name: 'stopped-cases.mjs', text: "journey('MSP-53', 'x')" }]))
      .toEqual([['MSP-53', ['probe.mjs', 'stopped-cases.mjs']]]);
  });

  it('refuses a duplicate of the per-ticket form', () => {
    expect(duplicateCaseIds([source('a-cases.mjs', 'MSP-546-1'), source('b-cases.mjs', 'MSP-546-1')]))
      .toEqual([['MSP-546-1', ['a-cases.mjs', 'b-cases.mjs']]]);
  });

  it('keeps two tickets\' cases apart by construction, and the two forms apart from each other', () => {
    expect(duplicateCaseIds([source('a-cases.mjs', 'MSP-546-1', 'MSP-546-2'), source('b-cases.mjs', 'MSP-547-1', 'MSP-546')])).toEqual([]);
  });

  it('names the case modules a probe imports from its own folder and from other folders, as relative specifiers', () => {
    const probe = [
      "import { runA } from './a-cases.mjs';",
      "import {\n  runB,\n} from '../orgs/b-cases.mjs';",
      "import { helper } from '../helpers/not-a-case-module.mjs';",
      "// `c-cases.mjs` named in a comment is not an import",
    ].join('\n');
    expect(caseModulesOf(probe)).toEqual(['./a-cases.mjs', '../orgs/b-cases.mjs']);
  });

  it('finds no duplicate in the probe and every case module it imports today', () => {
    const dir = path.resolve(__dirname, '../../phone');
    const probe = readFileSync(path.join(dir, 'mobile-shell-probe.mjs'), 'utf8');
    const modules: string[] = caseModulesOf(probe);
    const imported = [...probe.matchAll(/from '([^']*-cases\.mjs)'/g)].map((match) => match[1]);
    expect(modules.length).toBeGreaterThan(0);
    expect(modules).toEqual(imported);
    expect(modules.some((specifier) => specifier.startsWith('../'))).toBe(true);
    const sources = [{ name: 'mobile-shell-probe.mjs', text: probe },
      ...modules.map((specifier) => ({ name: path.basename(specifier), text: readFileSync(path.resolve(dir, specifier), 'utf8') }))];
    expect(duplicateCaseIds(sources)).toEqual([]);
  });
});
