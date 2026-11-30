import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
// @ts-expect-error a plain .mjs module of the probes, without types
import { caseModulesOf, duplicateCaseIds } from '../mobile-shell-case-ids.mjs';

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

  it('finds no duplicate in the probe and the case modules it imports today', () => {
    const dir = path.resolve(__dirname, '..');
    const probe = readFileSync(path.join(dir, 'mobile-shell-probe.mjs'), 'utf8');
    const modules: string[] = caseModulesOf(probe);
    expect(modules.length).toBeGreaterThan(0);
    const sources = [{ name: 'mobile-shell-probe.mjs', text: probe },
      ...modules.map((name) => ({ name, text: readFileSync(path.join(dir, name), 'utf8') }))];
    expect(duplicateCaseIds(sources)).toEqual([]);
  });
});
