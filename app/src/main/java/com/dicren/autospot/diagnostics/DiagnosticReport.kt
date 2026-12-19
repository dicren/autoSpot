package com.dicren.autospot.diagnostics

import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter

/**
 * One error, ready to be shown to the user and mailed by them.
 *
 * The text is the whole product here: the app never uploads it, so what [toText] returns must be
 * both useful (type, message, stack trace, versions, device, last actions) and safe to hand over
 * (nothing about the user's location, vehicles or history). [ReportScrubber] enforces the second
 * part even for messages the app does not control.
 */
data class DiagnosticReport(
    /** True for an uncaught exception, false for a handled one. */
    val fatal: Boolean,
    val occurredAtMillis: Long,
    val threadName: String,
    val environment: DiagnosticsEnvironment,
    val errorType: String,
    val errorMessage: String?,
    val stackTrace: String,
    val trail: List<TrailEntry>,
    /** The app area that caught a handled error; null for a crash. */
    val origin: String? = null,
) {
    fun toText(zone: ZoneId = ZoneId.systemDefault()): String {
        val text =
            buildString {
                appendLine("AutoSpot diagnostic report")
                appendLine("==========================")
                appendLine("Kind: ${if (fatal) "crash (uncaught exception)" else "handled error"}")
                if (origin != null) appendLine("Where: $origin")
                appendLine("When: ${TIMESTAMP_FORMAT.format(Instant.ofEpochMilli(occurredAtMillis).atZone(zone))}")
                appendLine("App: ${environment.appVersionName} (${environment.appVersionCode})")
                appendLine("Android: ${environment.androidRelease} (API ${environment.sdkInt})")
                appendLine("Device: ${environment.deviceLabel}")
                appendLine("Language: ${environment.languageTag}")
                appendLine("Thread: $threadName")
                appendLine()
                appendLine("Error: $errorType")
                if (!errorMessage.isNullOrBlank()) appendLine("Message: $errorMessage")
                appendLine()
                appendLine("Recent app events")
                appendLine("-----------------")
                if (trail.isEmpty()) {
                    appendLine("(none recorded)")
                } else {
                    trail.forEach { entry ->
                        val time = TIME_FORMAT.format(Instant.ofEpochMilli(entry.timestampMillis).atZone(zone))
                        appendLine("$time  ${entry.label}")
                    }
                }
                appendLine()
                appendLine("Stack trace")
                appendLine("-----------")
                appendLine(stackTrace.trimEnd())
            }
        val scrubbed = ReportScrubber.scrub(text)
        return if (scrubbed.length <= MAX_CHARS) scrubbed else scrubbed.take(MAX_CHARS) + "\n[report truncated]"
    }

    companion object {
        /**
         * A report is mailed by hand, so it has to stay readable and small. A pathological stack
         * trace is cut instead of turning into a 5 MB email.
         */
        const val MAX_CHARS = 24_000

        private val TIMESTAMP_FORMAT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss z")

        // The trail can span days now that it comes from the persistent log.
        private val TIME_FORMAT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")
    }
}

/**
 * Removes what a stack trace or an exception message could carry about the user.
 *
 * The app writes its own messages without coordinates or Bluetooth addresses, but a framework
 * exception can embed either one (a `Location` dump, a `SQLite` message with a MAC address, an
 * email typed into a field). Redacting here means a new call site cannot quietly break the
 * promise the dialog makes.
 */
internal object ReportScrubber {
    private val bluetoothAddress = Regex("(?i)\\b(?:[0-9a-f]{2}[:-]){5}[0-9a-f]{2}\\b")
    private val email = Regex("\\b[\\w.+-]+@[\\w-]+(?:\\.[\\w-]+)+\\b")
    private val locationPair =
        Regex(
            "(?i)(?:lat/lng|latlng|latitude/longitude|location)\\s*[:=]?\\s*\\(?\\s*-?\\d+(?:\\.\\d+)?\\s*,\\s*-?\\d+(?:\\.\\d+)?\\s*\\)?",
        )
    private val bareCoordinates = Regex("-?\\d{1,3}\\.\\d{4,}\\s*,\\s*-?\\d{1,3}\\.\\d{4,}")
    private val labelledNumber =
        Regex(
            "(?i)\\b(lat|lon|lng|latitude|longitude|accuracy|speed|bearing)\\s*[=:]\\s*-?\\d+(?:\\.\\d+)?",
        )
    private val preciseDecimal = Regex("-?\\d{1,3}\\.\\d{5,}")

    fun scrub(text: String): String =
        text
            .replace(bluetoothAddress, "<bluetooth-address>")
            .replace(email, "<email>")
            .replace(locationPair, "<location>")
            .replace(bareCoordinates, "<location>")
            .replace(labelledNumber) { match -> "${match.groupValues[1]}=<number>" }
            .replace(preciseDecimal, "<number>")
}
