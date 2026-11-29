package com.dicren.autospot.data

import androidx.room3.Entity
import androidx.room3.ForeignKey
import androidx.room3.PrimaryKey

/**
 * All-time number of spots saved in one weekday/hour slot, per vehicle.
 *
 * The weekday is stored with the slot instead of being derived from
 * [ParkingDayCountEntity] because the pair is what the heatmap draws and it cannot be rebuilt from
 * a per-day total. Summing a row by hour gives the hour chart, and summing it by weekday gives the
 * weekday chart: one table feeds all three.
 */
@Entity(
    tableName = "parking_slot_counts",
    primaryKeys = ["vehicleId", "weekday", "hour"],
    foreignKeys = [
        ForeignKey(
            entity = VehicleEntity::class,
            parentColumns = ["id"],
            childColumns = ["vehicleId"],
            onDelete = ForeignKey.CASCADE,
        ),
    ],
)
data class ParkingSlotCountEntity(
    val vehicleId: Long,
    /** ISO weekday: 1 is Monday and 7 is Sunday. */
    val weekday: Int,
    /** Hour of the local day, 0 to 23. */
    val hour: Int,
    val count: Int,
)
