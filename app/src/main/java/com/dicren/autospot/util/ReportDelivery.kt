package com.dicren.autospot.util

import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent

/**
 * Hands a diagnostic report to the user's own email app.
 *
 * There is no server, no upload and no silent path: the report travels as the body of a message
 * the user can read, edit or abandon. The chooser is intentional, too: on a device with several
 * mail accounts the user picks which one leaves.
 */
object ReportDelivery {
    const val SUPPORT_EMAIL = "me@dicren.com"

    /**
     * The launch is injected so the missing-app path can be tested without a device, like
     * [MapsIntents.startNavigation]. Returns false when the system refuses the intent.
     */
    fun startEmail(
        subject: String,
        report: String,
        startActivity: (Intent) -> Unit,
    ): Boolean =
        try {
            val intent =
                Intent(Intent.ACTION_SEND).apply {
                    type = "message/rfc822"
                    putExtra(Intent.EXTRA_EMAIL, arrayOf(SUPPORT_EMAIL))
                    putExtra(Intent.EXTRA_SUBJECT, subject)
                    putExtra(Intent.EXTRA_TEXT, report)
                }
            startActivity(Intent.createChooser(intent, subject))
            true
        } catch (e: ActivityNotFoundException) {
            false
        } catch (e: SecurityException) {
            // A work profile or a disabled mail app can refuse the launch.
            false
        }

    fun copy(
        context: Context,
        report: String,
    ) {
        val clipboard = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        clipboard.setPrimaryClip(ClipData.newPlainText("AutoSpot diagnostic report", report))
    }
}
