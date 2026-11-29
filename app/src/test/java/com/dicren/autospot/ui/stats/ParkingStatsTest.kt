package com.dicren.autospot.ui.stats

import com.dicren.autospot.data.ParkingDayCountEntity
import com.dicren.autospot.data.ParkingLocationEntity
import com.dicren.autospot.data.ParkingSlotCountEntity
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDate
import java.time.YearMonth

class ParkingStatsTest {
    private val now = LocalDate.of(2026, 11, 25)

    private fun day(
        date: LocalDate,
        count: Int,
        vehicleId: Long = 1,
    ) = ParkingDayCountEntity(vehicleId = vehicleId, epochDay = date.toEpochDay(), count = count)

    private fun slot(
        weekday: Int,
        hour: Int,
        count: Int,
        vehicleId: Long = 1,
    ) = ParkingSlotCountEntity(vehicleId = vehicleId, weekday = weekday, hour = hour, count = count)

    private fun spot(
        id: Long,
        latitude: Double = 42.0,
        longitude: Double = -5.0,
        timestamp: Long = 0,
        street: String? = null,
        locality: String? = null,
        vehicleId: Long = 1,
    ) = ParkingLocationEntity(
        id = id,
        vehicleId = vehicleId,
        latitude = latitude,
        longitude = longitude,
        timestamp = timestamp,
        street = street,
        locality = locality,
        addressResolved = street != null,
    )

    private fun stats(
        locations: List<ParkingLocationEntity> = emptyList(),
        days: List<ParkingDayCountEntity> = emptyList(),
        slots: List<ParkingSlotCountEntity> = emptyList(),
    ) = ParkingStats(locations, days, slots, now)

    @Test
    fun `totals come from the counters so pruned spots still count`() {
        val stats =
            stats(
                days =
                    listOf(
                        day(now, 2),
                        day(now.minusDays(3), 1),
                        day(LocalDate.of(2026, 11, 1), 4),
                        day(LocalDate.of(2026, 10, 15), 3),
                    ),
            )

        assertEquals(10, stats.totalSaved)
        assertEquals(4, stats.activeDays)
        assertEquals(2, stats.savedToday)
        assertEquals(3, stats.savedLastSevenDays)
        assertEquals(7, stats.savedThisMonth)
        assertEquals(LocalDate.of(2026, 10, 15), stats.firstDay)
        assertEquals(now, stats.lastDay)
        // 42 days of history is six weeks, and the ten spots fall in them.
        assertEquals(10 / 6.0, stats.savedPerWeek, 0.001)
    }

    @Test
    fun `the monthly trend ends with the current month and keeps empty months`() {
        val stats =
            stats(
                days =
                    listOf(
                        day(YearMonth.of(2026, 11).atDay(2), 3),
                        day(YearMonth.of(2026, 10).atDay(9), 5),
                        day(YearMonth.of(2025, 12).atDay(24), 1),
                        // Older than the twelve-month window: counted in the total, not drawn.
                        day(YearMonth.of(2024, 1).atDay(2), 7),
                    ),
            )

        assertEquals(12, stats.months.size)
        assertEquals(YearMonth.of(2025, 12), stats.months.first().month)
        assertEquals(YearMonth.of(2026, 11), stats.months.last().month)
        assertEquals(3, stats.months.last().count)
        assertEquals(5, stats.months[10].count)
        assertEquals(0, stats.months[6].count)
        assertEquals(16, stats.totalSaved)
    }

    @Test
    fun `the streak counts consecutive days only`() {
        val stats =
            stats(
                days =
                    listOf(
                        day(now.minusDays(4), 1),
                        day(now.minusDays(3), 2),
                        day(now.minusDays(2), 1),
                        day(now, 1),
                    ),
            )

        assertEquals(3, stats.longestStreakDays)
    }

    @Test
    fun `hours, weekdays and the heatmap are summed from the same slots`() {
        val stats =
            stats(
                slots =
                    listOf(
                        slot(weekday = 3, hour = 18, count = 2),
                        slot(weekday = 3, hour = 7, count = 1),
                        slot(weekday = 7, hour = 18, count = 3),
                    ),
            )

        assertEquals(5, stats.hours[18])
        assertEquals(1, stats.hours[7])
        assertEquals(3, stats.weekdays[2])
        assertEquals(3, stats.weekdays[6])
        assertEquals(2, stats.heatmap[2][18])
        assertEquals(3, stats.heatmap[6][18])
        assertEquals(0, stats.heatmap[0][0])
        assertEquals(DayParts(morning = 1, afternoon = 0, evening = 5, night = 0), stats.dayParts)
    }

    @Test
    fun `places are ranked, trimmed and counted per street and town`() {
        val stats =
            stats(
                locations =
                    listOf(
                        spot(1, street = "Calle Mayor 12", locality = "Getafe"),
                        spot(2, street = "Calle Mayor 14", locality = "Getafe"),
                        spot(3, street = "Calle Mayor 16", locality = "Getafe"),
                        spot(4, street = "Avenida Sol 3", locality = "Getafe"),
                        spot(5, street = "Avenida Sol 5", locality = "Getafe"),
                        spot(6, street = "Rúa Vella 1", locality = "Santiago"),
                        spot(7),
                    ),
            )

        assertEquals(3, stats.topPlaces.size)
        // Numbers 12, 14 and 16 of the same street are one place.
        assertEquals(PlaceCount("Calle Mayor", "Getafe", 3), stats.topPlaces[0])
        assertEquals(PlaceCount("Avenida Sol", "Getafe", 2), stats.topPlaces[1])
        assertEquals(2, stats.towns)
        assertEquals(listOf("Getafe", "Santiago"), stats.topTowns.map { it.name })
        assertEquals(5, stats.topTowns.first().count)
        assertEquals(1, stats.spotsWithoutAddress)
    }

    @Test
    fun `a house number is stripped from the street but a numbered name survives`() {
        assertEquals("Calle Isaac Peral", streetName("Calle Isaac Peral 14"))
        assertEquals("Avenida de Antibióticos", streetName("Avenida de Antibióticos 79D"))
        assertEquals("Avenida los Peregrinos", streetName("Avenida los Peregrinos 8-10"))
        assertEquals("Calle Mayor", streetName("Calle Mayor, 12 bis"))
        assertEquals("Calle Mayor", streetName("Calle Mayor s/n"))
        assertEquals("Calle 8", streetName("Calle 8"))
        assertEquals("Avenida 28 de Junio", streetName("Avenida 28 de Junio"))
        assertEquals("Calle Mayor", streetName("Calle Mayor"))
    }

    @Test
    fun `only five streets are listed`() {
        val locations =
            (1..8).flatMap { street ->
                List(8 - street) { index -> spot(street * 10L + index, street = "Calle $street") }
            }
        val stats = stats(locations = locations)

        assertEquals(5, stats.topPlaces.size)
        assertEquals("Calle 1", stats.topPlaces.first().street)
    }

    @Test
    fun `spots within three hundred meters of each other are the same place`() {
        val stats =
            stats(
                locations =
                    listOf(
                        spot(1, latitude = 42.0000, longitude = -5.0000, street = "Calle Mayor 12"),
                        spot(2, latitude = 42.0001, longitude = -5.0001),
                        spot(3, latitude = 42.0002, longitude = -5.0002),
                        spot(4, latitude = 42.0100, longitude = -5.0100),
                    ),
            )

        assertEquals(3, stats.repeatedSpot?.count)
        assertEquals(3, stats.repeatedSpots)
        assertEquals("Calle Mayor", stats.repeatedSpot?.street)
        assertEquals(2, stats.distinctPlaces)
        assertEquals(0.75, stats.repeatRate, 0.001)
    }

    @Test
    fun `the repeated area is labeled with its dominant street, not a portal`() {
        val stats =
            stats(
                locations =
                    listOf(
                        spot(1, latitude = 42.0000, street = "Calle Isaac Peral 14", locality = "León"),
                        spot(2, latitude = 42.0005, street = "Calle Isaac Peral 16", locality = "León"),
                        spot(3, latitude = 42.0009, street = "Calle la Concordia 3", locality = "León"),
                    ),
            )

        // All three are one 300 m area; the label is the street that holds most of it.
        assertEquals(3, stats.repeatedSpot?.count)
        assertEquals("Calle Isaac Peral", stats.repeatedSpot?.street)
        // The street itself only holds two of the three spots of the area.
        assertEquals(2, stats.topPlaces.first { it.street == "Calle Isaac Peral" }.count)
    }

    @Test
    fun `the place radius is three hundred meters`() {
        // 0.002 degrees of latitude are ~222 m; 0.003 are ~334 m.
        val near =
            stats(
                locations = listOf(spot(1, latitude = 42.0), spot(2, latitude = 42.002)),
            )
        val far =
            stats(
                locations = listOf(spot(1, latitude = 42.0), spot(2, latitude = 42.003)),
            )

        assertEquals(1, near.distinctPlaces)
        assertEquals(2, far.distinctPlaces)
        assertEquals(1.0, near.repeatRate, 0.001)
        assertEquals(0.0, far.repeatRate, 0.001)
    }

    @Test
    fun `the farthest spot is measured from the center of the history`() {
        val stats =
            stats(
                locations =
                    listOf(
                        spot(1, latitude = 40.4168, longitude = -3.7038, street = "Gran Vía", locality = "Madrid"),
                        spot(2, latitude = 40.4169, longitude = -3.7039, street = "Gran Vía", locality = "Madrid"),
                        spot(3, latitude = 41.3874, longitude = 2.1686, street = "La Rambla", locality = "Barcelona"),
                    ),
            )

        val farthest = stats.farthestSpot
        assertEquals("Barcelona", farthest?.locality)
        assertEquals("La Rambla", farthest?.street)
        assertTrue((farthest?.distanceMeters ?: 0.0) > 300_000)
        assertTrue((farthest?.distanceMeters ?: 0.0) < 600_000)
    }

    @Test
    fun `per vehicle totals come from the counters and the retained rows`() {
        val stats =
            stats(
                locations = listOf(spot(1, vehicleId = 1), spot(2, vehicleId = 2), spot(3, vehicleId = 2)),
                days = listOf(day(now, 9, vehicleId = 1), day(now.minusDays(1), 4, vehicleId = 2)),
            )

        assertEquals(listOf(1L, 2L), stats.perVehicle.map { it.vehicleId })
        assertEquals(9, stats.perVehicle[0].total)
        assertEquals(1, stats.perVehicle[0].retained)
        assertEquals(4, stats.perVehicle[1].total)
        assertEquals(2, stats.perVehicle[1].retained)
    }

    @Test
    fun `a large history is grouped by place without comparing every pair`() {
        // Two thousand spots at home and two thousand at work, five kilometres apart.
        val locations =
            buildList {
                repeat(2_000) { index ->
                    add(
                        spot(
                            id = index.toLong(),
                            latitude = 42.0 + (index % 10) * 0.00001,
                            longitude = -5.0 + (index % 10) * 0.00001,
                            street = "Casa",
                        ),
                    )
                }
                repeat(2_000) { index ->
                    add(
                        spot(
                            id = 10_000L + index,
                            latitude = 42.05 + (index % 10) * 0.00001,
                            longitude = -5.05,
                            street = "Trabajo",
                        ),
                    )
                }
            }

        val stats = stats(locations = locations)

        assertEquals(2_000, stats.repeatedSpot?.count)
        assertEquals(4_000, stats.repeatedSpots)
        assertEquals(2, stats.distinctPlaces)
        assertEquals(1.0, stats.repeatRate, 0.001)
    }

    @Test
    fun `an install with no spots is empty and has no places`() {
        val stats = stats()

        assertTrue(stats.isEmpty)
        assertEquals(0, stats.totalSaved)
        assertEquals(0, stats.activeDays)
        assertNull(stats.firstDay)
        assertNull(stats.repeatedSpot)
        assertEquals(0.0, stats.savedPerWeek, 0.0)
    }

    @Test
    fun `a history cleared of spots still reports its all-time counters`() {
        val stats = stats(days = listOf(day(now.minusDays(30), 12)))

        assertEquals(12, stats.totalSaved)
        assertTrue(stats.topPlaces.isEmpty())
    }
}
