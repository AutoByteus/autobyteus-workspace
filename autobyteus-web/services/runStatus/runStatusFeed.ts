import {
  parseRunStatusServerMessage,
  serializeRunStatusMessage,
  type RunStatusRunRef,
  type RunStatusServerMessage,
} from '@autobyteus/collaboration-stream-contracts'
import { isCredentialRefusalClose } from '~/services/liveStreamLifecycle/credentialRefusalClose'
import { LiveStreamReconnectScheduler } from '~/services/liveStreamLifecycle/liveStreamReconnectScheduler'
import { isPageVisible, subscribePageResume } from '~/services/liveStreamLifecycle/pageResumeSignal'

export type RunStatusSocket = Readonly<{ send(data: string): void; close(): void }> & {
  onopen: (() => void) | null
  onmessage: ((event: { data: unknown }) => void) | null
  onclose: ((event?: Readonly<{ code?: number; reason?: string }>) => void) | null
  onerror: (() => void) | null
}

const keyOf = (ref: Pick<RunStatusRunRef, 'kind' | 'runId'>): string => `${ref.kind}:${ref.runId}`
/** The notices that make a run's views read again. They carry no answer. */
const READ_AGAIN = ['RUN_TREE_CHANGED', 'RUN_USAGE_CHANGED'] as const
type ReadAgainNotice = Extract<RunStatusServerMessage, { type: (typeof READ_AGAIN)[number] }>
const isReadAgain = (message: RunStatusServerMessage): message is ReadAgainNotice => (READ_AGAIN as readonly string[]).includes(message.type)

/**
 * The window's one `/ws/run-status` connection (autobyteus-461 SR-082, SR-083): it is open while any run is held, holds
 * each run by count, subscribes a newly held run and unsubscribes one no longer held, and subscribes every held run again
 * on each (re)connect, whose snapshot replaces the answers it had.
 *
 * It follows the one live-stream lifecycle of the window's other streams (autobyteus-434/435, CR-461-096, CR-461-097):
 * - when it tries again is the shared scheduler's: a capped wait while the page is visible, nothing while it is hidden,
 *   an attempt at once on a page resume, and a re-synchronization after a long hide;
 * - a credential-ending close (4401, or 4403 with an ending code) stops it: connecting again would only be refused again.
 *   It connects again when the window is bound again (`rebind`);
 * - a run's rows notice (`RUN_TREE_CHANGED`) and its usage notice (`RUN_USAGE_CHANGED`, autobyteus-687) make its views read
 *   again, so while the page is hidden each is held (one per run) and delivered on the page resume: nothing is read in the
 *   background (autobyteus-435 AC-006);
 * - a reconnect after a loss catches up as the other streams do: the snapshot replaces the statuses, and each held run
 *   gets one of each notice, since a change of its rows or its usage while the connection was lost reached no one.
 *
 * A release that leaves a run unheld takes effect after the current task (CR-461-094): a holder that releases and holds
 * the same runs again in one step keeps their subscription, so the node does not close and open each run's statuses
 * again (for a peer run, its observation on its own node).
 */
export class RunStatusFeed {
  private socket: RunStatusSocket | null = null
  private open = false
  private readonly held = new Map<string, { ref: RunStatusRunRef; count: number }>()
  /** A credential-ending close (or the session's end) stopped the feed; it connects again only when bound again. */
  private refused = false
  /** Notices that came while the page was hidden, one of a kind per run, delivered on the page resume. */
  private readonly heldNotices = new Map<string, ReadAgainNotice>()
  /** The connection was lost (or re-synchronized) since it was last open: the next open catches up. */
  private lost = false
  /** Releases wait for the end of the current step (`applyReleases`). */
  private releasing = false
  private readonly reconnect = new LiveStreamReconnectScheduler({
    attempt: () => this.attempt(),
    resynchronize: () => { this.dropSocket(); this.lost = true; this.reconnect.attemptNow() },
  })

  constructor(private readonly options: Readonly<{
    endpoint(): string | null
    deliver(message: RunStatusServerMessage): void
    createSocket?(url: string): RunStatusSocket
  }>) {
    subscribePageResume(() => this.deliverHeldNotices())
  }

  /** Follows these runs until the returned release is called. */
  hold(refs: readonly RunStatusRunRef[]): () => void {
    const added: RunStatusRunRef[] = []
    for (const ref of refs) {
      const entry = this.held.get(keyOf(ref))
      // An entry released in this step (count 0, not yet unsubscribed) is still subscribed: held again, nothing is sent.
      if (entry) entry.count += 1
      else { this.held.set(keyOf(ref), { ref, count: 1 }); added.push(ref) }
    }
    if (this.socket) { if (added.length) this.send('SUBSCRIBE', added) }
    // A wait or a loss held while hidden attempts by itself, and subscribes every held run then.
    else if (!this.reconnect.isRecovering()) this.attempt()
    let released = false
    return () => {
      if (released) return
      released = true
      let unheld = false
      for (const ref of refs) {
        const entry = this.held.get(keyOf(ref))
        if (entry && --entry.count <= 0) unheld = true
      }
      if (unheld && !this.releasing) { this.releasing = true; queueMicrotask(() => this.applyReleases()) }
    }
  }

  /** The runs still unheld after the step that released them leave: unsubscribed, and the connection closes with the last. */
  private applyReleases(): void {
    this.releasing = false
    const removed: RunStatusRunRef[] = []
    for (const [key, entry] of this.held) {
      if (entry.count > 0) continue
      this.held.delete(key)
      for (const type of READ_AGAIN) this.heldNotices.delete(`${type}:${key}`)
      removed.push(entry.ref)
    }
    if (removed.length) this.send('UNSUBSCRIBE', removed)
    if (this.held.size === 0) { this.dropSocket(); this.reconnect.startOver() }
  }

  /**
   * Retry (SR-090): asks the nodes of these held peer runs again; `false` when the connection is not open (nothing is
   * asked, and nothing will answer). Each run's state is told again once its node answered.
   */
  retry(runIds: readonly string[]): boolean {
    if (!this.socket || !this.open || !runIds.length) return false
    try { this.socket.send(serializeRunStatusMessage({ type: 'RETRY_PEERS', payload: { runIds: [...runIds] } })); return true } catch { return false }
  }

  /** The window was bound to another node, or bound again: connect there. */
  rebind(): void {
    this.refused = false
    this.dropSocket()
    this.reconnect.startOver()
    this.attempt()
  }

  /** The window's session ended (its credential is gone): close, and do not reconnect until bound again. */
  suspend(): void {
    this.refused = true
    this.dropSocket()
    this.reconnect.startOver()
  }

  private send(type: 'SUBSCRIBE' | 'UNSUBSCRIBE', runs: readonly RunStatusRunRef[]): void {
    if (!this.socket || !this.open) return
    try { this.socket.send(serializeRunStatusMessage({ type, payload: { runs: [...runs] } })) } catch { /* the close reconnects */ }
  }

  /** The first connect, and the scheduler's attempt. */
  private attempt(): void {
    if (this.socket) return
    const url = this.refused || this.held.size === 0 ? null : this.options.endpoint()
    if (!url) { this.reconnect.startOver(); return }
    const socket = (this.options.createSocket ?? ((value: string) => new WebSocket(value) as unknown as RunStatusSocket))(url)
    this.socket = socket
    this.open = false
    socket.onopen = () => {
      if (this.socket !== socket) return
      this.open = true
      this.reconnect.connected()
      const refs = [...this.held.values()].map((entry) => entry.ref)
      this.send('SUBSCRIBE', refs)
      if (this.lost) {
        this.lost = false
        for (const { kind, runId } of refs) for (const type of READ_AGAIN) this.deliver({ type, payload: { kind, runId } })
      }
    }
    socket.onmessage = (event) => {
      if (this.socket !== socket) return
      let message: RunStatusServerMessage
      try { message = parseRunStatusServerMessage(JSON.parse(String(event.data))) } catch { console.warn('Ignored an unrecognized run status frame.'); return }
      this.deliver(message)
    }
    socket.onerror = () => undefined
    socket.onclose = (event) => {
      if (this.socket !== socket) return
      this.socket = null
      this.open = false
      if (this.held.size === 0) { this.reconnect.startOver(); return }
      if (isCredentialRefusalClose(event?.code ?? 0, event?.reason)) {
        console.warn('The node refused this window\'s credential: run statuses stop until the window connects again.')
        this.refused = true
        this.reconnect.startOver()
        return
      }
      this.lost = true
      this.reconnect.connectionLost()
    }
  }

  private deliver(message: RunStatusServerMessage): void {
    if (isReadAgain(message) && !isPageVisible()) {
      this.heldNotices.set(`${message.type}:${keyOf(message.payload)}`, message)
      return
    }
    this.options.deliver(message)
  }

  private deliverHeldNotices(): void {
    const held = [...this.heldNotices.values()]
    this.heldNotices.clear()
    for (const message of held) this.options.deliver(message)
  }

  private dropSocket(): void {
    const socket = this.socket
    this.socket = null
    this.open = false
    if (socket) { socket.onclose = null; socket.onmessage = null; socket.onopen = null; try { socket.close() } catch { /* already closed */ } }
  }
}
