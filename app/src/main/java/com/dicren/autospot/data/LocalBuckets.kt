package com.dicren.autospot.data

import java.time.Instant
import java.time.ZoneId

/**
 * The aggregation buckets use the device time zone, like every other date in the app: a spot saved
 * at 23:30 belongs to the day and the hour the user remembers, not to the UTC ones.
 */
internal object LocalBuckets {
    fun epochDay(
        timestampMillis: Long,
        zone: ZoneId = ZoneId.systemDefault(),
    ): Long =
        Instant
            .ofEpochMilli(timestampMillis)
            .atZone(zone)
            .toLocalDate()
            .toEpochDay()

    fun weekday(
        timestampMillis: Long,
        zone: ZoneId = ZoneId.systemDefault(),
    ): Int =
        Instant
            .ofEpochMilli(timestampMillis)
            .atZone(zone)
            .dayOfWeek.value

    fun hour(
        timestampMillis: Long,
        zone: ZoneId = ZoneId.systemDefault(),
    ): Int = Instant.ofEpochMilli(timestampMillis).atZone(zone).hour
}
