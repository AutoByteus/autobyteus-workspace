/** Provider and option ids used in Settings, and the node's corresponding keyring ids (C13). */
const keyrings: Readonly<Record<string, string>> = {
  ANTHROPIC: 'provider.anthropic.api-key',
  DEEPSEEK: 'provider.deepseek.api-key',
  GEMINI_AI_STUDIO: 'provider.google.ai-studio.api-key',
  GEMINI_VERTEX_EXPRESS: 'provider.google.vertex-express.api-key',
  GLM: 'provider.glm.api-key',
  GROK: 'provider.grok.api-key',
  KIMI: 'provider.kimi.api-key',
  LMSTUDIO: 'provider.lmstudio.api-key',
  MINIMAX: 'provider.minimax.api-key',
  MISTRAL: 'provider.mistral.api-key',
  OPENAI: 'provider.openai.api-key',
  QWEN: 'provider.qwen.api-key',
  SERPER: 'search.serper.api-key',
  SERPAPI: 'search.serpapi.api-key',
  VERTEX_AI_SEARCH: 'search.vertex-ai.api-key',
  TEST_GITHUB: 'test.github.token',
  TEST_TAVILY: 'test.tavily.api-key',
}

export const vaultKeyringId = (option: string): string => {
  if (!Object.hasOwn(keyrings, option)) throw new Error('Unknown keyring')
  return keyrings[option]!
}
export const vaultOption = (id: string) => Object.keys(keyrings).find(option => keyrings[option] === id)

export interface VaultKey {
  id: string
  label: string
  addedAt: string | null
  baseUrl?: string
  servingConfig?: string
}

export interface VaultKeyring {
  id: string
  inUse: string | null
  keys: VaultKey[]
  choice?: string | null
}

export type ConnectProblem = 'INVALID' | 'UNENCRYPTED' | 'KEY_INCOMPLETE' | 'UNREACHABLE' | 'WRONG_NODE' | 'REFUSED' | 'SHARING_OFF'
export type VaultConnection = {
  kind: 'connected'
  name: string
  address: string
  state: 'READY' | 'NOT_REACHABLE' | 'ACCESS_KEY_REFUSED' | 'SHARING_OFF'
  lastReachedAt: string | null
  ownKeysUnused: string[]
}

export type AccessKeyRecord = {
  id: string
  name: string
  createdAt: string
  lastUse: { node: string; at: string } | null
}
export interface Sharing {
  sharing: boolean
  addresses: { address: string; reach: string }[]
  noOtherComputersReason: 'CONTAINER_CANNOT_TELL' | 'NO_NETWORK' | null
  accessKeys: AccessKeyRecord[]
}

export interface KeyVaultView {
  vault: { kind: 'own'; state: string } | VaultConnection
  keyrings: VaultKeyring[]
  showTestKeys: boolean
}

export type KeyForm = { label?: string; value?: string; baseUrl?: string; servingConfig?: string }

export interface OtherSecret {
  field: string
  label: string | null
  required: boolean
  state: 'set' | 'not-set'
}

export interface SecretOwner {
  kind: 'application' | 'mcp-server' | 'integration' | 'claude-sign-in' | 'custom'
  ownerId: string
  name: string
  address?: string
  secrets: OtherSecret[]
}
