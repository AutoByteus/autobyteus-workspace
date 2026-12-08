import { TreeNode } from '~/utils/fileExplorer/TreeNode'
import { createNodeIdToNodeDictionary } from '~/utils/fileExplorer/fileUtils'
import type { RecentStructuralChangeEcho } from '~/utils/fileExplorer/stateSync'
import type { FileDataType } from '~/utils/fileExplorer/fileTypePolicy'

export type { FileDataType } from '~/utils/fileExplorer/fileTypePolicy'


export type FileOpenMode = 'edit' | 'preview'

export type FilePreviewAccessIntent = {
  /**
   * Who made it read-only: a conversation's file link, the node-file route itself (autobyteus-471), or a file attached
   * to a message, opened by its node URL (autobyteus-101).
   */
  source: 'event-monitor' | 'node-file' | 'context-file'
  readOnly: true
}

/** A message's attached file, opened by its node URL: its text is read with the window's credential (autobyteus-101). */
export const CONTEXT_FILE_ACCESS_INTENT: FilePreviewAccessIntent = { source: 'context-file', readOnly: true }

export type FileRelativeResourceContext = {
  kind: 'workspace'
  workspaceId: string
}

export interface OpenFileState {
  path: string
  type: FileDataType
  mode: FileOpenMode
  accessIntent?: FilePreviewAccessIntent | null
  content: string | null
  // Session-only editor state; committed refreshes never replace a draft.
  editorDraft?: { content: string }
  url: string | null
  /**
   * Bumped when an explicit open reads an already-open file again (autobyteus-450): a viewer of `url` loads it again,
   * since the URL itself does not change. Text is read again into `content` instead.
   */
  contentRevision: number
  relativeResourceContext: FileRelativeResourceContext | null
  isLoading: boolean
  error: string | null
}

export interface WorkspaceFileExplorerState {
  tree: TreeNode
  nodeIdToNode: Record<string, TreeNode>
  openFolders: Record<string, boolean>
  openFiles: OpenFileState[]
  activeFile: string | null
  searchResults: any[]
  searchLoading: boolean
  searchError: string | null
  searchAbortController: AbortController | null
  folderChildrenGeneration: number
  folderChildrenAbortController: AbortController | null
  saveContentError: Record<string, string | null>
  saveContentLoading: Record<string, boolean>
  deleteError: Record<string, string | null>
  deleteLoading: Record<string, boolean>
  moveError: Record<string, string | null>
  moveLoading: Record<string, boolean>
  renameError: Record<string, string | null>
  renameLoading: Record<string, boolean>
  createError: Record<string, string | null>
  createLoading: Record<string, boolean>
  filesToIgnoreNextModify: Set<string>
  recentStructuralChangeEchoes: RecentStructuralChangeEcho[]
}

export interface FileExplorerStoreState {
  fileExplorerStateByWorkspace: Map<string, WorkspaceFileExplorerState>
}

export const createDefaultWorkspaceFileExplorerState = (
  workspaceId = 'workspace',
): WorkspaceFileExplorerState => {
  const rootNode = new TreeNode(workspaceId, '', false, [], 'root', true)
  return {
    tree: rootNode,
    nodeIdToNode: createNodeIdToNodeDictionary(rootNode),
    openFolders: {},
    openFiles: [],
    activeFile: null,
    searchResults: [],
    searchLoading: false,
    searchError: null,
    searchAbortController: null,
    folderChildrenGeneration: 0,
    folderChildrenAbortController: null,
    saveContentError: {},
    saveContentLoading: {},
    deleteError: {},
    deleteLoading: {},
    moveError: {},
    moveLoading: {},
    renameError: {},
    renameLoading: {},
    createError: {},
    createLoading: {},
    filesToIgnoreNextModify: new Set(),
    recentStructuralChangeEchoes: [],
  }
}
