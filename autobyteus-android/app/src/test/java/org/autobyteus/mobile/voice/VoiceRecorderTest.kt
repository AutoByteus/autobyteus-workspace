package org.autobyteus.mobile.voice

import android.media.AudioRecord
import java.util.Base64
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import org.junit.Assert.*
import org.junit.Test

class VoiceRecorderTest {
    private class Input(private val readBlock: (ByteArray) -> Int) : VoiceAudioInput {
        var stops = 0
        val stopped = CountDownLatch(1)
        override fun start() = Unit
        override fun read(buffer: ByteArray) = readBlock(buffer)
        override fun stop() {
            stops++
            stopped.countDown()
        }
    }

    @Test fun readErrorInterruptsAndDiscardsAnAlreadyStartedTake() {
        var reads = 0
        val input = Input { buffer ->
            if (++reads == 1) buffer.size else AudioRecord.ERROR_DEAD_OBJECT
        }
        val done = CountDownLatch(1)
        var started = false
        var failure: VoiceRecorder.Failure? = null
        var sent = false
        VoiceRecorder(input).start(
            onStarted = { started = true },
            onFinished = { _, _ -> sent = true; done.countDown() },
            onFailure = { failure = it; done.countDown() },
        )
        assertTrue(done.await(5, TimeUnit.SECONDS))
        assertTrue(started)
        assertEquals(2, reads)
        assertEquals(1, input.stops)
        assertEquals(VoiceRecorder.Failure.INTERRUPTED, failure)
        assertFalse(sent)
    }

    @Test fun stopIncludesTheLastBlockAndReleasesInputBeforeDelivering() {
        lateinit var recorder: VoiceRecorder
        val input = Input { buffer ->
            buffer[0] = 7
            recorder.finish()
            2
        }
        recorder = VoiceRecorder(input)
        val done = CountDownLatch(1)
        var result: String? = null
        var stopsWhenDelivered = 0
        recorder.start(
            onStarted = {},
            onFinished = { audio, _ -> result = audio; stopsWhenDelivered = input.stops; done.countDown() },
            onFailure = { done.countDown() },
        )
        assertTrue(done.await(5, TimeUnit.SECONDS))
        assertEquals(1, stopsWhenDelivered)
        assertArrayEquals(byteArrayOf(7, 0), Base64.getDecoder().decode(checkNotNull(result)).drop(44).toByteArray())
    }

    @Test fun oneSecondOfZerosInterruptsOnStop() {
        checkTake(16_000, interrupted = true)
    }

    @Test fun tenMinutesOfZerosInterruptAtTheLimitWithoutStop() {
        checkTake(9_600_000, interrupted = true)
    }

    @Test fun halfASecondOfStartupZerosFinishesNormally() {
        checkTake(8_000, interrupted = false)
    }

    @Test fun oneNonzeroSampleAfterOneSecondOfZerosFinishesNormally() {
        checkTake(16_001, interrupted = false, soundAtEnd = true)
    }

    private fun checkTake(samples: Int, interrupted: Boolean, soundAtEnd: Boolean = false) {
        lateinit var recorder: VoiceRecorder
        var reads = 0
        var remaining = samples * 2
        val input = Input { buffer ->
            reads++
            val count = minOf(buffer.size, remaining)
            remaining -= count
            if (remaining == 0) {
                if (soundAtEnd) buffer[count - 1] = 1
                if (samples < 9_600_000) recorder.finish()
            }
            count
        }
        recorder = VoiceRecorder(input)
        val done = CountDownLatch(1)
        var started = false
        var finished = false
        var failure: VoiceRecorder.Failure? = null
        recorder.start(
            onStarted = { started = true },
            onFinished = { _, _ -> finished = true; done.countDown() },
            onFailure = { failure = it; done.countDown() },
        )
        assertTrue(done.await(5, TimeUnit.SECONDS))
        assertTrue(started)
        assertEquals((samples + 319) / 320, reads) // No extra read (which would return zero and simulate an error).
        assertEquals(0, remaining)
        assertEquals(1, input.stops)
        assertEquals(!interrupted, finished)
        assertEquals(if (interrupted) VoiceRecorder.Failure.INTERRUPTED else null, failure)
    }

    @Test fun cancellingDuringASilentTakeReleasesInputWithoutAReply() {
        lateinit var recorder: VoiceRecorder
        lateinit var worker: Thread
        var reads = 0
        val input = Input { buffer ->
            worker = Thread.currentThread()
            if (++reads == 50) recorder.cancel()
            buffer.size
        }
        recorder = VoiceRecorder(input)
        var replied = false
        recorder.start(onStarted = {}, onFinished = { _, _ -> replied = true }, onFailure = { replied = true })
        assertTrue(input.stopped.await(5, TimeUnit.SECONDS))
        worker.join(5000)
        assertFalse(worker.isAlive)
        assertEquals(1, input.stops)
        assertFalse(replied)
    }
}
