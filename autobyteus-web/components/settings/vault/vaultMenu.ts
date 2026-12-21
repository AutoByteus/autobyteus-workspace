// What the menu at the left of API keys and Others shows (VaultSideMenu.vue).
export type Dot = 'ready' | 'attention' | 'none' | 'unknown' | 'noKeyNeeded' | 'new'
export interface MenuItem { id: string; name: string; dot: Dot; /** The dot in words, for screen readers. */ dotText?: string }
export interface MenuGroup { id: string; name: string; items: MenuItem[] }
