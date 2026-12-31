/**
 * The one runtime + model a page remembers on this device: New chat's (REQ-019, DEC-011), and each page that starts runs
 * keeps its own.
 */
export interface ChatLastModel {
  runtimeKind: string
  llmModelIdentifier: string
}

export interface LastModelPreference {
  read(): ChatLastModel | null
  write(value: ChatLastModel): void
}

export const CHAT_LAST_MODEL_STORAGE_KEY = 'autobyteus.chat.lastModel'

const storage = (): Storage | null => {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null
  } catch {
    return null
  }
}

export const createLastModelPreference = (key: string): LastModelPreference => ({
  read: () => {
    const raw = storage()?.getItem(key)
    if (!raw) return null
    try {
      const value = JSON.parse(raw) as Partial<ChatLastModel>
      return typeof value.runtimeKind === 'string' && value.runtimeKind
        && typeof value.llmModelIdentifier === 'string' && value.llmModelIdentifier
        ? { runtimeKind: value.runtimeKind, llmModelIdentifier: value.llmModelIdentifier }
        : null
    } catch {
      return null
    }
  },
  write: (value) => {
    try {
      storage()?.setItem(key, JSON.stringify({
        runtimeKind: value.runtimeKind,
        llmModelIdentifier: value.llmModelIdentifier,
      }))
    } catch {
      // Storage may be unavailable (private mode); the default chain still applies.
    }
  },
})

const chatLastModel = createLastModelPreference(CHAT_LAST_MODEL_STORAGE_KEY)
export const readChatLastModel = chatLastModel.read
export const writeChatLastModel = chatLastModel.write
