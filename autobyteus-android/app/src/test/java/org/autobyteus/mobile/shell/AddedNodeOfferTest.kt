package org.autobyteus.mobile.shell

import org.autobyteus.mobile.connection.AddedNodeSource
import org.junit.Assert.assertEquals
import org.junit.Test
import java.util.concurrent.Executor

class AddedNodeOfferTest {
    private val source = object : AddedNodeSource {
        var vpn = true
        var found: String? = "Home Mac"
        var link: String? = "http://10.94.0.1:8000/mobile?pairing=abc"
        var asked = 0
        override fun onVpn() = vpn
        override fun name(): String? = found.also { asked += 1 }
        override fun pairingLink() = link
    }
    /** The background work and the 3-second timer run when the test says. */
    private val work = mutableListOf<Runnable>()
    private val timers = mutableListOf<Pair<Long, Runnable>>()
    private val offer = AddedNodeOffer(source, Executor { work += it }, Executor { it.run() }) { delay, action -> timers += delay to action }
    private val states = mutableListOf<AddedNodeState>()

    private fun answer() = work.removeAt(0).run()
    private fun timeOut() = timers.removeAt(0).second.run()

    @Test
    fun withoutTheVpnNothingIsAskedAndNothingWaits() {
        source.vpn = false

        offer.look { states += it }

        assertEquals(listOf<AddedNodeState>(AddedNodeState.NotOnVpn), states)
        assertEquals(0, work.size)
        assertEquals(0, timers.size)
    }

    @Test
    fun onTheVpnItLooksAndOffersTheComputer() {
        offer.look { states += it }
        answer()

        assertEquals(listOf(AddedNodeState.Looking, AddedNodeState.Found("Home Mac")), states)
    }

    @Test
    fun aComputerThatDidNotAddThisPhoneEndsTheLook() {
        source.found = null

        offer.look { states += it }
        answer()

        assertEquals(listOf(AddedNodeState.Looking, AddedNodeState.None), states)
    }

    @Test
    fun itLooksForThreeSecondsAndALaterAnswerCountsAsNotFound() {
        offer.look { states += it }
        assertEquals(3_000L, timers.single().first)

        timeOut()
        answer()

        assertEquals(listOf(AddedNodeState.Looking, AddedNodeState.None), states)
    }

    @Test
    fun anAnswerInTimeIsNotUndoneByTheTimer() {
        offer.look { states += it }
        answer()
        timeOut()

        assertEquals(AddedNodeState.Found("Home Mac"), states.last())
    }

    @Test
    fun lookingAgainKeepsAnOfferedComputerUntilTheNewAnswer() {
        offer.look { states += it }
        answer()
        states.clear()
        source.found = null

        offer.look { states += it }
        answer()

        assertEquals(listOf(AddedNodeState.Found("Home Mac"), AddedNodeState.None), states)
    }

    @Test
    fun leavingTheListDropsTheAnswer() {
        offer.look { states += it }
        offer.cancel()
        answer()
        timeOut()

        assertEquals(listOf<AddedNodeState>(AddedNodeState.Looking), states)
    }

    @Test
    fun theTapAsksForTheLinkAndCancelDropsIt() {
        val links = mutableListOf<String?>()

        offer.connect { links += it }
        answer()
        offer.connect { links += it }
        offer.cancel()
        answer()
        source.link = null
        offer.connect { links += it }
        answer()

        assertEquals(listOf("http://10.94.0.1:8000/mobile?pairing=abc", null), links)
    }
}
