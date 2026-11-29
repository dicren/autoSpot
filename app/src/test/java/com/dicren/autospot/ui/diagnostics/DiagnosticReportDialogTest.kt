package com.dicren.autospot.ui.diagnostics

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.dicren.autospot.ui.theme.AutoSpotTheme
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.annotation.Config

@RunWith(AndroidJUnit4::class)
@Config(sdk = [34])
class DiagnosticReportDialogTest {
    @get:Rule
    val composeRule = createComposeRule()

    private val report =
        """
        AutoSpot diagnostic report
        Kind: crash (uncaught exception)
        App: 1.1 (2)
        Error: java.lang.IllegalStateException
        """.trimIndent()

    @Test
    fun `the exact report is on screen before anything is sent`() {
        composeRule.setContent {
            AutoSpotTheme {
                DiagnosticReportDialog(report = report, onSend = {}, onCopy = {}, onDiscard = {})
            }
        }

        composeRule.onNodeWithText("AutoSpot ran into a problem").assertIsDisplayed()
        composeRule.onNodeWithText(report).assertIsDisplayed()
        composeRule.onNodeWithText("Send report").assertIsDisplayed()
        composeRule.onNodeWithText("Copy").assertIsDisplayed()
        composeRule.onNodeWithText("Don't send").assertIsDisplayed()
    }

    @Test
    fun `sending and discarding are the user's decision`() {
        var sent = false
        var discarded = false
        composeRule.setContent {
            AutoSpotTheme {
                DiagnosticReportDialog(
                    report = report,
                    onSend = { sent = true },
                    onCopy = {},
                    onDiscard = { discarded = true },
                )
            }
        }

        composeRule.onNodeWithText("Don't send").performClick()
        assertTrue(discarded)

        composeRule.onNodeWithText("Send report").performClick()
        assertTrue(sent)
    }
}
