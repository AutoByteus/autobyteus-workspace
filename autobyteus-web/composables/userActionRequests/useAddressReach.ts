import { useActiveContextStore } from '~/stores/activeContextStore'
import { useMobileNodeSessionStore } from '~/stores/mobileNodeSessionStore'
import { useNodeStore } from '~/stores/nodeStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { remoteRunFileNode } from '~/composables/remoteRuns/remoteRunFile'
import { isMobileRemoteAccessRuntime } from '~/utils/remoteAccess/mobileRuntime'
import { nodeNameOrDefault } from '~/utils/remoteAccess/nodeName'

/** Which node to name in place of a link. The embedded desktop can reach its own loopback, including on Windows. */
export function useAddressReach() {
  const active = useActiveContextStore()
  const windowNode = useWindowNodeContextStore()
  const phone = isMobileRemoteAccessRuntime()
  const session = phone ? useMobileNodeSessionStore() : null
  const nodes = phone ? null : useNodeStore()
  return (address: string): string | null => {
    const host = new URL(address).hostname.replace(/\.$/, '')
    if (host !== 'localhost' && !host.endsWith('.localhost') && !/^127\.\d+\.\d+\.\d+$/.test(host)
        && host !== '0.0.0.0' && host !== '[::1]') return null
    const peer = remoteRunFileNode(active.activeAgentContext?.state.runId)
    if (peer !== null) return nodeNameOrDefault(peer)
    if (!phone && windowNode.isEmbeddedWindow) return null
    return nodeNameOrDefault(session?.session?.nodeName, nodes?.getEntryById(windowNode.entryId)?.name)
  }
}
