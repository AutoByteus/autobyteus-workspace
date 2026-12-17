package org.autobyteus.mobile.voice

import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.Base64

/** One in-memory mono PCM16 recording. The same bounded buffer holds the header and the samples. */
internal class VoiceWav {
    private val data = ByteBuffer.allocate(44 + RATE * 2 * 600).order(ByteOrder.LITTLE_ENDIAN).apply { position(44) }
    val full get() = !data.hasRemaining()
    val samples get() = (data.position() - 44) / 2
    var sounded = false
        private set

    fun append(chunk: ByteArray, count: Int) {
        val size = minOf(count, data.remaining())
        data.put(chunk, 0, size)
        if (!sounded) sounded = (0 until size).any { chunk[it].toInt() != 0 }
    }

    fun bytes(): ByteBuffer {
        val size = data.position()
        data.putInt(0, 0x46464952) // RIFF
        data.putInt(4, size - 8)
        data.putInt(8, 0x45564157) // WAVE
        data.putInt(12, 0x20746d66) // fmt
        data.putInt(16, 16)
        data.putShort(20, 1)
        data.putShort(22, 1)
        data.putInt(24, RATE)
        data.putInt(28, RATE * 2)
        data.putShort(32, 2)
        data.putShort(34, 16)
        data.putInt(36, 0x61746164) // data
        data.putInt(40, size - 44)
        return data.duplicate().apply { flip() }
    }

    fun base64(): String {
        val encoded = Base64.getEncoder().encode(bytes())
        return String(encoded.array(), encoded.arrayOffset() + encoded.position(), encoded.remaining(), Charsets.US_ASCII)
    }

    companion object { const val RATE = 16_000 }
}

/**
 * Only this thread touches the audio input. A stop finishes the current block (20 ms); a cancel discards it.
 * The coordinator checks the attempt again on main before any reply, including a cancel during encoding.
 */
internal class VoiceRecorder(private val input: VoiceAudioInput) {
    companion object {
        const val BLOCK_BYTES = VoiceWav.RATE * 2 / 50 // 20 ms, PCM16
        private const val SILENT_TAKE_SAMPLES = VoiceWav.RATE // one second
    }
    enum class Failure { MICROPHONE_UNAVAILABLE, INTERRUPTED }

    @Volatile private var finishing = false
    @Volatile private var cancelled = false

    fun finish() { finishing = true }
    fun cancel() { cancelled = true }

    fun start(onStarted: () -> Unit, onFinished: (String, Boolean) -> Unit, onFailure: (Failure) -> Unit) {
        Thread({
            var failure = Failure.MICROPHONE_UNAVAILABLE
            try {
                val chunk = ByteArray(BLOCK_BYTES)
                val wav = VoiceWav()
                if (cancelled) return@Thread
                try {
                    input.start()
                    if (cancelled) return@Thread
                    failure = Failure.INTERRUPTED
                    onStarted()
                    while (!cancelled && !finishing && !wav.full) {
                        val count = input.read(chunk)
                        // A read error means the active input went away. Never transcribe the partial take.
                        check(count > 0)
                        wav.append(chunk, count)
                    }
                } finally {
                    input.stop()
                }
                if (cancelled) return@Thread
                // Android can silence a competing capture without returning a read error.
                if (!wav.sounded && wav.samples >= SILENT_TAKE_SAMPLES) onFailure(Failure.INTERRUPTED)
                else onFinished(wav.base64(), wav.full)
            } catch (_: RuntimeException) {
                if (!cancelled) onFailure(failure)
            }
        }, "VoiceInput").start()
    }
}
