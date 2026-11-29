package com.dicren.autospot.diagnostics

import org.junit.Assert.assertEquals
import org.junit.Test

class DiagnosticsTrailTest {
    @Test
    fun `events are kept in the order they happened`() {
        var now = 0L
        val trail = DiagnosticsTrail(now = { now++ })

        trail.record(DiagnosticEvent.MONITOR_STARTED)
        trail.record(DiagnosticEvent.SAVE_STARTED)

        assertEquals(
            listOf("monitor started", "save started"),
            trail.snapshot().map { it.label },
        )
    }

    @Test
    fun `the buffer drops the oldest events first`() {
        val trail = DiagnosticsTrail(capacity = 2)

        trail.record(DiagnosticEvent.MONITOR_STARTED)
        trail.record(DiagnosticEvent.SAVE_STARTED)
        trail.record(DiagnosticEvent.SAVE_SUCCEEDED)

        assertEquals(
            listOf("save started", "save succeeded"),
            trail.snapshot().map { it.label },
        )
    }
}
