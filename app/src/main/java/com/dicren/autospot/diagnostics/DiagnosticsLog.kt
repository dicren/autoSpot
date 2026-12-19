package com.dicren.autospot.diagnostics

import java.io.File
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter

/**
 * Persistent, bounded log of diagnostic events.
 *
 * Unlike [DiagnosticsTrail], this log survives process death and restarts, so a failure can still
 * be explained days later or after the app was updated. It lives in the private diagnostics
 * directory (outside the backup rules for the same reason as the pending report: it describes one
 * install) and keeps only the newest lines so it cannot grow without bound.
 *
 * Every entry is a timestamp plus a label from the closed [DiagnosticEvent] set (or a fixed line
 * written by [FileCrashReporter] for a failure/crash). No caller can pass user data into it.
 */
class DiagnosticsLog(
    private val directory: File,
    private val now: () -> Long = System::currentTimeMillis,
    private val maxBytes: Long = DEFAULT_MAX_BYTES,
) {
    private val lock = Any()
    private val file = File(directory, FILE_NAME)

    fun append(event: DiagnosticEvent) = append(now(), event.label)

    fun append(label: String) = append(now(), label)

    internal fun append(
        timestampMillis: Long,
        label: String,
    ) {
        val line = lineFor(TrailEntry(timestampMillis, sanitize(label)))
        synchronized(lock) {
            runCatching {
                directory.mkdirs()
                if (file.length() + line.toByteArray(Charsets.UTF_8).size > maxBytes) trimLocked()
                file.appendText(line)
            }
        }
    }

    /** Newest entries last, capped to [maxEntries] when requested. */
    fun snapshot(maxEntries: Int = Int.MAX_VALUE): List<TrailEntry> =
        synchronized(lock) {
            runCatching { readLocked().takeLast(maxEntries) }.getOrDefault(emptyList())
        }

    fun text(zone: ZoneId = ZoneId.systemDefault()): String = format(snapshot(), zone)

    /** Clears the log; only tests need this, the app keeps the history for the next report. */
    internal fun clear() {
        synchronized(lock) {
            runCatching { file.delete() }
        }
    }

    private fun readLocked(): List<TrailEntry> {
        if (!file.isFile) return emptyList()
        return file.readLines(Charsets.UTF_8).mapNotNull { line ->
            val separator = line.indexOf(ENTRY_SEPARATOR)
            if (separator <= 0) return@mapNotNull null
            val timestamp = line.substring(0, separator).toLongOrNull() ?: return@mapNotNull null
            TrailEntry(timestamp, line.substring(separator + ENTRY_SEPARATOR.length))
        }
    }

    /** Rewrites the log with its newest half, aligned to complete lines. */
    private fun trimLocked() {
        val entries = readLocked()
        val kept = ArrayDeque<TrailEntry>()
        var bytes = 0L
        for (entry in entries.asReversed()) {
            val size = lineFor(entry).toByteArray(Charsets.UTF_8).size
            if (kept.isNotEmpty() && bytes + size > maxBytes / 2) break
            kept.addFirst(entry)
            bytes += size
        }
        val text = kept.joinToString("") { lineFor(it) }
        val temporary = File(directory, "$FILE_NAME.tmp")
        temporary.writeText(text, Charsets.UTF_8)
        if (!temporary.renameTo(file)) {
            file.writeText(text, Charsets.UTF_8)
            temporary.delete()
        }
    }

    private fun sanitize(label: String): String = label.replace('\n', ' ').replace('\r', ' ').trim()

    private fun lineFor(entry: TrailEntry): String = "${entry.timestampMillis}$ENTRY_SEPARATOR${entry.label}\n"

    companion object {
        const val FILE_NAME = "events.log"

        /**
         * Enough for weeks of normal use (a save is a handful of lines) without turning the
         * private storage into a log archive. On overflow the newest half is kept.
         */
        const val DEFAULT_MAX_BYTES = 256L * 1024L

        private const val ENTRY_SEPARATOR = "  "

        private val FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss.SSS XXX")

        /** Human-readable text for the viewer, a report or a support email. */
        fun format(
            entries: List<TrailEntry>,
            zone: ZoneId,
        ): String =
            entries.joinToString("\n") { entry ->
                val time = FORMATTER.format(Instant.ofEpochMilli(entry.timestampMillis).atZone(zone))
                "$time  ${entry.label}"
            }
    }
}
