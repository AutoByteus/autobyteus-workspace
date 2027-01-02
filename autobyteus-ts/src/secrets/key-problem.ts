/*
 * Why a run has no usable key (data contract C11). The run's keys record it, the failed turn carries it to every
 * window, and a start that is refused uses the same English text.
 */

export const KEY_PROBLEMS = [
  'NO_KEY_IN_USE',
  'VAULT_NOT_REACHABLE',
  'ACCESS_KEY_REFUSED',
  'SHARING_OFF',
  'KEY_REMOVED',
  'KEY_REJECTED_BY_PROVIDER',
] as const;

export type KeyProblemKind = (typeof KEY_PROBLEMS)[number];

export type KeyProblem = Readonly<{
  problem: KeyProblemKind;
  /** The keyring's ID, for example `provider.anthropic.api-key`. */
  keyring: string;
  /** The organization's label, or `null` when this node does not know it. */
  label: string | null;
  /** The other node's vault the key comes from, or `null` for this node's own vault. */
  vault: Readonly<{ name: string; address: string }> | null;
}>;

const KEYRING_NAMES: Readonly<Record<string, string>> = Object.freeze({
  'provider.openai.api-key': 'OpenAI',
  'provider.anthropic.api-key': 'Anthropic',
  'provider.mistral.api-key': 'Mistral',
  'provider.deepseek.api-key': 'DeepSeek',
  'provider.grok.api-key': 'Grok',
  'provider.kimi.api-key': 'Kimi',
  'provider.qwen.api-key': 'Qwen',
  'provider.glm.api-key': 'GLM',
  'provider.minimax.api-key': 'MiniMax',
  'provider.lmstudio.api-key': 'LM Studio',
  'provider.google.ai-studio.api-key': 'Gemini (AI Studio)',
  'provider.google.vertex-express.api-key': 'Gemini (Vertex Express)',
  'search.serper.api-key': 'Serper',
  'search.serpapi.api-key': 'SerpApi',
  'search.vertex-ai.api-key': 'Vertex AI Search',
  'test.github.token': 'GitHub',
  'test.tavily.api-key': 'Tavily',
});

/** The provider's name a keyring is shown with; its ID when it has none. */
export const keyringName = (keyring: string): string => KEYRING_NAMES[keyring] ?? keyring;

const statement = ({ problem, keyring, label, vault }: KeyProblem): string => {
  const provider = keyringName(keyring);
  const node = vault?.name ?? 'the other node';
  switch (problem) {
    case 'NO_KEY_IN_USE': return `No ${provider} key in use.`;
    case 'VAULT_NOT_REACHABLE': return `Can't reach ${node} for the ${provider} key.`;
    case 'ACCESS_KEY_REFUSED': return `${node} refused the access key for the ${provider} key.`;
    case 'SHARING_OFF': return `Sharing is off on ${node}, so there is no ${provider} key.`;
    case 'KEY_REMOVED':
      return label ? `The key of ${provider} “${label}” was removed.` : `The ${provider} key this node used was removed.`;
    case 'KEY_REJECTED_BY_PROVIDER':
      return label ? `${provider} refused the key of “${label}”.` : `${provider} refused the key.`;
  }
};

const guidance = ({ problem, vault }: KeyProblem): string => {
  const node = vault?.name ?? 'the other node';
  switch (problem) {
    case 'NO_KEY_IN_USE': return 'Choose a key in Settings → Key Vault, then continue.';
    case 'VAULT_NOT_REACHABLE':
      return `Check that AutoByteus is running on ${node} and that its address has not changed, then continue.`;
    case 'ACCESS_KEY_REFUSED': return 'Check the access key in Settings → Key Vault, then continue.';
    case 'SHARING_OFF': return 'Turn it on there, then continue.';
    case 'KEY_REMOVED': return 'Enter a new key or choose another one in Settings → Key Vault, then continue.';
    case 'KEY_REJECTED_BY_PROVIDER':
      return 'Update the key or choose another one in Settings → Key Vault, then continue.';
  }
};

/** The complete English text: what is wrong, which vault, and what to do. */
export const keyProblemText = (problem: KeyProblem): string => [
  statement(problem),
  problem.vault ? `Key Vault: ${problem.vault.name} (${problem.vault.address}).` : 'Key Vault: this node.',
  guidance(problem),
].join(' ');

/* Applications may know the provider, never the chosen label or the sharing node. */
export const keyProblemTextForApplication = (problem: KeyProblem): string =>
  `The ${keyringName(problem.keyring)} key can't be used. The owner of this AutoByteus can fix it in Settings → Key Vault.`;

export const applicationErrorText = <T extends string | null>(message: T, problem?: KeyProblem | null): string | T =>
  problem ? keyProblemTextForApplication(problem) : message;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Reads a key problem from a message or a stored record; `null` when it is absent or not in its form. */
export const readKeyProblem = (value: unknown): KeyProblem | null => {
  if (!isRecord(value) || typeof value.keyring !== 'string' || !value.keyring) return null;
  const problem = KEY_PROBLEMS.find((known) => known === value.problem);
  if (!problem) return null;
  const vault = isRecord(value.vault) && typeof value.vault.name === 'string' && typeof value.vault.address === 'string'
    ? { name: value.vault.name, address: value.vault.address }
    : null;
  return { problem, keyring: value.keyring, label: typeof value.label === 'string' ? value.label : null, vault };
};

/** Follow wrapped run errors and cleanup failures without parsing messages or looping on a shared cause. */
export const keyProblemOfError = (error: unknown): KeyProblem | null => {
  const pending = new Set([error]);
  for (const item of pending) {
    if (!isRecord(item)) continue;
    const problem = readKeyProblem(item.keyProblem);
    if (problem) return problem;
    if (item.cause !== undefined) pending.add(item.cause);
    if (item instanceof AggregateError) {
      for (const failure of item.errors) pending.add(failure);
    }
  }
  return null;
};
