import { describe, expect, it } from 'vitest';
import { KEY_PROBLEMS, keyProblemText, readKeyProblem, type KeyProblem } from '../../../src/secrets/key-problem.js';

const vault = { name: 'Mac Studio', address: 'https://host.docker.internal:29695' };
const base: KeyProblem = { problem: 'NO_KEY_IN_USE', keyring: 'provider.anthropic.api-key', label: 'Work', vault };

describe('key problem', () => {
  it.each(KEY_PROBLEMS)('%s: the text names provider or node, the vault and what to do', (problem) => {
    const text = keyProblemText({ ...base, problem });
    expect(text).toMatch(/Anthropic|Mac Studio/);
    expect(text).toContain('Key Vault: Mac Studio (https://host.docker.internal:29695).');
    expect(text).toContain('then continue.');
  });

  it('names the key when its label is known, and this node for its own vault', () => {
    expect(keyProblemText({ ...base, problem: 'KEY_REJECTED_BY_PROVIDER', vault: null }))
      .toBe('Anthropic refused the key “Work”. Key Vault: this node. Update the key or choose another one in Settings → Key Vault, then continue.');
    expect(keyProblemText({ ...base, problem: 'KEY_REJECTED_BY_PROVIDER', label: null, vault: null }))
      .toContain('Anthropic refused the key.');
  });

  it('reads its own form back, and nothing else', () => {
    expect(readKeyProblem(JSON.parse(JSON.stringify(base)))).toEqual(base);
    for (const other of [undefined, null, 'NO_KEY_IN_USE', {}, { problem: 'UNKNOWN', keyring: 'x' }, { problem: 'KEY_REMOVED' }]) {
      expect(readKeyProblem(other)).toBeNull();
    }
  });
});
