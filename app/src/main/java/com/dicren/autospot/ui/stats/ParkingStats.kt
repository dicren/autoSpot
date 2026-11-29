package com.dicren.autospot.ui.stats

import com.dicren.autospot.data.ParkingDayCountEntity
import com.dicren.autospot.data.ParkingLocationEntity
import com.dicren.autospot.data.ParkingSlotCountEntity
import java.time.LocalDate
import java.time.YearMonth
import kotlin.math.asin
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.pow
import kotlin.math.sin
import kotlin.math.sqrt

/** One bar of the monthly trend. */
data class MonthCount(
    val month: YearMonth,
    val count: Int,
)

/** A street (and town) with the number of spots that landed there. */
data class PlaceCount(
    val street: String,
    val locality: String?,
    val count: Int,
)

/** A town (municipality) with the number of spots that landed in it. */
data class TownCount(
    val name: String,
    val count: Int,
)

/** The spot farthest from the centre of the history. */
data class FarthestSpot(
    val distanceMeters: Double,
    val street: String?,
    val locality: String?,
)

/** The 300 m area where the car has been parked most often, and how many spots it holds. */
data class RepeatedSpot(
    val count: Int,
    val street: String?,
    val locality: String?,
)

/** One vehicle's share of the history. */
data class VehicleCount(
    val vehicleId: Long,
    /** Every spot ever saved, from the all-time counters. */
    val total: Int,
    /** Spots still in the history, which is what the place figures use. */
    val retained: Int,
)

/** Where in the day the spots fall. */
data class DayParts(
    val morning: Int,
    val afternoon: Int,
    val evening: Int,
    val night: Int,
)

/**
 * Everything the statistics screen draws, computed from two sources that answer different
 * questions:
 *
 * - [dayCounts] and [slotCounts] are the all-time counters that survive the history cap, so the
 *   totals, the trend, the streak and the hour/weekday charts describe the whole life of the app.
 * - [locations] is the retained history, the only place with coordinates and addresses, so the
 *   frequent places and the repeated spot can only look at those rows.
 *
 * The class is deliberately pure: no Android types and an injected [now], so the numbers are
 * testable without a device.
 */
class ParkingStats(
    private val locations: List<ParkingLocationEntity>,
    private val dayCounts: List<ParkingDayCountEntity>,
    private val slotCounts: List<ParkingSlotCountEntity>,
    private val now: LocalDate = LocalDate.now(),
) {
    /** Every spot ever saved, including the ones the history cap already dropped. */
    val totalSaved: Int = dayCounts.sumOf { it.count }

    /** Days with at least one saved spot: a good proxy for "days the car was used". */
    val activeDays: Int = dayCounts.size

    /** Oldest and newest day with a saved spot. */
    val firstDay: LocalDate? = dayCounts.minOfOrNull { it.epochDay }?.let(LocalDate::ofEpochDay)

    val lastDay: LocalDate? = dayCounts.maxOfOrNull { it.epochDay }?.let(LocalDate::ofEpochDay)

    val savedToday: Int = countOn(now)

    /** The last seven days, today included. A rolling window reads better than "this week". */
    val savedLastSevenDays: Int = (0L..6L).sumOf { countOn(now.minusDays(it)) }

    val savedThisMonth: Int = dayCounts.filter { it.month() == YearMonth.from(now) }.sumOf { it.count }

    /**
     * Spots per week over the whole history. A history that spans less than a week still divides by
     * one week, so a brand-new install does not report a meaningless "14 spots per week".
     */
    val savedPerWeek: Double =
        if (dayCounts.isEmpty()) {
            0.0
        } else {
            val span = dayCounts.maxOf { it.epochDay } - dayCounts.minOf { it.epochDay } + 1
            totalSaved / (span / 7.0).coerceAtLeast(1.0)
        }

    /** Longest run of consecutive days with at least one spot. */
    val longestStreakDays: Int = longestStreak(dayCounts.map { it.epochDay })

    /** One bar per month, oldest first, ending with the current month. */
    val months: List<MonthCount> =
        (11 downTo 0).map { offset ->
            val month = YearMonth.from(now).minusMonths(offset.toLong())
            MonthCount(month = month, count = dayCounts.filter { it.month() == month }.sumOf { it.count })
        }

    /** Spots per hour of the local day, index 0 to 23. */
    val hours: List<Int> = List(24) { hour -> slotCounts.filter { it.hour == hour }.sumOf { it.count } }

    /** Spots per weekday in ISO order: index 0 is Monday and index 6 is Sunday. */
    val weekdays: List<Int> = List(7) { index -> slotCounts.filter { it.weekday == index + 1 }.sumOf { it.count } }

    /** The heatmap the screen draws: seven rows (ISO weekday) by twenty-four columns (hour). */
    val heatmap: List<List<Int>> =
        List(7) { row ->
            List(24) { hour ->
                slotCounts
                    .firstOrNull { it.weekday == row + 1 && it.hour == hour }
                    ?.count ?: 0
            }
        }

    val dayParts: DayParts =
        DayParts(
            morning = hours.slice(6..11).sum(),
            afternoon = hours.slice(12..17).sum(),
            evening = hours.slice(18..23).sum(),
            night = hours.slice(0..5).sum(),
        )

    /** The five streets with the most spots, from the retained history. */
    val topPlaces: List<PlaceCount> =
        locations
            .mapNotNull { location ->
                val street = location.street?.trim()?.let(::streetName)
                if (street.isNullOrEmpty()) null else street to location.locality?.trim()
            }.groupingBy { it }
            .eachCount()
            .map { (key, count) -> PlaceCount(street = key.first, locality = key.second, count = count) }
            .sortedWith(compareByDescending<PlaceCount> { it.count }.thenBy { it.street })
            .take(MAX_PLACES)

    /** Distinct towns in the retained history. */
    val towns: Int =
        locations
            .mapNotNull { it.locality?.trim() }
            .filter { it.isNotEmpty() }
            .distinct()
            .size

    /** The five towns with the most spots, from the retained history. */
    val topTowns: List<TownCount> =
        locations
            .mapNotNull { it.locality?.trim() }
            .filter { it.isNotEmpty() }
            .groupingBy { it }
            .eachCount()
            .map { (name, count) -> TownCount(name = name, count = count) }
            .sortedWith(compareByDescending<TownCount> { it.count }.thenBy { it.name })
            .take(MAX_PLACES)

    /**
     * The spot farthest from the centre of gravity of the retained history, with its address so it
     * can be named. With fewer than two spots there is no distance worth showing.
     */
    val farthestSpot: FarthestSpot? =
        if (locations.size < 2) {
            null
        } else {
            val latitude = locations.sumOf { it.latitude } / locations.size
            val longitude = locations.sumOf { it.longitude } / locations.size
            val farthest = locations.maxBy { distanceMeters(latitude, longitude, it.latitude, it.longitude) }
            FarthestSpot(
                distanceMeters = distanceMeters(latitude, longitude, farthest.latitude, farthest.longitude),
                street = farthest.street,
                locality = farthest.locality,
            )
        }

    /** Spots whose address lookup found nothing (or has not finished yet). */
    val spotsWithoutAddress: Int = locations.count { it.street.isNullOrBlank() }

    /**
     * The spots grouped greedily by distance: the newest spot starts a group and every spot within
     * [PLACE_RADIUS_METERS] of it joins. A flat walk would compare every spot with every other
     * one, which at the 50 000-row cap is billions of pairs, so the spots are bucketed into a grid
     * of one cell per radius and each seed only looks at its own cell and the eight around it.
     */
    private val nearbyGroups: List<List<ParkingLocationEntity>> = groupNearby(locations)

    /**
     * The biggest 300 m area, labelled with the street that holds most of its spots. The count is
     * the area's, not that street's: a parallel street within the radius adds spots, which is why
     * this figure can be higher than the same street in [topPlaces]. The UI says so.
     */
    val repeatedSpot: RepeatedSpot? =
        nearbyGroups
            .filter { it.size > 1 }
            .maxByOrNull { it.size }
            ?.let { group ->
                val label =
                    group
                        .mapNotNull { spot ->
                            val street = spot.street?.trim()?.let(::streetName)
                            if (street.isNullOrEmpty()) null else street to spot.locality?.trim()
                        }.groupingBy { it }
                        .eachCount()
                        .maxByOrNull { it.value }
                        ?.key
                RepeatedSpot(
                    count = group.size,
                    street = label?.first,
                    locality = label?.second,
                )
            }

    /** How many spots share their place with at least one other spot. */
    val repeatedSpots: Int = nearbyGroups.filter { it.size > 1 }.sumOf { it.size }

    /** Different places in the retained history, with the same radius as every other grouping. */
    val distinctPlaces: Int = nearbyGroups.size

    /** Share of the retained spots that landed in a place where the car had already parked. */
    val repeatRate: Double =
        if (locations.isEmpty()) 0.0 else repeatedSpots.toDouble() / locations.size

    /** All-time and retained totals per vehicle, biggest first. */
    val perVehicle: List<VehicleCount> =
        (dayCounts.map { it.vehicleId } + locations.map { it.vehicleId })
            .distinct()
            .map { id ->
                VehicleCount(
                    vehicleId = id,
                    total = dayCounts.filter { it.vehicleId == id }.sumOf { it.count },
                    retained = locations.count { it.vehicleId == id },
                )
            }.sortedByDescending { it.total }

    /** True when there is nothing to draw: no counter and no retained spot. */
    val isEmpty: Boolean get() = totalSaved == 0 && locations.isEmpty()

    private fun countOn(day: LocalDate): Int = dayCounts.filter { it.epochDay == day.toEpochDay() }.sumOf { it.count }

    private fun ParkingDayCountEntity.month(): YearMonth = YearMonth.from(LocalDate.ofEpochDay(epochDay))

    private companion object {
        const val MAX_PLACES = 5

        /**
         * Two spots closer than this count as "the same place". Deliberately generous: parking on
         * the same street or block is the same place for the user, so a whole street is one spot on
         * the map. It applies to every grouped figure: repeated spot, repeat rate and distinct
         * places.
         */
        const val PLACE_RADIUS_METERS = 300.0
    }

    /**
     * Greedy grouping with a grid index. The result is the same as comparing every spot with the
     * seed, but each seed only visits the candidates of its own cell and the eight around it,
     * because a cell is exactly one radius wide.
     *
     * The projection (degrees to meters) uses the latitude of the first spot. Over a region the
     * distortion is negligible and only affects which of two spots that are already ~300 m apart
     * counts as "the same place"; the exact haversine still decides the join.
     */
    private fun groupNearby(spots: List<ParkingLocationEntity>): List<List<ParkingLocationEntity>> {
        if (spots.isEmpty()) return emptyList()

        val metersPerDegreeLat = 111_320.0
        val metersPerDegreeLon = metersPerDegreeLat * cos(Math.toRadians(spots.first().latitude))
        val gridSize = PLACE_RADIUS_METERS

        fun cellX(latitude: Double): Long = floor(latitude * metersPerDegreeLat / gridSize).toLong()

        fun cellY(longitude: Double): Long = floor(longitude * metersPerDegreeLon / gridSize).toLong()

        fun key(
            x: Long,
            y: Long,
        ): Long = (x shl 32) xor (y and 0xffffffffL)

        val buckets = HashMap<Long, MutableList<Int>>(spots.size * 2)
        spots.forEachIndexed { index, spot ->
            buckets.getOrPut(key(cellX(spot.latitude), cellY(spot.longitude))) { mutableListOf() } += index
        }

        val assigned = BooleanArray(spots.size)
        val groups = ArrayList<List<ParkingLocationEntity>>()
        for (index in spots.indices) {
            if (assigned[index]) continue
            assigned[index] = true
            val seed = spots[index]
            val group = mutableListOf(seed)
            val x = cellX(seed.latitude)
            val y = cellY(seed.longitude)
            val candidates = ArrayList<Int>()
            for (dx in -1..1) {
                for (dy in -1..1) {
                    buckets[key(x + dx, y + dy)]?.forEach { candidate ->
                        if (candidate > index && !assigned[candidate]) candidates += candidate
                    }
                }
            }
            // The list order decides ties, not the hash map's iteration order.
            candidates.sort()
            for (candidate in candidates) {
                if (assigned[candidate]) continue
                if (distanceMeters(seed, spots[candidate]) <= PLACE_RADIUS_METERS) {
                    assigned[candidate] = true
                    group += spots[candidate]
                }
            }
            groups += group
        }
        return groups
    }
}

/** Longest run of consecutive days present in [days]. */
internal fun longestStreak(days: List<Long>): Int {
    var best = 0
    var current = 0
    var previous: Long? = null
    for (day in days.distinct().sorted()) {
        current = if (previous != null && day == previous + 1) current + 1 else 1
        if (current > best) best = current
        previous = day
    }
    return best
}

/**
 * The street without its house number: "Calle Mayor 12" becomes "Calle Mayor".
 *
 * The geocoder returns the street and the number as one string, and the frequent-places list is
 * about streets, not portals: numbers 12 and 14 of the same street are the same place for the
 * user. A name whose only word is the number ("Calle 8", a development street) keeps it, so
 * different streets do not collapse into one.
 */
internal fun streetName(street: String): String {
    val trimmed = street.trim()
    val match = HOUSE_NUMBER.find(trimmed) ?: return trimmed
    val name = trimmed.substring(0, match.range.first).trim()
    return if (name.count { it.isWhitespace() } >= 1) name else trimmed
}

/** A trailing house number: "12", "12B", "8-10", "12 bis" or "s/n", with an optional comma. */
private val HOUSE_NUMBER =
    Regex("""\s*,?\s*(?:\d+[A-Za-z]?(?:\s*-\s*\d+[A-Za-z]?)?(?:\s+[bB][iI][sS])?|[sS]/[nN])\s*$""")

/** Great-circle distance in meters, enough for "same place" and nothing else. */
internal fun distanceMeters(
    a: ParkingLocationEntity,
    b: ParkingLocationEntity,
): Double = distanceMeters(a.latitude, a.longitude, b.latitude, b.longitude)

internal fun distanceMeters(
    latitude: Double,
    longitude: Double,
    otherLatitude: Double,
    otherLongitude: Double,
): Double {
    val phi1 = Math.toRadians(latitude)
    val phi2 = Math.toRadians(otherLatitude)
    val deltaLat = phi2 - phi1
    val deltaLon = Math.toRadians(otherLongitude - longitude)
    val h = sin(deltaLat / 2).pow(2) + cos(phi1) * cos(phi2) * sin(deltaLon / 2).pow(2)
    return 2 * EARTH_RADIUS_METERS * asin(sqrt(h))
}

private const val EARTH_RADIUS_METERS = 6_371_000.0
