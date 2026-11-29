package com.dicren.autospot.diagnostics

/**
 * Local, opt-in error reporting.
 *
 * Nothing here talks to the network: a failure is written to the app's private storage and, on
 * the next launch, the screen offers the user the exact text so they can mail it or discard it.
 * That is the only way a report leaves the device.
 */
interface CrashReporter {
    /** Installs the uncaught-exception hook. Idempotent; call it from `Application.onCreate`. */
    fun install()

    /** Records an app action for the next report. Must stay free of user data. */
    fun event(event: DiagnosticEvent)

    /** Remembers an error the app survived, so it can be reported on the next launch. */
    fun recordFailure(
        origin: String,
        error: Throwable,
    )

    /** The report waiting to be offered, already formatted and scrubbed; null when there is none. */
    suspend fun pendingReport(): String?

    /** Deletes the pending report, whether the user sent it or chose not to. */
    suspend fun discard()
}
