package com.dicren.autospot.diagnostics

import android.content.Context
import android.os.Build
import androidx.core.content.pm.PackageInfoCompat
import java.util.Locale

/**
 * The non-personal part of a report: which build failed and on what.
 *
 * It is captured once, when the reporter is installed, so that writing a report from a crash
 * handler does not have to query the package manager while the process is dying.
 */
data class DiagnosticsEnvironment(
    val appVersionName: String,
    val appVersionCode: Long,
    val androidRelease: String,
    val sdkInt: Int,
    val manufacturer: String,
    val model: String,
    val languageTag: String,
) {
    /** "Google Pixel 7 Pro", or "unknown" on builds that report neither. */
    val deviceLabel: String
        get() =
            listOf(manufacturer, model)
                .map { it.trim() }
                .filter { it.isNotEmpty() }
                .joinToString(" ")
                .ifBlank { "unknown" }

    companion object {
        fun from(
            context: Context,
            locale: Locale = Locale.getDefault(),
        ): DiagnosticsEnvironment {
            val packageInfo =
                runCatching {
                    context.packageManager.getPackageInfo(context.packageName, 0)
                }.getOrNull()
            return DiagnosticsEnvironment(
                appVersionName = packageInfo?.versionName?.ifBlank { "unknown" } ?: "unknown",
                appVersionCode = packageInfo?.let { PackageInfoCompat.getLongVersionCode(it) } ?: 0L,
                androidRelease = Build.VERSION.RELEASE?.ifBlank { "unknown" } ?: "unknown",
                sdkInt = Build.VERSION.SDK_INT,
                manufacturer = Build.MANUFACTURER.orEmpty().replaceFirstChar { it.titlecase(Locale.ROOT) },
                model = Build.MODEL.orEmpty(),
                languageTag = locale.toLanguageTag(),
            )
        }
    }
}
