package com.dicren.autospot.util

import android.content.ActivityNotFoundException
import android.content.Intent
import androidx.core.content.IntentCompat
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class ReportDeliveryTest {
    @Test
    fun `the report travels as the body of an email to the support address`() {
        var launched: Intent? = null

        val started =
            ReportDelivery.startEmail("AutoSpot diagnostic report", "the report") {
                launched = it
            }

        assertTrue(started)
        val inner =
            IntentCompat.getParcelableExtra(launched!!, Intent.EXTRA_INTENT, Intent::class.java)!!
        assertEquals(Intent.ACTION_SEND, inner.action)
        assertEquals("message/rfc822", inner.type)
        assertEquals(
            listOf(ReportDelivery.SUPPORT_EMAIL),
            inner.getStringArrayExtra(Intent.EXTRA_EMAIL)?.toList(),
        )
        assertEquals("AutoSpot diagnostic report", inner.getStringExtra(Intent.EXTRA_SUBJECT))
        assertEquals("the report", inner.getStringExtra(Intent.EXTRA_TEXT))
    }

    @Test
    fun `a device without a mail app returns false instead of crashing`() {
        val started =
            ReportDelivery.startEmail("subject", "report") {
                throw ActivityNotFoundException("no mail app")
            }

        assertFalse(started)
    }

    @Test
    fun `a work profile that blocks the launch returns false`() {
        val started =
            ReportDelivery.startEmail("subject", "report") {
                throw SecurityException("blocked")
            }

        assertFalse(started)
    }
}
