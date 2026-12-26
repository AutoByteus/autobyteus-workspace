package org.autobyteus.mobile.shell

import org.autobyteus.mobile.connection.CantReachReason
import org.autobyteus.mobile.connection.ConnectionWay

/** What the phone shows on its way onto the VPN (autobyteus-951, DS-4 and DS-5). */
sealed class VpnStep {
    /** A WireGuard code was scanned here and the phone is not on the VPN. */
    object UseWireGuard : VpnStep()
    object Looking : VpnStep()
    /** The computer that has just added this phone, offered by name. */
    data class Offer(val name: String) : VpnStep()
    /** On the VPN, nothing offered: AutoByteus's own code is still to be scanned. */
    object OneMoreCode : VpnStep()
    data class CantReach(val reason: CantReachReason) : VpnStep()
}

/**
 * Decides what to say after a WireGuard code, or when nothing answered: the computer that has just added this phone
 * offers itself, or else what helps. The look for that computer is [AddedNodeOffer]'s, one at a time.
 */
class VpnGuide(private val offer: AddedNodeOffer) {
    private var showing = false

    fun afterWireGuardCode(show: (VpnStep) -> Unit) =
        look(notOnVpn = VpnStep.UseWireGuard, noOffer = VpnStep.OneMoreCode, show = show)

    fun cantReach(attempt: UnansweredAttempt, show: (VpnStep) -> Unit) {
        val way = ConnectionWay.of(attempt.host)
        look(
            notOnVpn = VpnStep.CantReach(CantReachReason.unanswered(way, onVpn = false)),
            noOffer = VpnStep.CantReach(CantReachReason.unanswered(way, onVpn = true)),
            show = show,
        )
    }

    /** A change of screen ends a running look, unless the look itself shows that screen. */
    fun screenChanged() {
        if (!showing) offer.cancel()
    }

    private fun look(notOnVpn: VpnStep, noOffer: VpnStep, show: (VpnStep) -> Unit) = offer.look { state ->
        showing = true
        try {
            show(
                when (state) {
                    AddedNodeState.NotOnVpn -> notOnVpn
                    AddedNodeState.Looking -> VpnStep.Looking
                    is AddedNodeState.Found -> VpnStep.Offer(state.name)
                    AddedNodeState.None -> noOffer
                },
            )
        } finally {
            showing = false
        }
    }
}
