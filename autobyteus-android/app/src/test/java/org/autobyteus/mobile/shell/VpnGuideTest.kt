package org.autobyteus.mobile.shell

import org.autobyteus.mobile.connection.AddedNodeSource
import org.autobyteus.mobile.connection.CantReachReason
import org.junit.Assert.assertEquals
import org.junit.Test
import java.util.concurrent.Executor

class VpnGuideTest {
    private val source = object : AddedNodeSource {
        var vpn = true
        var found: String? = null
        override fun onVpn() = vpn
        override fun name(): String? = found
        override fun pairingLink(): String? = null
    }
    /** The background work runs when the test says; the 3-second timer never fires. */
    private val work = mutableListOf<Runnable>()
    private val guide = VpnGuide(AddedNodeOffer(source, Executor { work += it }, Executor { it.run() }) { _, _ -> })
    private val steps = mutableListOf<VpnStep>()

    private fun answer() = work.removeAt(0).run()

    /** As the activity does: showing a step leaves the screen that was there. */
    private val show: (VpnStep) -> Unit = {
        guide.screenChanged()
        steps += it
    }

    @Test
    fun aWireGuardCodeOffTheVpnIsForTheWireGuardApp() {
        source.vpn = false

        guide.afterWireGuardCode(show)

        assertEquals(listOf<VpnStep>(VpnStep.UseWireGuard), steps)
    }

    @Test
    fun showingThatItLooksDoesNotEndTheLook() {
        source.found = "Home Mac"

        guide.afterWireGuardCode(show)
        answer()

        assertEquals(listOf(VpnStep.Looking, VpnStep.Offer("Home Mac")), steps)
    }

    @Test
    fun onTheVpnWithoutAnOfferOneMoreCodeIsToBeScanned() {
        guide.afterWireGuardCode(show)
        answer()

        assertEquals(listOf(VpnStep.Looking, VpnStep.OneMoreCode), steps)
    }

    @Test
    fun anotherScreenEndsTheLook() {
        source.found = "Home Mac"

        guide.afterWireGuardCode(show)
        guide.screenChanged()
        answer()

        assertEquals(listOf<VpnStep>(VpnStep.Looking), steps)
    }

    @Test
    fun whenNothingAnswersOffTheVpnTheAddressSaysWhy() {
        source.vpn = false

        listOf("100.64.0.9", "10.94.0.1", "192.168.1.25", "203.0.113.10").forEach {
            guide.cantReach(UnansweredAttempt("Home Mac", it), show)
        }

        assertEquals(
            listOf(CantReachReason.TailscaleOff, CantReachReason.VpnOff, CantReachReason.HomeNetworkAddress, CantReachReason.OtherAddress)
                .map { VpnStep.CantReach(it) },
            steps,
        )
    }

    @Test
    fun whenNothingAnswersOnTheVpnTheOfferStandsInsteadOfTheReason() {
        source.found = "Home Mac"

        guide.cantReach(UnansweredAttempt("Home Mac", "100.64.0.9"), show)
        answer()

        assertEquals(listOf(VpnStep.Looking, VpnStep.Offer("Home Mac")), steps)
    }

    @Test
    fun whenNothingAnswersAndNothingIsOfferedTheReasonKnowsThatTheVpnIsOn() {
        guide.cantReach(UnansweredAttempt("Home Mac", "100.64.0.9"), show)
        answer()

        assertEquals(listOf(VpnStep.Looking, VpnStep.CantReach(CantReachReason.TailscaleReplaced)), steps)
    }
}
