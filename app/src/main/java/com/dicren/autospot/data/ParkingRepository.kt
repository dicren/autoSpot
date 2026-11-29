package com.dicren.autospot.data

import com.dicren.autospot.core.Clock
import kotlinx.coroutines.flow.Flow

interface ParkingRepository {
    fun locations(vehicleId: Long): Flow<List<ParkingLocationEntity>>

    /** Every vehicle's history, newest first. Only the map overview needs it. */
    fun allLocations(): Flow<List<ParkingLocationEntity>>

    /**
     * All-time spot counts by local day and by weekday/hour slot, every vehicle. They are the part
     * of the statistics that survives the history cap.
     */
    fun dayCounts(): Flow<List<ParkingDayCountEntity>>

    fun slotCounts(): Flow<List<ParkingSlotCountEntity>>

    suspend fun saveLocation(
        vehicleId: Long,
        latitude: Double,
        longitude: Double,
    ): Long

    suspend fun deleteLocation(id: Long)

    /** Deletes every spot in [ids]; the map overview clears a cluster with it. */
    suspend fun deleteLocations(ids: Collection<Long>)

    /** Fills in the address of an already stored spot; used by the background lookup. */
    suspend fun updateAddress(
        id: Long,
        street: String?,
        locality: String?,
    )

    suspend fun clearLocations(vehicleId: Long)

    suspend fun latestLocationOnce(vehicleId: Long): ParkingLocationEntity?

    companion object {
        /**
         * Per-vehicle history cap, high enough to outlive the car itself.
         *
         * At five saved spots a day — a very busy driver — 50 000 rows are 27 years of history, and
         * a realistic two to three a day never gets close. The cap is a safety net against a bug or
         * a runaway service, not a product rule: it is deliberately not a number a person reaches.
         * Pruning only runs when the cap is actually crossed, so a normal save costs the insert and
         * the counters, nothing else.
         */
        const val MAX_LOCATIONS_PER_VEHICLE = 50_000
    }
}

class RoomParkingRepository(
    private val dao: ParkingLocationDao,
    private val clock: Clock,
    /** The cap is injectable so a test can exercise pruning without writing 50 000 rows. */
    private val maxLocations: Int = ParkingRepository.MAX_LOCATIONS_PER_VEHICLE,
) : ParkingRepository {
    override fun locations(vehicleId: Long): Flow<List<ParkingLocationEntity>> = dao.getLocationsByVehicle(vehicleId)

    override fun allLocations(): Flow<List<ParkingLocationEntity>> = dao.getAllLocations()

    override fun dayCounts(): Flow<List<ParkingDayCountEntity>> = dao.getDayCounts()

    override fun slotCounts(): Flow<List<ParkingSlotCountEntity>> = dao.getSlotCounts()

    override suspend fun saveLocation(
        vehicleId: Long,
        latitude: Double,
        longitude: Double,
    ): Long =
        dao.insertAndPrune(
            ParkingLocationEntity(
                vehicleId = vehicleId,
                latitude = latitude,
                longitude = longitude,
                timestamp = clock.nowMillis(),
            ),
            maxLocations,
        )

    override suspend fun deleteLocation(id: Long) = dao.deleteLocation(id)

    override suspend fun deleteLocations(ids: Collection<Long>) = dao.deleteLocations(ids.toList())

    override suspend fun updateAddress(
        id: Long,
        street: String?,
        locality: String?,
    ) = dao.updateAddress(id, street, locality)

    override suspend fun clearLocations(vehicleId: Long) = dao.deleteAllLocationsByVehicle(vehicleId)

    override suspend fun latestLocationOnce(vehicleId: Long): ParkingLocationEntity? =
        dao.getLatestLocationByVehicleOnce(vehicleId)
}
