package com.dicren.autospot

import android.Manifest
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.dicren.autospot.di.AppContainer
import com.dicren.autospot.ui.OnboardingScreen
import com.dicren.autospot.ui.diagnostics.DiagnosticLogDialog
import com.dicren.autospot.ui.diagnostics.DiagnosticReportDialog
import com.dicren.autospot.ui.parking.ParkingScreen
import com.dicren.autospot.ui.theme.AutoSpotTheme
import com.dicren.autospot.util.Permissions
import com.dicren.autospot.util.ReportDelivery
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {
    private val diagnosticLogRequested = mutableStateOf(false)

    // Background location is requested later, from ParkingScreen, after explaining why it is
    // needed: Android 11+ sends the user to a settings screen for that permission.
    private val permissionRequest =
        registerForActivityResult(
            ActivityResultContracts.RequestMultiplePermissions(),
        ) { _ ->
            // The parking screen refreshes its own flags when it resumes.
        }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        // Only a fresh launch consumes the notification extra: a rotation after closing the log
        // must not reopen it.
        if (savedInstanceState == null) consumeDiagnosticLogExtra(intent)

        val container = (application as AutoSpotApp).container

        setContent {
            AutoSpotTheme {
                AutoSpotRoot(
                    container = container,
                    onRequestPermissions = ::requestPermissions,
                    showDiagnosticLog = diagnosticLogRequested.value,
                    onDismissDiagnosticLog = { diagnosticLogRequested.value = false },
                )
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        consumeDiagnosticLogExtra(intent)
    }

    private fun consumeDiagnosticLogExtra(intent: Intent?) {
        if (intent?.getBooleanExtra(EXTRA_OPEN_DIAGNOSTIC_LOG, false) != true) return
        diagnosticLogRequested.value = true
        // Clear it so a rotation does not reopen a log the user already closed.
        intent.removeExtra(EXTRA_OPEN_DIAGNOSTIC_LOG)
    }

    companion object {
        const val EXTRA_OPEN_DIAGNOSTIC_LOG = "com.dicren.autospot.extra.OPEN_DIAGNOSTIC_LOG"
    }

    private fun requestPermissions() {
        val missing = missingPermissions(this)
        if (missing.isNotEmpty()) {
            permissionRequest.launch(missing)
        }
    }
}

/**
 * The onboarding/permission gate, extracted from the activity so it can be tested without an
 * instrumented activity launch.
 */
@Composable
internal fun AutoSpotRoot(
    container: AppContainer,
    showDiagnosticLog: Boolean = false,
    onDismissDiagnosticLog: () -> Unit = {},
    onRequestPermissions: () -> Unit,
) {
    // null means "not read yet": show neither the map nor onboarding until DataStore answers,
    // instead of flashing the wrong screen on first launch.
    val onboardingCompleted by container.settingsRepository.isOnboardingCompleted
        .collectAsStateWithLifecycle(initialValue = null)
    val coroutineScope = rememberCoroutineScope()
    val context = LocalContext.current
    // Read through the Compose API so a language change updates the dialog without recreating it.
    val reportSubject = stringResource(R.string.diagnostic_report_subject)
    var permissionsRequested by rememberSaveable { mutableStateOf(false) }

    // A report left by the previous run. Reading it is file IO, so the reporter does it on its
    // own dispatcher and this only keeps the result.
    var pendingReport by remember(container) { mutableStateOf<String?>(null) }
    LaunchedEffect(container) {
        pendingReport = container.crashReporter.pendingReport()
    }

    var diagnosticLog by remember(container) { mutableStateOf("") }
    LaunchedEffect(showDiagnosticLog, container) {
        if (showDiagnosticLog) {
            diagnosticLog = container.crashReporter.diagnosticLog()
        } else {
            diagnosticLog = ""
        }
    }

    // Sending or copying is the end of the report either way: the user has seen it, and keeping
    // it on disk would make the app ask again on every launch.
    val forgetReport: () -> Unit = {
        pendingReport = null
        coroutineScope.launch { container.crashReporter.discard() }
    }

    // Ask only once the user knows what the app does. The former launch-time request showed a
    // system dialog before the first onboarding page.
    LaunchedEffect(onboardingCompleted) {
        if (onboardingCompleted == true && !permissionsRequested) {
            permissionsRequested = true
            onRequestPermissions()
        }
    }

    Box(modifier = Modifier.fillMaxSize()) {
        when (onboardingCompleted) {
            null -> {
                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = MaterialTheme.colorScheme.background,
                ) {}
            }

            true -> {
                ParkingScreen(modifier = Modifier.fillMaxSize())
            }

            false -> {
                OnboardingScreen(
                    onFinish = {
                        coroutineScope.launch {
                            container.settingsRepository.setOnboardingCompleted()
                        }
                    },
                    modifier = Modifier.fillMaxSize(),
                )
            }
        }

        // Offered over whichever screen is showing: a crash during onboarding is still a crash.
        when {
            pendingReport != null -> {
                val report = pendingReport!!
                DiagnosticReportDialog(
                    report = report,
                    onSend = {
                        val started =
                            ReportDelivery.startEmail(reportSubject, report) { context.startActivity(it) }
                        if (!started) {
                            ReportDelivery.copy(context, report)
                            Toast
                                .makeText(
                                    context,
                                    R.string.diagnostic_report_share_failed,
                                    Toast.LENGTH_LONG,
                                ).show()
                        }
                        forgetReport()
                    },
                    onCopy = {
                        ReportDelivery.copy(context, report)
                        Toast
                            .makeText(context, R.string.diagnostic_report_copied, Toast.LENGTH_SHORT)
                            .show()
                        forgetReport()
                    },
                    onDiscard = forgetReport,
                )
            }

            showDiagnosticLog -> {
                DiagnosticLogDialog(
                    log = diagnosticLog,
                    onCopy = {
                        ReportDelivery.copy(context, diagnosticLog)
                        Toast
                            .makeText(context, R.string.diagnostic_log_copied, Toast.LENGTH_SHORT)
                            .show()
                    },
                    onClose = onDismissDiagnosticLog,
                )
            }
        }
    }
}

/** The runtime permissions the app still needs before it can monitor Bluetooth. */
internal fun missingPermissions(context: Context): Array<String> =
    buildList {
        if (!Permissions.hasLocation(context)) {
            add(Manifest.permission.ACCESS_FINE_LOCATION)
            add(Manifest.permission.ACCESS_COARSE_LOCATION)
        }
        if (!Permissions.hasBluetoothConnect(context)) {
            add(Manifest.permission.BLUETOOTH_CONNECT)
        }
    }.toTypedArray()
