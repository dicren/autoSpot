package com.dicren.autospot.diagnostics

import android.content.Context
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.util.concurrent.atomic.AtomicBoolean
import kotlin.concurrent.thread

/**
 * [CrashReporter] that keeps at most one pending report in the app's private `files/` directory,
 * plus a bounded persistent log of diagnostic events.
 *
 * The directory is deliberately outside the backup rules: an error report and its event log are
 * about one device and one install, so they must not follow the user to a new phone.
 *
 * The handler is installed in `Application.onCreate` and chains to the previous handler instead of
 * replacing it, because the system still has to kill the process and Google Play's own crash
 * collection has to keep seeing the exception.
 */
class FileCrashReporter(
    context: Context,
    private val ioDispatcher: CoroutineDispatcher = Dispatchers.IO,
    private val trail: DiagnosticsTrail = DiagnosticsTrail(),
    private val environment: DiagnosticsEnvironment = DiagnosticsEnvironment.from(context),
    private val now: () -> Long = System::currentTimeMillis,
    private val log: DiagnosticsLog = DiagnosticsLog(File(context.applicationContext.filesDir, DIRECTORY), now),
) : CrashReporter {
    private val appContext = context.applicationContext
    private val directory = File(appContext.filesDir, DIRECTORY)
    private val pendingFile = File(directory, PENDING_FILE)
    private val installed = AtomicBoolean(false)
    private val writeLock = Any()

    override fun install() {
        if (!installed.compareAndSet(false, true)) return
        val previous = Thread.getDefaultUncaughtExceptionHandler()
        Thread.setDefaultUncaughtExceptionHandler { thread, error ->
            try {
                write(thread.name, error, fatal = true, origin = null)
            } catch (_: Throwable) {
                // A reporter that throws while handling a crash would hide the original error.
            } finally {
                // Never swallow the crash: the system handler is what finishes the process.
                previous?.uncaughtException(thread, error)
            }
        }
    }

    override fun event(event: DiagnosticEvent) {
        trail.record(event)
        log.append(now(), event.label)
    }

    override fun recordFailure(
        origin: String,
        error: Throwable,
    ) {
        // Error paths are rare and a caller can be on the main thread, so the file write moves off
        // it. The report is stored for the next launch anyway; there is no caller waiting for it.
        val callerThread = Thread.currentThread().name
        thread(name = "autospot-diagnostics", isDaemon = true) {
            runCatching { write(callerThread, error, fatal = false, origin = origin) }
        }
    }

    override suspend fun pendingReport(): String? =
        withContext(ioDispatcher) {
            runCatching { if (pendingFile.exists()) pendingFile.readText() else null }.getOrNull()
        }

    override suspend fun discard() {
        withContext(ioDispatcher) { pendingFile.delete() }
    }

    override suspend fun diagnosticLog(): String = withContext(ioDispatcher) { log.text() }

    /**
     * Writes the report, without chaining or touching the thread's handler.
     *
     * Exposed to tests so they can exercise the writer without installing a global handler.
     */
    internal fun capture(
        threadName: String,
        error: Throwable,
        fatal: Boolean,
        origin: String? = null,
    ) {
        write(threadName, error, fatal, origin)
    }

    private fun write(
        threadName: String,
        error: Throwable,
        fatal: Boolean,
        origin: String?,
    ) {
        val failureLabel =
            if (fatal) {
                "crash: ${error.javaClass.name}"
            } else {
                "failure (${origin ?: "unknown"}): ${error.javaClass.name}"
            }
        // Log the failure before the early return below: a handled error that does not replace a
        // pending crash must still be visible in the persistent log.
        log.append(now(), failureLabel)

        synchronized(writeLock) {
            // One pending report is the contract. A crash replaces anything older because it is
            // the more valuable one; a handled error never replaces a crash the user has not been
            // offered yet.
            if (!fatal && pendingFile.exists()) return

            // Prefer the persistent log: it includes what the previous process did. Fall back to
            // the in-memory trail when the file could not be written.
            val recentEvents =
                log
                    .snapshot(
                        REPORT_LOG_ENTRIES,
                    ).ifEmpty { trail.snapshot().takeLast(REPORT_LOG_ENTRIES) }
            val report =
                DiagnosticReport(
                    fatal = fatal,
                    occurredAtMillis = now(),
                    threadName = threadName,
                    environment = environment,
                    errorType = error.javaClass.name,
                    errorMessage = error.message,
                    stackTrace = error.stackTraceToString(),
                    trail = recentEvents,
                    origin = origin,
                )
            val text = report.toText()

            directory.mkdirs()
            // Write next to it and rename: a process that dies mid-write must not leave a
            // truncated report that the dialog would offer as complete.
            val temporary = File(directory, "$PENDING_FILE.tmp")
            temporary.writeText(text)
            if (!temporary.renameTo(pendingFile)) {
                pendingFile.writeText(text)
                temporary.delete()
            }
        }
    }

    private companion object {
        const val DIRECTORY = "diagnostics"
        const val PENDING_FILE = "pending-report.txt"
        const val REPORT_LOG_ENTRIES = 80
    }
}
