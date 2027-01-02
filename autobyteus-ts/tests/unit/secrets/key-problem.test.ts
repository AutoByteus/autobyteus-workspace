import { describe, expect, it } from 'vitest';
import { applicationErrorText, KEY_PROBLEMS, keyProblemOfError, keyProblemText, readKeyProblem, type KeyProblem } from '../../../src/secrets/key-problem.js';

const vault = { name: 'Mac Studio', address: 'https://host.docker.internal:29695' };
const base: KeyProblem = { problem: 'NO_KEY_IN_USE', keyring: 'provider.anthropic.api-key', label: 'Work', vault };

describe('key problem', () => {
  it.each(KEY_PROBLEMS)('%s: the text names provider or node, the vault and what to do', (problem) => {
    const text = keyProblemText({ ...base, problem });
    expect(text).toMatch(/Anthropic|Mac Studio/);
    expect(text).toContain('Key Vault: Mac Studio (https://host.docker.internal:29695).');
    expect(text).toContain('then continue.');
  });

  it.each(KEY_PROBLEMS)('%s: an application only learns the provider', (problem) => {
    const issue = { ...base, problem };
    expect(applicationErrorText(keyProblemText(issue), issue)).toBe(
      "The Anthropic key can't be used. The owner of this AutoByteus can fix it in Settings → Key Vault."
    );
  });

  it('leaves other failures and a missing message alone', () => {
    expect(applicationErrorText('Network error')).toBe('Network error');
    expect(applicationErrorText(null, null)).toBeNull();
  });

  it('names the key when its label is known, and this node for its own vault', () => {
    expect(keyProblemText({ ...base, problem: 'KEY_REJECTED_BY_PROVIDER', vault: null }))
      .toBe('Anthropic refused the key of “Work”. Key Vault: this node. Update the key or choose another one in Settings → Key Vault, then continue.');
    expect(keyProblemText({ ...base, problem: 'KEY_REJECTED_BY_PROVIDER', label: null, vault: null }))
      .toContain('Anthropic refused the key.');
  });

  it('finds the problem on the error, through wrapping, and in an aggregate with a shared cause', () => {
    const direct = Object.assign(new Error('missing'), { keyProblem: base });
    const wrapped = new Error('member failed', { cause: direct });
    const aggregate = new AggregateError([new Error('cleanup'), wrapped], 'activation');
    expect(keyProblemOfError(direct)).toEqual(base);
    expect(keyProblemOfError(wrapped)).toEqual(base);
    expect(keyProblemOfError(new Error('start', { cause: aggregate }))).toEqual(base);
    const loop = new Error('ordinary');
    loop.cause = loop;
    expect(keyProblemOfError(new AggregateError([loop, loop], 'ordinary'))).toBeNull();
    expect(keyProblemOfError({ keyProblem: { problem: 'invalid' }, message: keyProblemText(base) })).toBeNull();
    expect(keyProblemOfError(null)).toBeNull();
  });

  it('reads its own form back, and nothing else', () => {
    expect(readKeyProblem(JSON.parse(JSON.stringify(base)))).toEqual(base);
    for (const other of [undefined, null, 'NO_KEY_IN_USE', {}, { problem: 'UNKNOWN', keyring: 'x' }, { problem: 'KEY_REMOVED' }]) {
      expect(readKeyProblem(other)).toBeNull();
    }
  });
});
