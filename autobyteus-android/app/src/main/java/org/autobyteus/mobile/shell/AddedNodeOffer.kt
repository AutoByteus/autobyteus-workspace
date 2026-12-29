package org.autobyteus.mobile.shell

import org.autobyteus.mobile.connection.AddedNodeSource
import java.util.concurrent.Executor

/** What the node list shows about the computer that has just added this phone to its VPN. */
sealed class AddedNodeState {
    /** The phone has no address in the VPN, so nobody was asked. */
    object NotOnVpn : AddedNodeState()
    /** On the VPN, and no computer there says it has just added this phone. */
    object None : AddedNodeState()
    object Looking : AddedNodeState()
    data class Found(val name: String) : AddedNodeState()
}

/**
 * The node list's look for the computer that has just added this phone (autobyteus-945). It looks each time the list
 * shows and each time the app comes back to it, for 3 seconds at most: a later answer counts as not found. It only
 * offers; the phone connects when the user taps, because anyone's computer could answer at that address.
 */
class AddedNodeOffer(
    private val source: AddedNodeSource,
    private val background: Executor,
    private val mainThread: Executor,
    private val later: (delayMillis: Long, action: Runnable) -> Unit,
) {
    private var generation = 0
    private var shown: AddedNodeState = AddedNodeState.None

    fun look(onState: (AddedNodeState) -> Unit) {
        val current = ++generation
        fun show(state: AddedNodeState) {
            shown = state
            onState(state)
        }
        if (!source.onVpn()) return show(AddedNodeState.NotOnVpn)
        // A computer already offered stays while it is asked again, so the screen doesn't blink.
        show(shown as? AddedNodeState.Found ?: AddedNodeState.Looking)
        var answered = false
        fun answer(name: String?) {
            if (current != generation || answered) return
            answered = true
            show(if (name == null) AddedNodeState.None else AddedNodeState.Found(name))
        }
        later(LOOK_MILLIS, Runnable { answer(null) })
        background.execute {
            val name = source.name()
            mainThread.execute { answer(name) }
        }
    }

    /** The tap: asks for a pairing link. [onLink] gets `null` when the computer no longer offers one. */
    fun connect(onLink: (String?) -> Unit) {
        val current = ++generation
        shown = AddedNodeState.None
        background.execute {
            val link = source.pairingLink()
            mainThread.execute { if (current == generation) onLink(link) }
        }
    }

    /** The list, or the connecting screen, is gone: late answers are dropped. */
    fun cancel() {
        generation += 1
    }

    private companion object {
        const val LOOK_MILLIS = 3_000L
    }
}
