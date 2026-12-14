import { readonly, ref } from 'vue';
import type { WorkspaceToolName } from '~/utils/layout/workspaceSurfaceOrder';

/** A request to show one computer's tile; `serial` tells two requests for the same computer apart. */
export type ComputerFocusRequest = Readonly<{ computerId: string; serial: number; nodeDesktop?: boolean }>;

// One request for the window: the Computers panel may mount only after it is made (the tab opens with it).
const request = ref<ComputerFocusRequest | null>(null);
let serial = 0;

/**
 * Open computer (autobyteus-739 DS-004): a `create_computer` card asks for the Computers tab and for that computer's
 * tile; the Computers panel takes the request once the tile is listed and has it connect in View only.
 */
export function useComputerFocus() {
  /**
   * Asks for that computer's tile, then shows the Computers tab with `showTab`: the shell's reveal where there is one
   * (it opens a hidden right panel), else the tab switch.
   */
  const openComputer = async (
    computerId: string,
    showTab: (tab: Extract<WorkspaceToolName, 'computers'>) => unknown,
  ): Promise<void> => {
    serial += 1;
    request.value = { computerId, serial };
    await showTab('computers');
  };

  const openNodeDesktop = async (showTab: Parameters<typeof openComputer>[1]) => {
    request.value = { computerId: '', nodeDesktop: true, serial: ++serial };
    await showTab('computers');
  };

  /** The panel took the request (or it no longer applies). */
  const settleFocusRequest = (taken: ComputerFocusRequest) => {
    if (request.value?.serial === taken.serial) request.value = null;
  };

  return { focusRequest: readonly(request), openComputer, openNodeDesktop, settleFocusRequest };
}
