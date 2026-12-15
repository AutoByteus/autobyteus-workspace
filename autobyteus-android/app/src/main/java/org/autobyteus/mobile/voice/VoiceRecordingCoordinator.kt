package org.autobyteus.mobile.voice

import android.Manifest
import android.app.Activity
import android.content.pm.PackageManager
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.os.Handler
import android.os.Looper
import org.json.JSONObject

/** All state transitions and page replies run on main. Destroying/reloading the host invalidates the attempt. */
internal class VoiceRecordingCoordinator(
    private val activity: Activity,
    private val makeRecorder: () -> VoiceRecorder,
    private val pageVisible: () -> Boolean,
) {
    private val main = Handler(Looper.getMainLooper())
    private val audio = requireNotNull(activity.getSystemService(AudioManager::class.java))
    private var current: Attempt? = null
    private var awaitingPermission = false

    private class Attempt(val id: String, val reply: (String) -> Unit, val recorder: VoiceRecorder) {
        var focus: AudioFocusRequest? = null
    }

    fun start(id: String, reply: (String) -> Unit) {
        if (current != null || awaitingPermission) return reply(failed(id, "BUSY"))
        if (!pageVisible()) return reply(ended(id, "BACKGROUND"))
        val attempt = Attempt(id, reply, makeRecorder())
        current = attempt
        if (activity.checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
            begin(attempt)
        } else {
            awaitingPermission = true
            activity.requestPermissions(arrayOf(Manifest.permission.RECORD_AUDIO), REQUEST_AUDIO)
        }
    }

    fun permissionResult(code: Int, grants: IntArray) {
        if (code != REQUEST_AUDIO || !awaitingPermission) return
        awaitingPermission = false
        val attempt = current ?: return
        when {
            grants.firstOrNull() != PackageManager.PERMISSION_GRANTED -> complete(attempt, failed(attempt.id, "PERMISSION_DENIED"))
            !pageVisible() -> cancel(reason = "BACKGROUND")
            else -> begin(attempt)
        }
    }

    private fun begin(attempt: Attempt) {
        val id = attempt.id
        val focus = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_EXCLUSIVE)
            .setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANT)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
            .setOnAudioFocusChangeListener({ change ->
                if (change < 0 && current === attempt) cancel(reason = "INTERRUPTED")
            }, main).build()
        if (audio.mode == AudioManager.MODE_IN_CALL || audio.mode == AudioManager.MODE_IN_COMMUNICATION ||
            audio.requestAudioFocus(focus) != AudioManager.AUDIOFOCUS_REQUEST_GRANTED) {
            complete(attempt, failed(id, "MICROPHONE_UNAVAILABLE"))
            return
        }
        attempt.focus = focus
        attempt.recorder.start(
            onStarted = { main.post {
                if (current === attempt && pageVisible()) attempt.reply(message("recordingStarted", id).toString())
            } },
            onFinished = { base64, limit ->
                // The large string is built on the recorder thread, never on the UI thread.
                val result = message("recordingFinished", id).put("wavBase64", base64).put("limitReached", limit).toString()
                main.post { complete(attempt, result) }
            },
            onFailure = { failure -> main.post {
                val result = when (failure) {
                    VoiceRecorder.Failure.INTERRUPTED -> ended(id, "INTERRUPTED")
                    VoiceRecorder.Failure.MICROPHONE_UNAVAILABLE -> failed(id, "MICROPHONE_UNAVAILABLE")
                }
                complete(attempt, result)
            } },
        )
    }

    fun stop(id: String) {
        current?.takeIf { it.id == id }?.recorder?.finish()
    }

    fun cancel(id: String? = null, reason: String? = null) {
        val attempt = current ?: return
        if (id != null && id != attempt.id) return
        attempt.recorder.cancel()
        release(attempt)
        if (reason != null) attempt.reply(ended(attempt.id, reason))
    }

    private fun complete(attempt: Attempt, reply: String) {
        if (current !== attempt) return
        release(attempt)
        if (pageVisible()) attempt.reply(reply)
    }

    private fun release(attempt: Attempt) {
        current = null
        attempt.focus?.let { audio.abandonAudioFocusRequest(it) }
    }

    private fun message(type: String, id: String) = JSONObject().put("type", type).put("id", id)
    private fun failed(id: String, code: String) = message("recordingFailed", id).put("code", code).toString()
    private fun ended(id: String, reason: String) = message("recordingEnded", id).put("reason", reason).toString()

    private companion object { const val REQUEST_AUDIO = 9004 }
}
