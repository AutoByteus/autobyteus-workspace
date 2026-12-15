package org.autobyteus.mobile.web

import android.webkit.WebView
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import androidx.webkit.WebViewCompat
import org.autobyteus.mobile.voice.VoiceWav
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

/** Maximum B-1 reply through the actual AndroidX object and WebView; synthetic silence, no microphone or network. */
@RunWith(AndroidJUnit4::class)
class VoiceReplySizeTest {
    @Test fun tenMinutesReachThePageIntact() {
        val audio = VoiceWav()
        val block = ByteArray(32000)
        repeat(600) { audio.append(block, block.size) }
        val payload = JSONObject().put("type", "recordingFinished").put("id", "d-test")
            .put("wavBase64", audio.base64()).put("limitReached", audio.full).toString()
        val instrumentation = InstrumentationRegistry.getInstrumentation()
        val done = CountDownLatch(1)
        lateinit var view: WebView
        var receipt: String? = null
        try {
            instrumentation.runOnMainSync {
                view = WebView(instrumentation.targetContext)
                view.settings.javaScriptEnabled = true
                val origin = "https://voice.invalid"
                WebViewCompat.addWebMessageListener(view, "AutoByteusShell", setOf(origin)) { _, message, _, _, proxy ->
                    if (message.data == "ready") proxy.postMessage(payload)
                    else {
                        receipt = message.data
                        done.countDown()
                    }
                }
                view.loadDataWithBaseURL("$origin/", """
                    <script>
                    AutoByteusShell.addEventListener('message', e => {
                      const reply = JSON.parse(e.data), wav = atob(reply.wavBase64);
                      AutoByteusShell.postMessage([reply.id, reply.limitReached, wav.slice(0,4), wav.length].join(':'));
                    });
                    AutoByteusShell.postMessage('ready');
                    </script>
                """.trimIndent(), "text/html", "utf-8", null)
            }
            assertTrue(done.await(45, TimeUnit.SECONDS))
            assertEquals("d-test:true:RIFF:19200044", receipt)
        } finally {
            instrumentation.runOnMainSync { view.destroy() }
        }
    }
}
