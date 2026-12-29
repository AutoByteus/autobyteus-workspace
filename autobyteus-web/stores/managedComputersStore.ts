import { defineStore } from 'pinia';
import { computed, ref, shallowRef } from 'vue';
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore';
import { useExtensionsStore } from '~/stores/extensionsStore';
import { useControlledComputerNodes } from '~/composables/useControlledComputerNodes';
import {
  NodeRefusal, computersClient,
  type ComputerKind, type ComputerProgress, type NodeComputer, type NodeComputers,
} from '~/utils/computersClient';

/** How a computer shows: the node's `ready` is "Running". */
export type ShownState = 'running' | 'starting' | 'stopping' | 'stopped';
export type ComputerDraft = { name: string; kind: ComputerKind; folders: string[] };
/** What this window says on a row after an action the node refused. */
export type ActionNote = { id: string; kind: 'runningFull' } | { id: string; kind: 'refused'; message: string };
/** A download on a row: sizes in GB, and the minutes left at the rate seen so far. */
export type Download = { what: ComputerProgress['what']; version: string | null; doneGb: number; totalGb: number; minutesLeft: number };

const NAME_CHARS = /^[\p{L}\p{N} '’-]+$/u;
/** Flow 5.2 (measured): the desktop about 1.2 GB / 2 min; AutoByteus is built on it: about 2.3 GB / 4 min from nothing,
 *  about 1.1 GB / 2 min when the desktop is already there. Also the rate assumed until a download shows its own. */
export const firstDownload = (kind: ComputerKind, desktopThere: boolean) => (kind === 'plain'
  ? { gb: 1.2, minutes: 2 } : desktopThere ? { gb: 1.1, minutes: 2 } : { gb: 2.3, minutes: 4 });
const ASSUMED_BYTES_PER_MS = (1.2e9) / (2 * 60_000);
const POLL_BUSY_MS = 1500;
const POLL_IDLE_MS = 10_000;

export const shownStateOf = (computer: Pick<NodeComputer, 'state'>): ShownState => (computer.state === 'ready' ? 'running' : computer.state);
export const isKept = (computer: NodeComputer): computer is NodeComputer & { owner: { kind: 'user'; name: string } } => computer.owner.kind === 'user';

/**
 * The node's computers (autobyteus-808 C-E, DS-006…DS-012): the user's computers, which stay (he or an agent made
 * them), and the runs' temporary ones, asked for while a screen shows them (the Computer Engine's card, the Computers
 * tab, the phone's Computers), more often while one starts, stops or downloads. Every change is the node's: this store sends the action and
 * shows the node's list again; it keeps only what the window says (dialogs, notes, the screen to go to).
 */
export const useManagedComputersStore = defineStore('managedComputers', () => {
  const windowNode = useWindowNodeContextStore();
  const view = shallowRef<NodeComputers | null>(null);
  const status = ref<'loading' | 'loaded' | 'error'>('loading');
  /** When the answer shown now (the list, or that it could not be asked) was asked for (`performance.now()`), -1 before
   *  the first: a screen that must not decide from an earlier look waits for one asked for since it opened. */
  const answerAskedAt = ref(-1);
  /** The engine's restart (Restart now) in progress: its computers stop first (about 20 s). */
  const phase = ref<'idle' | 'restarting'>('idle');
  /** Bumped when the engine has stopped for a restart or an update: what waited applies at its next start. */
  const restartedAt = ref(0);
  const note = ref<ActionNote | null>(null);
  const recentId = ref<string | null>(null);
  const newOpen = ref(false);
  const editFor = ref<string | null>(null);
  const deleteFor = ref<string | null>(null);
  const closeFor = ref<string | null>(null);
  const restartAsk = ref(false);
  const updateAsk = ref(false);
  /** Open (DEC-027): the computer to show in the conversation view's Computers tab; the card's watcher takes it. */
  const goTo = ref<{ id: string; runId: string | null; serial: number } | null>(null);
  let goSerial = 0;
  /** Made here and opened in the tab once running (UXJ-004). */
  const openWhenRunning = new Set<string>();
  const downloadSeen = new Map<string, { at: number; bytes: number }>();

  const computers = computed(() => view.value?.computers ?? []);
  const limits = computed(() => view.value?.limits ?? { running: 4, kept: 8 });
  const needsDownload = computed(() => view.value?.firstDownload ?? { plain: false, autobyteus: false });
  const kept = computed(() => computers.value.filter(isKept));
  const temporary = computed(() => computers.value.filter((computer) => computer.owner.kind === 'run'));
  const running = computed(() => computers.value.filter((computer) => computer.state === 'ready' || computer.state === 'starting'));
  /** The engine's machine runs while any computer runs. */
  const anyRunning = computed(() => running.value.length > 0 || phase.value !== 'idle');
  const keptFull = computed(() => kept.value.length >= limits.value.kept);
  const runningFull = computed(() => running.value.length >= limits.value.running);
  const byId = (id: string | null) => computers.value.find((computer) => computer.computerId === id) ?? null;
  const busy = computed(() => phase.value !== 'idle'
    || computers.value.some((computer) => computer.state === 'starting' || computer.state === 'stopping' || computer.progress));

  const endpoints = () => windowNode.getBoundEndpoints();
  const controlled = useControlledComputerNodes({ isOwnWindow: () => windowNode.isEmbeddedWindow, endpoints });

  const requestGoTo = (id: string) => {
    const computer = byId(id);
    goTo.value = { id, runId: computer?.owner.kind === 'run' ? computer.owner.runId : null, serial: ++goSerial };
  };

  let latestAsk = 0;
  async function refresh(): Promise<void> {
    const ask = ++latestAsk;
    const askedAt = performance.now();
    try {
      const listed = await computersClient.list(endpoints());
      if (ask !== latestAsk) return;
      view.value = listed;
      status.value = 'loaded';
      answerAskedAt.value = askedAt;
    } catch (error) {
      if (ask !== latestAsk) return;
      console.warn('[computers] could not ask the node for its computers:', error);
      status.value = 'error';
      answerAskedAt.value = askedAt;
      return;
    }
    for (const id of [...openWhenRunning]) {
      const state = byId(id)?.state;
      if (state === 'ready') requestGoTo(id);
      if (state !== 'starting') openWhenRunning.delete(id);
    }
    for (const id of [...downloadSeen.keys()]) if (!byId(id)?.progress) downloadSeen.delete(id);
    void controlled.follow(kept.value);
  }

  let observers = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const tick = async () => {
    timer = null;
    await refresh();
    if (observers > 0 && !timer) timer = setTimeout(() => { void tick(); }, busy.value ? POLL_BUSY_MS : POLL_IDLE_MS);
  };
  /** A panel shows the computers: the list is asked for now and kept fresh until the last panel is gone. */
  function observe(): () => void {
    observers += 1;
    if (observers === 1) void tick();
    return () => {
      observers -= 1;
      if (observers === 0 && timer) { clearTimeout(timer); timer = null; }
    };
  }
  /** After an action: the list now, and the next ask soon (a start or stop is under way). */
  const settle = async () => {
    if (timer) { clearTimeout(timer); timer = null; }
    await tick();
  };

  /** An action of a row; the node's refusal becomes the row's note. */
  const act = async (id: string, work: () => Promise<unknown>): Promise<boolean> => {
    note.value = null;
    try {
      await work();
      return true;
    } catch (error) {
      if (!(error instanceof NodeRefusal)) throw error;
      note.value = error.code === 'COMPUTER_LIMIT_REACHED' ? { id, kind: 'runningFull' } : { id, kind: 'refused', message: error.message };
      return false;
    } finally {
      await settle();
    }
  };

  /** A download on its row (DS-L3), in GB, with the minutes left at the rate seen since it first showed here. */
  function downloadOf(computer: NodeComputer): Download | null {
    const progress = computer.progress;
    if (!progress || progress.totalBytes <= 0) return null;
    const now = Date.now();
    const seen = downloadSeen.get(computer.computerId) ?? { at: now, bytes: progress.doneBytes };
    if (!downloadSeen.has(computer.computerId)) downloadSeen.set(computer.computerId, seen);
    const measured = now - seen.at > 3000 && progress.doneBytes > seen.bytes ? (progress.doneBytes - seen.bytes) / (now - seen.at) : 0;
    const rate = measured || ASSUMED_BYTES_PER_MS;
    const gb = (bytes: number) => Math.round(bytes / 1e8) / 10;
    return {
      what: progress.what, version: progress.version, doneGb: gb(progress.doneBytes), totalGb: gb(progress.totalBytes),
      minutesLeft: Math.max(1, Math.ceil((progress.totalBytes - progress.doneBytes) / rate / 60_000)),
    };
  }

  /** Name rules (REQ-019): 1–40 characters, unique among kept computers. */
  function nameProblem(name: string, exceptId: string | null = null): 'chars' | 'taken' | null {
    const trimmed = name.trim();
    if (!trimmed) return null;
    if (!NAME_CHARS.test(trimmed)) return 'chars';
    const taken = kept.value.some((computer) => computer.computerId !== exceptId && computer.owner.name.toLocaleLowerCase() === trimmed.toLocaleLowerCase());
    return taken ? 'taken' : null;
  }

  const startComputer = (id: string) => act(id, () => computersClient.act(endpoints(), id, 'start'));
  const stopComputer = (id: string) => act(id, () => computersClient.act(endpoints(), id, 'stop'));

  /** Open: the screen in the Computers tab; a stopped kept computer starts first (flow 5.3, 5.4). */
  async function open(id: string) {
    const computer = byId(id);
    if (!computer) return;
    if (computer.state === 'stopped' && isKept(computer)) {
      if (!(await startComputer(id))) return;
    }
    requestGoTo(id);
  }

  async function create(draft: ComputerDraft) {
    note.value = null;
    try {
      const made = await computersClient.create(endpoints(), { name: draft.name.trim(), kind: draft.kind, folders: [...draft.folders] });
      newOpen.value = false;
      recentId.value = made.computerId;
      if (made.state === 'starting') openWhenRunning.add(made.computerId);
      return null;
    } catch (error) {
      if (!(error instanceof NodeRefusal)) throw error;
      return error.message;
    } finally {
      await settle();
    }
  }

  /** Edit (flow 5.5): the name at once; folders at its next start, or now with a restart of this computer. */
  async function saveEdit(id: string, change: { name: string; folders: string[]; when: 'now' | 'next' }) {
    const computer = byId(id);
    if (!computer || !isKept(computer)) return;
    editFor.value = null;
    const foldersChanged = [...change.folders].sort().join('\n') !== [...computer.folders].sort().join('\n');
    const name = change.name.trim();
    const edited = await act(id, () => computersClient.edit(endpoints(), id, {
      ...(name !== computer.owner.name ? { name } : {}), ...(foldersChanged ? { folders: [...change.folders] } : {}),
    }));
    if (edited && foldersChanged && change.when === 'now' && computer.state === 'ready') {
      await act(id, () => computersClient.act(endpoints(), id, 'restart'));
    }
  }

  /** Delete (DS-011): the computer goes, and with it its node's entry in this desktop's list. */
  async function confirmDelete() {
    const id = deleteFor.value;
    deleteFor.value = null;
    if (!id) return;
    const nodeId = byId(id)?.nodeId ?? null;
    if (await act(id, () => computersClient.remove(endpoints(), id)) && nodeId) await controlled.forget(nodeId);
  }

  async function confirmClose() {
    const id = closeFor.value;
    closeFor.value = null;
    if (id) await act(id, () => computersClient.close(endpoints(), id));
  }

  /** Restart now (DEC-036): agents' computers close, kept ones stop; the engine starts again with the next computer. */
  async function restartEngine() {
    restartAsk.value = false;
    phase.value = 'restarting';
    try {
      await computersClient.restartEngine(endpoints());
      restartedAt.value += 1;
    } finally {
      phase.value = 'idle';
      await settle();
    }
  }

  /** Update (flow 5.9), after its question: the extension's update stops the computers the same way. */
  async function confirmUpdate() {
    updateAsk.value = false;
    await useExtensionsStore().update('computer-engine');
    restartedAt.value += 1;
    await settle();
  }

  /** The engine's Remove (DS-016b), after its question: the kept computers go with it, and their nodes' entries here. */
  async function confirmRemoveEngine() {
    const nodeIds = kept.value.flatMap((computer) => (computer.nodeId ? [computer.nodeId] : []));
    if (await useExtensionsStore().remove('computer-engine')) {
      for (const nodeId of nodeIds) await controlled.forget(nodeId);
    }
    await settle();
  }

  /** DEC-031, flow 5.8: Open its AutoByteus starts a stopped computer first; its window opens once it runs. */
  async function readyForWindow(id: string): Promise<boolean> {
    const computer = byId(id);
    if (!computer || computer.kind !== 'autobyteus' || !isKept(computer)) return false;
    if (computer.state === 'stopped' && !(await startComputer(id))) return false;
    while (byId(id)?.state === 'starting') {
      await new Promise((resolve) => setTimeout(resolve, POLL_BUSY_MS));
      await refresh();
    }
    if (byId(id)?.state !== 'ready') return false;
    return controlled.ensure(byId(id)!);
  }

  return {
    computers, status, answerAskedAt, phase, restartedAt, note, recentId, limits, needsDownload, goTo,
    newOpen, editFor, deleteFor, closeFor, restartAsk, updateAsk,
    kept, temporary, running, anyRunning, keptFull, runningFull, byId, nameProblem, downloadOf,
    observe, refresh, startComputer, stopComputer, open, create, saveEdit, confirmDelete, confirmClose,
    restartEngine, confirmUpdate, confirmRemoveEngine, readyForWindow,
  };
});
