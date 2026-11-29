package com.dicren.autospot.diagnostics

/** One recorded [DiagnosticEvent], with the wall clock time it happened at. */
data class TrailEntry(
    val timestampMillis: Long,
    val label: String,
)

/**
 * A small ring buffer of the last app actions.
 *
 * It lives in memory only: it exists to be read by the crash handler at the moment the process
 * dies, so it never reaches the disk (and never reaches a backup) on its own. The report writer
 * takes a snapshot and stores it together with the error.
 */
class DiagnosticsTrail(
    private val capacity: Int = DEFAULT_CAPACITY,
    private val now: () -> Long = System::currentTimeMillis,
) {
    private val entries = ArrayDeque<TrailEntry>()

    fun record(event: DiagnosticEvent) {
        synchronized(entries) {
            if (entries.size == capacity) entries.removeFirst()
            entries.addLast(TrailEntry(now(), event.label))
        }
    }

    fun snapshot(): List<TrailEntry> = synchronized(entries) { entries.toList() }

    companion object {
        /**
         * Enough to see the sequence that led to a failure without turning the report into a
         * log file: a disconnection and a save are four events.
         */
        const val DEFAULT_CAPACITY = 24
    }
}
