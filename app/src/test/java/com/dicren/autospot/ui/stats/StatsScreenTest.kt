package com.dicren.autospot.ui.stats

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.hasScrollAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollToNode
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.dicren.autospot.data.ParkingDayCountEntity
import com.dicren.autospot.data.ParkingLocationEntity
import com.dicren.autospot.data.ParkingSlotCountEntity
import com.dicren.autospot.data.VehicleEntity
import com.dicren.autospot.ui.parking.ParkingUiState
import com.dicren.autospot.ui.theme.AutoSpotTheme
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.annotation.Config
import java.time.LocalDate

@RunWith(AndroidJUnit4::class)
@Config(sdk = [34])
class StatsScreenTest {
    @get:Rule
    val composeRule = createComposeRule()

    private val now = LocalDate.of(2026, 11, 25)

    private val vehicle =
        VehicleEntity(
            id = 1,
            name = "My car",
            bluetoothAddress = "AA:BB:CC:DD:EE:01",
            bluetoothName = "Car BT",
            isActive = true,
        )

    private fun state(
        days: List<ParkingDayCountEntity> = emptyList(),
        locations: List<ParkingLocationEntity> = emptyList(),
    ) = ParkingUiState(
        vehicles = listOf(vehicle),
        activeVehicle = vehicle,
        locations = locations,
        allLocations = locations,
        dayCounts = days,
        slotCounts = listOf(ParkingSlotCountEntity(vehicleId = 1, weekday = 3, hour = 18, count = 2)),
        isReady = true,
    )

    /** The statistics are computed off the main thread, so the page shows a spinner first. */
    private fun awaitText(text: String) {
        composeRule.waitUntil(timeoutMillis = 5_000) {
            composeRule.onAllNodesWithText(text).fetchSemanticsNodes().isNotEmpty()
        }
    }

    @Test
    fun `the total comes from the all-time counters, not from the retained spots`() {
        val spot =
            ParkingLocationEntity(
                id = 1,
                vehicleId = 1,
                latitude = 42.0,
                longitude = -5.0,
                timestamp = System.currentTimeMillis(),
                street = "Calle Mayor 12",
                locality = "Getafe",
                addressResolved = true,
            )
        val state =
            state(
                days =
                    listOf(
                        ParkingDayCountEntity(1, now.minusDays(40).toEpochDay(), 1200),
                        ParkingDayCountEntity(1, now.toEpochDay(), 34),
                    ),
                locations = listOf(spot),
            )

        composeRule.setContent {
            AutoSpotTheme { StatsScreen(state = state, onClose = {}, now = now) }
        }

        awaitText("Spots saved")
        composeRule.onNodeWithText("Statistics").assertIsDisplayed()
        composeRule.onNodeWithText("Spots saved").assertIsDisplayed()
        // 1 200 pruned spots plus 34 today: the retained history only holds one of them.
        composeRule.onNodeWithText("1,234").assertIsDisplayed()
        composeRule.onNodeWithText("This month").assertIsDisplayed()
    }

    @Test
    fun `the back button closes the page`() {
        var closed = false

        composeRule.setContent {
            AutoSpotTheme {
                StatsScreen(
                    state = state(days = listOf(ParkingDayCountEntity(1, now.toEpochDay(), 1))),
                    onClose = { closed = true },
                    now = now,
                )
            }
        }

        composeRule.onNodeWithContentDescription("Back").performClick()

        assertTrue(closed)
    }

    @Test
    fun `the towns and the farthest spot are listed`() {
        val madrid =
            ParkingLocationEntity(
                id = 1,
                vehicleId = 1,
                latitude = 40.4168,
                longitude = -3.7038,
                timestamp = System.currentTimeMillis(),
                street = "Gran Vía",
                locality = "Madrid",
                addressResolved = true,
            )
        val barcelona =
            ParkingLocationEntity(
                id = 2,
                vehicleId = 1,
                latitude = 41.3874,
                longitude = 2.1686,
                timestamp = System.currentTimeMillis() - 86_400_000L,
                street = "La Rambla",
                locality = "Barcelona",
                addressResolved = true,
            )
        val state = state(locations = listOf(madrid, madrid.copy(id = 3), barcelona))

        composeRule.setContent {
            AutoSpotTheme { StatsScreen(state = state, onClose = {}, now = now) }
        }

        awaitText("Spots saved")
        composeRule.onNode(hasScrollAction()).performScrollToNode(hasText("Barcelona"))
        composeRule.onNodeWithText("Barcelona").assertIsDisplayed()
        composeRule.onNode(hasScrollAction()).performScrollToNode(hasText("Farthest spot"))
        composeRule.onNodeWithText("Farthest spot").assertIsDisplayed()
    }

    @Test
    fun `an install with no spots explains that there is nothing yet`() {
        composeRule.setContent {
            AutoSpotTheme { StatsScreen(state = state(), onClose = {}, now = now) }
        }

        awaitText(
            "No spots saved yet. Your statistics will appear here once AutoSpot starts saving them.",
        )
        composeRule
            .onNodeWithText(
                "No spots saved yet. Your statistics will appear here once AutoSpot starts saving them.",
            ).assertIsDisplayed()
    }
}
