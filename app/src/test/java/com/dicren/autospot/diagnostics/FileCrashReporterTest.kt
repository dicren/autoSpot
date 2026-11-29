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

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class FileCrashReporterTest {
    private val context: Context = ApplicationProvider.getApplicationContext()
    private lateinit var reporter: FileCrashReporter

    @Before
    fun setUp() {
        reporter =
            FileCrashReporter(
                context = context,
                ioDispatcher = Dispatchers.Unconfined,
                environment =
                    DiagnosticsEnvironment(
                        appVersionName = "1.1",
                        appVersionCode = 2,
                        androidRelease = "16",
                        sdkInt = 36,
                        manufacturer = "Google",
                        model = "Pixel 7 Pro",
                        languageTag = "en-US",
                    ),
                now = { 1_700_000_000_000 },
            )
        runBlocking { reporter.discard() }
    }

    @After
    fun tearDown() {
        runBlocking { reporter.discard() }
    }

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
