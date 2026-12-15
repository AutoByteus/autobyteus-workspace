package org.autobyteus.mobile.voice

import android.annotation.SuppressLint
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.Base64

/** One in-memory mono PCM16 recording. The same bounded buffer holds the header and the samples. */
internal class VoiceWav {
    private val data = ByteBuffer.allocate(44 + RATE * 2 * 600).order(ByteOrder.LITTLE_ENDIAN).apply { position(44) }
    val full get() = !data.hasRemaining()

    fun append(chunk: ByteArray, count: Int) {
        data.put(chunk, 0, minOf(count, data.remaining()))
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
 * Only this thread touches AudioRecord. A stop finishes the current block (20 ms); a cancel discards it.
 * The coordinator checks the attempt again on main before any reply, including a cancel during encoding.
 */
internal class VoiceRecorder {
    @Volatile private var finishing = false
    @Volatile private var cancelled = false

    fun finish() { finishing = true }
    fun cancel() { cancelled = true }

    @SuppressLint("MissingPermission") // VoiceRecordingCoordinator requests RECORD_AUDIO before start.
    fun start(onStarted: () -> Unit, onFinished: (String, Boolean) -> Unit, onFailure: (Boolean) -> Unit) {
        Thread({
            var started = false
            try {
                val mono = AudioFormat.CHANNEL_IN_MONO
                val pcm = AudioFormat.ENCODING_PCM_16BIT
                val minimum = AudioRecord.getMinBufferSize(VoiceWav.RATE, mono, pcm)
                check(minimum > 0)
                val chunk = ByteArray(640)
                val wav = VoiceWav()
                if (cancelled) return@Thread
                val input = AudioRecord(MediaRecorder.AudioSource.VOICE_RECOGNITION, VoiceWav.RATE, mono, pcm,
                    maxOf(minimum, chunk.size * 4))
                try {
                    check(input.state == AudioRecord.STATE_INITIALIZED)
                    if (cancelled) return@Thread
                    input.startRecording()
                    check(input.recordingState == AudioRecord.RECORDSTATE_RECORDING)
                    started = true
                    onStarted()
                    while (!cancelled && !finishing && !wav.full) {
                        val count = input.read(chunk, 0, chunk.size)
                        check(count > 0)
                        wav.append(chunk, count)
                    }
                } finally {
                    input.release()
                }
                if (!cancelled) {
                    onFinished(wav.base64(), wav.full)
                }
            } catch (_: RuntimeException) {
                if (!cancelled) onFailure(started)
            }
        }, "VoiceInput").start()
    }
}
