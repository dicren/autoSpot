package com.dicren.autospot.diagnostics

import android.content.Context
import androidx.test.core.app.ApplicationProvider
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import java.io.File

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class FileCrashReporterTest {
    private val context: Context = ApplicationProvider.getApplicationContext()
    private val diagnosticsDir = File(context.filesDir, "diagnostics")
    private lateinit var reporter: FileCrashReporter

    @Before
    fun setUp() {
        diagnosticsDir.deleteRecursively()
        reporter =
            FileCrashReporter(
                context = context,
                ioDispatcher = Dispatchers.Unconfined,
                environment = environment,
                now = { 1_700_000_000_000 },
            )
        runBlocking { reporter.discard() }
    }

    @After
    fun tearDown() {
        runBlocking { reporter.discard() }
        diagnosticsDir.deleteRecursively()
    }

    private val environment =
        DiagnosticsEnvironment(
            appVersionName = "1.1",
            appVersionCode = 2,
            androidRelease = "16",
            sdkInt = 36,
            manufacturer = "Google",
            model = "Pixel 7 Pro",
            languageTag = "en-US",
        )

    private fun newReporter(now: Long = 1_700_000_000_000): FileCrashReporter =
        FileCrashReporter(
            context = context,
            ioDispatcher = Dispatchers.Unconfined,
            environment = environment,
            now = { now },
        )

    @Test
    fun `a crash is offered on the next launch and survives until it is handled`() =
        runBlocking {
            reporter.capture("main", IllegalStateException("boom"), fatal = true)

            val report = reporter.pendingReport()

            assertNotNull(report)
            assertTrue(report!!.contains("Kind: crash"))
            assertTrue(report.contains("java.lang.IllegalStateException"))
            assertTrue(report.contains("boom"))
            // Still there on a second read: the dialog may be recomposed before the user decides.
            assertNotNull(reporter.pendingReport())

            reporter.discard()
            assertNull(reporter.pendingReport())
        }

    @Test
    fun `a handled error never replaces a crash the user has not seen`() =
        runBlocking {
            reporter.capture("main", RuntimeException("the crash"), fatal = true)
            reporter.capture(
                "main",
                RuntimeException("the handled error"),
                fatal = false,
                origin = "save-location",
            )

            val report = reporter.pendingReport()!!

            assertTrue(report.contains("the crash"))
            assertFalse(report.contains("the handled error"))
            assertTrue(report.contains("Kind: crash"))
        }

    @Test
    fun `a handled error is stored when there is nothing pending`() =
        runBlocking {
            reporter.capture(
                "worker",
                IllegalStateException("boom"),
                fatal = false,
                origin = "save-location",
            )

            val report = reporter.pendingReport()!!

            assertTrue(report.contains("Kind: handled error"))
            assertTrue(report.contains("Where: save-location"))
            assertTrue(report.contains("Thread: worker"))
        }

    @Test
    fun `events are persisted and survive a new reporter instance`() =
        runBlocking {
            reporter.event(DiagnosticEvent.SAVE_STARTED)
            reporter.event(DiagnosticEvent.FIX_LAST_USED)

            val log = newReporter().diagnosticLog()

            assertTrue(log.contains("save started"))
            assertTrue(log.contains("saved from last known location"))
        }

    @Test
    fun `a report includes events logged by a previous process`() =
        runBlocking {
            reporter.event(DiagnosticEvent.DISCONNECTION_DETECTED)

            val next = newReporter()
            next.capture("main", IllegalStateException("boom"), fatal = true)
            val report = next.pendingReport()!!

            assertTrue(report.contains("car Bluetooth disconnected"))
        }

    @Test
    fun `a handled error is logged even when an unseen crash keeps the pending report`() =
        runBlocking {
            reporter.capture("main", RuntimeException("the crash"), fatal = true)
            reporter.capture(
                "worker",
                RuntimeException("the handled error"),
                fatal = false,
                origin = "save-location",
            )

            val log = reporter.diagnosticLog()

            assertTrue(log.contains("crash: java.lang.RuntimeException"))
            assertTrue(log.contains("failure (save-location): java.lang.RuntimeException"))
            assertFalse(reporter.pendingReport()!!.contains("the handled error"))
        }

    @Test
    fun `discarding the report keeps the persistent log`() =
        runBlocking {
            reporter.event(DiagnosticEvent.SAVE_NO_FIX)
            reporter.capture("main", IllegalStateException("boom"), fatal = true)

            reporter.discard()

            assertNull(reporter.pendingReport())
            assertTrue(reporter.diagnosticLog().contains("save skipped: no usable location fix"))
        }

    @Test
    fun `the installed handler still calls the previous one`() =
        runBlocking {
            val previous = RecordingHandler()
            val original = Thread.getDefaultUncaughtExceptionHandler()
            Thread.setDefaultUncaughtExceptionHandler(previous)
            try {
                reporter.install()

                val installed = Thread.getDefaultUncaughtExceptionHandler()!!
                installed.uncaughtException(Thread.currentThread(), IllegalStateException("chained"))

                // The system, and Play Console's own crash collection, must keep seeing the error.
                assertTrue(previous.called)
                assertTrue(reporter.pendingReport()!!.contains("chained"))
            } finally {
                Thread.setDefaultUncaughtExceptionHandler(original)
            }
        }

    private class RecordingHandler : Thread.UncaughtExceptionHandler {
        var called = false

        override fun uncaughtException(
            thread: Thread,
            throwable: Throwable,
        ) {
            called = true
        }
    }
}
