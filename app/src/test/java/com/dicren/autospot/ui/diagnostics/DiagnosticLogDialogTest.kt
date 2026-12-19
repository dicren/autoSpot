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
class DiagnosticLogDialogTest {
    @get:Rule
    val composeRule = createComposeRule()

    @Test
    fun `the persisted log is shown before it is copied`() {
        val log = "2026-12-18 14:33:18.517 +01:00  save skipped: no usable location fix"
        var copied = false
        var closed = false
        composeRule.setContent {
            AutoSpotTheme {
                DiagnosticLogDialog(
                    log = log,
                    onCopy = { copied = true },
                    onClose = { closed = true },
                )
            }
        }

        composeRule.onNodeWithText("Diagnostic log").assertIsDisplayed()
        composeRule.onNodeWithText(log).assertIsDisplayed()
        composeRule.onNodeWithText("Copy").performClick()
        assertTrue(copied)
        composeRule.onNodeWithText("Close").performClick()
        assertTrue(closed)
    }

    @Test
    fun `an empty log says so instead of showing a blank box`() {
        composeRule.setContent {
            AutoSpotTheme {
                DiagnosticLogDialog(log = "", onCopy = {}, onClose = {})
            }
        }

        composeRule.onNodeWithText("No events recorded yet.").assertIsDisplayed()
    }
}
