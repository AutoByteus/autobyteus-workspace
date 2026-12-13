import { defineStore } from 'pinia';
import { computed, ref, shallowRef, watch } from 'vue';
import { useWindowsSharedFoldersStore } from '~/stores/windowsSharedFoldersStore';
import { useManagedComputersStore } from '~/stores/managedComputersStore';
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore';
import {
  NodeRefusal, sharedFoldersClient,
  type AddedFolder, type FolderRefusalReason, type SharedFoldersList,
} from '~/utils/computersClient';

/** AutoByteus-Shared's name in the list, as kept computers name it (C-B `owner.folders`). */
export const SHARED_ROOT_NAME = 'AutoByteus-Shared';
/** The name a computer sees: lower-case, spaces as "-" (DEC-007). */
export const inComputerName = (name: string) => name.trim().toLocaleLowerCase().replace(/ +/g, '-');
/** Shown with ~ for the home folder, as people know it (the home is the folder AutoByteus-Shared is in). */
export const displayPathIn = (home: string | null) => (path: string) => (!home ? path
  : path === home ? '~' : path.startsWith(`${home}/`) ? `~${path.slice(home.length)}` : path);

export type ListRefusal = { path: string; reason: FolderRefusalReason | 'full'; name?: string };
/** A picked folder the node could not list under its own name: listed with the name given here. */
export type Draft = { path: string; name: string; problem: 'chars' | 'taken' | null; takenBy: string | null };

/**
 * The Shared folders list (autobyteus-808 C-A, DS-003, DS-004; flow parts 1–3): AutoByteus-Shared and up to 10 added
 * folders, each with one access. The node keeps it and decides every rule (refusals, names, what waits for the engine's
 * restart); this store shows its answers and keeps what only the window knows: the draft name, the refusal shown,
 * "Later", and the folders removed while computers ran (they stay in the running machine until its restart).
 */
export const useSharedFoldersStore = defineStore('sharedFolders', () => {
  const windowNode = useWindowNodeContextStore();
  const computers = useManagedComputersStore();
  const windows = useWindowsSharedFoldersStore();
  const ownWindows = computed(() => windowNode.isWindowsOwnWindow);
  const list = shallowRef<SharedFoldersList | null>(null);
  const status = ref<'loading' | 'loaded' | 'error'>('loading');
  const removedWaiting = ref<string[]>([]);
  /** "Later" was chosen for what waits now; a new change asks again. */
  const later = ref(false);
  const draft = ref<Draft | null>(null);
  const refusal = ref<ListRefusal | null>(null);
  const removeFor = ref<string | null>(null);
  const recentName = ref<string | null>(null);
  /** AutoByteus-Shared's access changed while computers ran: they keep the access they had. */
  const runningKeepNote = ref(false);
  const copiedPath = ref<string | null>(null);
  const adding = ref(false);
  const busy = computed(() => adding.value || windows.changing);

  const endpoints = () => windowNode.getBoundEndpoints();
  const rootFolder = computed<AddedFolder | null>(() => list.value
    ? { ...list.value.sharedRoot, name: SHARED_ROOT_NAME, waiting: null } : null);
  const added = computed(() => list.value?.added ?? []);
  const maxAdded = computed(() => list.value?.maxAdded ?? 10);
  const home = computed(() => (list.value ? list.value.sharedRoot.path.slice(0, list.value.sharedRoot.path.lastIndexOf('/')) : null));
  const displayPath = computed(() => ownWindows.value ? windows.display : displayPathIn(home.value));
  const canOpen = (path: string) => !ownWindows.value || !!windows.grantFor(path);
  const waitingCount = computed(() => added.value.filter((folder) => folder.waiting && !folder.missing).length + removedWaiting.value.length);

  async function refresh(): Promise<void> {
    try {
      if (ownWindows.value) await windows.load();
      list.value = await sharedFoldersClient.list(endpoints());
      status.value = 'loaded';
    } catch (error) {
      console.warn('[shared folders] could not ask the node for its list:', error);
      status.value = 'error';
    }
  }

  /** With no computer running, what waited applies at the engine's next start; after a restart it applied. */
  const settle = () => {
    removedWaiting.value = [];
    later.value = false;
    runningKeepNote.value = false;
    void refresh();
  };
  watch(() => computers.anyRunning, (runningNow, before) => { if (before && !runningNow) settle(); });
  watch(() => computers.restartedAt, () => settle());

  const clearTransient = () => { windows.issue = null; refusal.value = null; runningKeepNote.value = false; };
  const shown = (folder: AddedFolder) => {
    recentName.value = folder.name;
    if (folder.waiting) later.value = false;
  };

  /** The node's answer to an add: listed, or why not (a name it cannot take opens the draft with its suggestion). */
  async function addAs(path: string, name?: string): Promise<void> {
    adding.value = true;
    try {
      const folder = ownWindows.value ? await windows.add(path, name) : await sharedFoldersClient.add(endpoints(), path, name);
      draft.value = null;
      await refresh();
      shown(folder);
    } catch (error) {
      if (!(error instanceof NodeRefusal)) {
        if (!ownWindows.value) throw error;
        windows.report(error);
        return;
      }
      if (error.code === 'SHARED_FOLDER_NAME_INVALID' || error.code === 'SHARED_FOLDER_NAME_TAKEN') {
        const taken = error.code === 'SHARED_FOLDER_NAME_TAKEN';
        const takenBy = taken ? (name ?? path.slice(path.lastIndexOf('/') + 1)) : null;
        draft.value = name === undefined
          ? { path, name: error.details.suggestedName ?? '', problem: null, takenBy: null }
          : { path, name, problem: taken ? 'taken' : 'chars', takenBy };
      } else if (error.code === 'SHARED_FOLDER_LIMIT') {
        refusal.value = { path, reason: 'full' };
      } else if (error.code === 'SHARED_FOLDER_REFUSED' && error.details.reason) {
        draft.value = null;
        refusal.value = { path, reason: error.details.reason, name: error.details.entry ?? undefined };
      } else {
        throw error;
      }
    } finally {
      adding.value = false;
    }
  }

  /** Add folder (DEC-028): the system picker, which can also make a new folder; refused at once when the list is full. */
  async function startPick(): Promise<void> {
    clearTransient();
    draft.value = null;
    if (added.value.length >= maxAdded.value) { refusal.value = { path: '', reason: 'full' }; return; }
    if (ownWindows.value) {
      try {
        const path = await windows.pick();
        if (path) await addAs(path);
      } catch (error) { windows.report(error); }
      return;
    }
    const picked = await window.electronAPI?.showFolderDialog();
    if (!picked || picked.canceled || !picked.path) return;
    await addAs(picked.path);
  }

  function setDraftName(name: string) {
    if (draft.value) draft.value = { ...draft.value, name, problem: null, takenBy: null };
  }
  function cancelDraft() { draft.value = null; }
  async function submitDraft() {
    if (!draft.value || busy.value || !draft.value.name.trim()) return;
    await addAs(draft.value.path, draft.value.name.trim());
  }

  async function open(path: string) { await window.electronAPI?.openFolder(path); }
  async function copyPath(path: string) {
    try { await navigator.clipboard?.writeText(ownWindows.value ? windows.display(path) : path); } catch { /* the line says Copied either way */ }
    copiedPath.value = path;
    setTimeout(() => { if (copiedPath.value === path) copiedPath.value = null; }, 2000);
  }

  /** One access per list entry (DEC-024): AutoByteus-Shared's applies to computers made from now on; an added folder's
   *  waits for the engine's restart while computers run. */
  async function setAccess(name: string | null, writable: boolean) {
    clearTransient();
    try {
      if (name === null) {
        await sharedFoldersClient.setSharedRootAccess(endpoints(), writable);
        if (computers.anyRunning) runningKeepNote.value = true;
      } else if (ownWindows.value) {
        const row = added.value.find(item => item.name === name);
        if (row && !busy.value) shown(await windows.setAccess(row, writable));
      } else {
        shown(await sharedFoldersClient.setAccess(endpoints(), name, writable));
      }
    } catch (error) {
      if (!ownWindows.value) throw error;
      windows.report(error);
    } finally {
      await refresh();
    }
  }

  function askRemove(name: string) { clearTransient(); removeFor.value = name; }
  async function confirmRemove() {
    const folder = added.value.find((item) => item.name === removeFor.value);
    removeFor.value = null;
    if (!folder) return;
    if (ownWindows.value) {
      try { await windows.remove(folder); }
      catch (error) { windows.report(error); await refresh(); return; }
    } else await sharedFoldersClient.remove(endpoints(), folder.name);
    // Agents can't get it from now on; computers running now keep it until the restart.
    if (computers.anyRunning && folder.waiting !== 'add' && !folder.missing) {
      removedWaiting.value = [...removedWaiting.value, folder.name];
      later.value = false;
    }
    await refresh();
  }

  return {
    ownWindows, canOpen, list, status, rootFolder, added, maxAdded, displayPath, waitingCount, removedWaiting, later, draft, refusal, removeFor, recentName,
    runningKeepNote, copiedPath, busy,
    refresh, startPick, setDraftName, cancelDraft, submitDraft, open, copyPath, setAccess, askRemove, confirmRemove, clearTransient,
  };
});
