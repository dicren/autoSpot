package com.dicren.autospot.data

import androidx.room3.Entity
import androidx.room3.ForeignKey
import androidx.room3.PrimaryKey

/**
 * All-time number of spots saved on one local calendar day, per vehicle.
 *
 * The history itself is capped at [ParkingRepository.MAX_LOCATIONS_PER_VEHICLE] rows, so the older
 * spots are gone by the time the statistics screen runs; these counters survive the pruning. One
 * row per vehicle and day is enough to derive the totals, the monthly trend, the streak and the
 * "this month" figure without keeping the individual spots.
 */
@Entity(
    tableName = "parking_day_counts",
    primaryKeys = ["vehicleId", "epochDay"],
    foreignKeys = [
        ForeignKey(
            entity = VehicleEntity::class,
            parentColumns = ["id"],
            childColumns = ["vehicleId"],
            onDelete = ForeignKey.CASCADE,
        ),
    ],
)
data class ParkingDayCountEntity(
    val vehicleId: Long,
    /** The local day as [java.time.LocalDate.toEpochDay]. */
    val epochDay: Long,
    val count: Int,
)
