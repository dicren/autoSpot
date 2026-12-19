package com.dicren.autospot.diagnostics

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.ZoneId

class DiagnosticReportTest {
    private val zone = ZoneId.of("UTC")
    private val environment =
        DiagnosticsEnvironment(
            appVersionName = "1.1",
            appVersionCode = 2,
            androidRelease = "16",
            sdkInt = 36,
            manufacturer = "Google",
            model = "Pixel 7 Pro",
            languageTag = "es-ES",
        )

    private fun report(
        fatal: Boolean = true,
        errorMessage: String? = "boom",
        stackTrace: String = "java.lang.IllegalStateException: boom\n\tat com.dicren.autospot.Foo.bar(Foo.kt:1)",
        trail: List<TrailEntry> = emptyList(),
        origin: String? = null,
    ) = DiagnosticReport(
        fatal = fatal,
        occurredAtMillis = 1_700_000_000_000,
        threadName = "main",
        environment = environment,
        errorType = "java.lang.IllegalStateException",
        errorMessage = errorMessage,
        stackTrace = stackTrace,
        trail = trail,
        origin = origin,
    )

    @Test
    fun `a crash report carries the build, the device and the error`() {
        val text = report().toText(zone)

        assertTrue(text.contains("Kind: crash (uncaught exception)"))
        assertTrue(text.contains("App: 1.1 (2)"))
        assertTrue(text.contains("Android: 16 (API 36)"))
        assertTrue(text.contains("Device: Google Pixel 7 Pro"))
        assertTrue(text.contains("Language: es-ES"))
        assertTrue(text.contains("Thread: main"))
        assertTrue(text.contains("java.lang.IllegalStateException"))
        assertTrue(text.contains("Foo.kt:1"))
    }

    @Test
    fun `a handled error says so and where it was caught`() {
        val text = report(fatal = false, origin = "save-location").toText(zone)

        assertTrue(text.contains("Kind: handled error"))
        assertTrue(text.contains("Where: save-location"))
    }

    @Test
    fun `the trail is written in order`() {
        val text =
            report(
                trail =
                    listOf(
                        TrailEntry(1_700_000_000_000, "monitor started"),
                        TrailEntry(1_700_000_001_000, "save failed"),
                    ),
            ).toText(zone)

        assertEquals(
            true,
            text.indexOf("monitor started") < text.indexOf("save failed"),
        )
        assertTrue(text.contains("2023-11-14 22:13:20  monitor started"))
        assertTrue(text.contains("2023-11-14 22:13:21  save failed"))
    }

    @Test
    fun `an empty trail is stated instead of left blank`() {
        assertTrue(report().toText(zone).contains("(none recorded)"))
    }

    @Test
    fun `a bluetooth address an email and coordinates never reach the report`() {
        val text =
            report(
                errorMessage = "lat/lng: (40.4168, -3.7038) device AA:BB:CC:DD:EE:FF wrote me@example.com",
                stackTrace = "java.lang.RuntimeException: Location[gps 40.416775,-3.703790 hAcc=5]",
            ).toText(zone)

        assertFalse(text.contains("40.416"))
        assertFalse(text.contains("-3.703"))
        assertFalse(text.contains("AA:BB"))
        assertFalse(text.contains("me@example.com"))
        assertTrue(text.contains("<bluetooth-address>"))
        assertTrue(text.contains("<location>"))
        assertTrue(text.contains("<email>"))
    }

    @Test
    fun `a labelled coordinate is redacted too`() {
        val text = report(errorMessage = "latitude=40.4, longitude=-3.7").toText(zone)

        assertFalse(text.contains("40.4"))
        assertFalse(text.contains("-3.7"))
        assertTrue(text.contains("latitude=<number>"))
    }

    @Test
    fun `a huge stack trace is cut instead of sent whole`() {
        val text = report(stackTrace = "x".repeat(DiagnosticReport.MAX_CHARS * 2)).toText(zone)

        assertTrue(text.endsWith("[report truncated]"))
        assertTrue(text.length <= DiagnosticReport.MAX_CHARS + "[report truncated]".length + 1)
    }
}
