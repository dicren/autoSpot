package com.dicren.autospot

import android.app.Application
import com.dicren.autospot.di.AppContainer
import com.dicren.autospot.di.DefaultAppContainer
import com.dicren.autospot.diagnostics.DiagnosticEvent

class AutoSpotApp : Application() {
    private val defaultContainer: AppContainer by lazy { DefaultAppContainer(this) }

    /** Test seam: services and screens read the container through this getter. */
    internal var containerOverride: AppContainer? = null

    val container: AppContainer
        get() = containerOverride ?: defaultContainer

    override fun onCreate() {
        super.onCreate()
        // Before anything else can fail: a crash during startup is exactly the one the user
        // cannot describe.
        defaultContainer.crashReporter.install()
        defaultContainer.crashReporter.event(DiagnosticEvent.APP_STARTED)
    }
}
