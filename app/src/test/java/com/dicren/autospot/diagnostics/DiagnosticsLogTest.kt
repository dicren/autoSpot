package com.dicren.autospot.diagnostics

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.io.File
import java.time.ZoneId

class DiagnosticsLogTest {
    @get:Rule
    val temporaryFolder = TemporaryFolder()

    private fun log(
        now: Long = 1_700_000_000_000,
        maxBytes: Long = DiagnosticsLog.DEFAULT_MAX_BYTES,
    ) = DiagnosticsLog(temporaryFolder.root, now = { now }, maxBytes = maxBytes)

    @Test
    fun `entries are kept in order and survive a new instance`() {
        log(now = 100).append(DiagnosticEvent.MONITOR_STARTED)
        log(now = 200).append(DiagnosticEvent.DISCONNECTION_DETECTED)

        val entries = DiagnosticsLog(temporaryFolder.root).snapshot()

        assertEquals(
            listOf(
                TrailEntry(100, "monitor started"),
                TrailEntry(200, "car Bluetooth disconnected"),
            ),
            entries,
        )
    }

    @Test
    fun `a label with newlines cannot forge an extra log line`() {
        val log = log(now = 100)
        log.append("first\nsecond")

        val entries = log.snapshot()

        assertEquals(listOf("first second"), entries.map { it.label })
    }

    @Test
    fun `the log is trimmed to the newest entries when it exceeds its size`() {
        val log = log(now = 100, maxBytes = 180)
        repeat(20) { index -> log.append("event number $index with some text") }

        val entries = log.snapshot()
        val file = File(temporaryFolder.root, DiagnosticsLog.FILE_NAME)

        assertTrue(entries.isNotEmpty())
        assertTrue(entries.last().label.endsWith("19 with some text"))
        assertFalse(entries.any { it.label == "event number 0 with some text" })
        assertTrue(file.length() <= 180)
    }

    @Test
    fun `formatted text has the date, time and label`() {
        val log = log(now = 0)
        log.append("monitor started")

        val text = DiagnosticsLog.format(log.snapshot(), ZoneId.of("UTC"))

        assertEquals("1970-01-01 00:00:00.000 Z  monitor started", text)
    }
}
