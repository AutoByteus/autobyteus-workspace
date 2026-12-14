import { canUseLocalFolderPicker } from '~/utils/mobileFeatureGates';

export type FolderSelection = { path: string } | { refused: 'NOT_SHARED'; windowsPath: string };

export async function pickFolderPath(onError?: () => void): Promise<FolderSelection | null> {
  if (typeof window === 'undefined' || !canUseLocalFolderPicker({
    isEmbeddedWindow: true, hasElectronFolderDialog: Boolean(window.electronAPI?.showFolderDialog),
  })) return null;
  try {
    const result = await window.electronAPI.showFolderDialog();
    if ('error' in result) { onError?.(); return null; }
    if (!result.canceled) return result.path ? { path: result.path } : null;
    return result.refused === 'NOT_SHARED' ? { refused: result.refused, windowsPath: result.windowsPath } : null;
  } catch {
    onError?.();
    return null;
  }
}
