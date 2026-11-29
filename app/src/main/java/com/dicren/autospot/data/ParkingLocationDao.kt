package com.dicren.autospot.data

import androidx.room3.Dao
import androidx.room3.Insert
import androidx.room3.Query
import androidx.room3.Transaction
import kotlinx.coroutines.flow.Flow

@Dao
interface ParkingLocationDao {
    @Query("SELECT * FROM parking_locations WHERE vehicleId = :vehicleId ORDER BY timestamp DESC, id DESC")
    fun getLocationsByVehicle(vehicleId: Long): Flow<List<ParkingLocationEntity>>

    /**
     * Every stored spot of every vehicle, newest first. The "every spot on the map" view draws
     * them together, so it cannot reuse the per-vehicle query.
     */
    @Query("SELECT * FROM parking_locations ORDER BY timestamp DESC, id DESC")
    fun getAllLocations(): Flow<List<ParkingLocationEntity>>

    @Query("SELECT * FROM parking_locations WHERE vehicleId = :vehicleId ORDER BY timestamp DESC, id DESC LIMIT 1")
    suspend fun getLatestLocationByVehicleOnce(vehicleId: Long): ParkingLocationEntity?

    @Insert
    suspend fun insertLocation(location: ParkingLocationEntity): Long

    @Query("DELETE FROM parking_locations WHERE id = :id")
    suspend fun deleteLocation(id: Long)

    /** Deletes a group of spots at once; the overview clears a cluster this way. */
    @Query("DELETE FROM parking_locations WHERE id IN (:ids)")
    suspend fun deleteLocations(ids: List<Long>)

    /** Stores the resolved address and marks the row as attempted, even when no address was found. */
    @Query(
        """
        UPDATE parking_locations
        SET street = :street, locality = :locality, addressResolved = 1
        WHERE id = :id
        """,
    )
    suspend fun updateAddress(
        id: Long,
        street: String?,
        locality: String?,
    )

    @Query("DELETE FROM parking_locations WHERE vehicleId = :vehicleId")
    suspend fun deleteAllLocationsByVehicle(vehicleId: Long)

    /** How many spots a vehicle holds; the cap check runs before any pruning work. */
    @Query("SELECT COUNT(*) FROM parking_locations WHERE vehicleId = :vehicleId")
    suspend fun countLocations(vehicleId: Long): Int

    /**
     * The all-time spot counts by local day. They outlive the pruning of the history, which is the
     * only way the statistics screen can say "in total" without lying.
     */
    @Query("SELECT * FROM parking_day_counts ORDER BY vehicleId, epochDay")
    fun getDayCounts(): Flow<List<ParkingDayCountEntity>>

    /** The all-time spot counts by weekday and hour, for the time-of-day charts. */
    @Query("SELECT * FROM parking_slot_counts ORDER BY vehicleId, weekday, hour")
    fun getSlotCounts(): Flow<List<ParkingSlotCountEntity>>

    /**
     * Upsert instead of read-then-write so two saves can never lose a count. The bundled SQLite and
     * every supported Android version understand `ON CONFLICT ... DO UPDATE`.
     */
    @Query(
        """
        INSERT INTO parking_day_counts (vehicleId, epochDay, count)
        VALUES (:vehicleId, :epochDay, 1)
        ON CONFLICT(vehicleId, epochDay) DO UPDATE SET count = count + 1
        """,
    )
    suspend fun incrementDay(
        vehicleId: Long,
        epochDay: Long,
    )

    @Query(
        """
        INSERT INTO parking_slot_counts (vehicleId, weekday, hour, count)
        VALUES (:vehicleId, :weekday, :hour, 1)
        ON CONFLICT(vehicleId, weekday, hour) DO UPDATE SET count = count + 1
        """,
    )
    suspend fun incrementSlot(
        vehicleId: Long,
        weekday: Int,
        hour: Int,
    )

    /** Keeps the newest [keep] rows of a vehicle; the history is append-only and unbounded. */
    @Query(
        """
        DELETE FROM parking_locations
        WHERE vehicleId = :vehicleId
          AND id NOT IN (
              SELECT id FROM parking_locations
              WHERE vehicleId = :vehicleId
              ORDER BY timestamp DESC, id DESC
              LIMIT :keep
          )
        """,
    )
    suspend fun pruneTo(
        vehicleId: Long,
        keep: Int,
    )

    @Transaction
    suspend fun insertAndPrune(
        location: ParkingLocationEntity,
        keep: Int,
    ): Long {
        val id = insertLocation(location)
        // With a cap that a real car never reaches, the prune would be a needless full scan of the
        // vehicle's history on every save. The count is an index-only walk and keeps that cost flat.
        if (countLocations(location.vehicleId) > keep) {
            pruneTo(location.vehicleId, keep)
        }
        // The counters are part of the same transaction: a crash between the insert and the
        // counters would leave the history and the statistics describing different sets of spots.
        incrementDay(location.vehicleId, LocalBuckets.epochDay(location.timestamp))
        incrementSlot(
            location.vehicleId,
            LocalBuckets.weekday(location.timestamp),
            LocalBuckets.hour(location.timestamp),
        )
        return id
    }
}
