package org.autobyteus.mobile.voice

import android.annotation.SuppressLint
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder

/** A single mono 16 kHz PCM16 input. All calls run on the recorder thread, including stop on a failed start. */
internal interface VoiceAudioInput {
    fun start()
    /** Returns the number of bytes read into the buffer, or an AudioRecord error. */
    fun read(buffer: ByteArray): Int
    fun stop()
}

internal class DeviceMicrophoneInput : VoiceAudioInput {
    private var input: AudioRecord? = null

    @SuppressLint("MissingPermission") // The coordinator requests RECORD_AUDIO before start.
    override fun start() {
        val mono = AudioFormat.CHANNEL_IN_MONO
        val pcm = AudioFormat.ENCODING_PCM_16BIT
        val minimum = AudioRecord.getMinBufferSize(VoiceWav.RATE, mono, pcm)
        check(minimum > 0)
        val recorder = AudioRecord(MediaRecorder.AudioSource.VOICE_RECOGNITION, VoiceWav.RATE, mono, pcm,
            maxOf(minimum, VoiceRecorder.BLOCK_BYTES * 4))
        input = recorder
        check(recorder.state == AudioRecord.STATE_INITIALIZED)
        recorder.startRecording()
        check(recorder.recordingState == AudioRecord.RECORDSTATE_RECORDING)
    }

    override fun read(buffer: ByteArray) = checkNotNull(input).read(buffer, 0, buffer.size)

    override fun stop() {
        input?.release()
        input = null
    }
}
