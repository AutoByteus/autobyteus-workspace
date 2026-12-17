package org.autobyteus.mobile.voice

import java.nio.ByteOrder
import org.junit.Assert.*
import org.junit.Test

class VoiceWavTest {
    @Test fun headerAndPcmAreLittleEndianMono16k() {
        val audio = VoiceWav()
        audio.append(byteArrayOf(1, 2, 3, 4), 2)
        val wav = audio.bytes().order(ByteOrder.LITTLE_ENDIAN)
        assertEquals(46, wav.remaining())
        assertEquals("RIFF", String(wav.array(), 0, 4))
        assertEquals(38, wav.getInt(4))
        assertEquals("WAVEfmt ", String(wav.array(), 8, 8))
        assertEquals(1, wav.getShort(20).toInt())
        assertEquals(1, wav.getShort(22).toInt())
        assertEquals(16_000, wav.getInt(24))
        assertEquals(16, wav.getShort(34).toInt())
        assertEquals("data", String(wav.array(), 36, 4))
        assertEquals(2, wav.getInt(40))
        assertEquals(513, wav.getShort(44).toInt())
        assertFalse(audio.full)
    }

    @Test fun countsOnlyAppendedSamplesAndRemembersEitherNonzeroByte() {
        for (byte in 0..1) {
            val audio = VoiceWav()
            val block = ByteArray(4)
            block[2 + byte] = 1
            audio.append(block, 2)
            assertFalse(audio.sounded)
            assertEquals(1, audio.samples)
            audio.append(block, 4)
            audio.append(ByteArray(2), 2)
            assertTrue(audio.sounded)
            assertEquals(4, audio.samples)
        }
    }

    @Test fun capsAtTenMinutesEvenAcrossTheLastBlock() {
        val audio = VoiceWav()
        val block = ByteArray(16384)
        repeat(1200) { audio.append(block, block.size) }
        assertTrue(audio.full)
        audio.append(byteArrayOf(1, 0), 2)
        assertFalse(audio.sounded)
        assertEquals(9_600_000, audio.samples)
        assertEquals(19_200_044, audio.bytes().remaining())
    }
}
