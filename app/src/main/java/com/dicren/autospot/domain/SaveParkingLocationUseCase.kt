package com.dicren.autospot.domain

import com.dicren.autospot.core.Clock
import com.dicren.autospot.data.ParkingRepository
import com.dicren.autospot.data.VehicleRepository
import com.dicren.autospot.diagnostics.DiagnosticEvent
import com.dicren.autospot.location.LocationFix
import com.dicren.autospot.location.LocationSource
import kotlin.coroutines.cancellation.CancellationException
import kotlin.math.asin
import kotlin.math.cos
import kotlin.math.pow
import kotlin.math.sin
import kotlin.math.sqrt

/**
 * Obtains a location and stores it for a vehicle.
 *
 * Rules:
 * - The specific vehicle wins; if it no longer exists the save fails instead of silently using
 *   another vehicle.
 * - A fresh fix is preferred. If it is unavailable, a last-known fix is accepted only while it is
 *   younger than [maxFixAgeMillis]: a ten-minute-old fix can be many kilometres away.
 * - A fix whose reported accuracy is worse than [maxAccuracyMeters] is discarded. Saving a
 *   two-kilometre cell-tower fix as "where the car is" is worse than reporting a failure.
 * - A fix at the same spot as the latest save within [duplicateWindowMillis] is skipped as a
 *   duplicate, so repeated Bluetooth disconnections do not store two spots for one parking event.
 * - Each source is asked independently. A failure while requesting the fresh fix must not skip
 *   the last known one: Play Services can reject the request while still holding a usable fix.
 * - The whole operation is total: any storage or permission-check failure becomes
 *   [SaveResult.Error] instead of escaping to a service or view-model coroutine, where it would
 *   leave the foreground service running or crash the process.
 * - [onEvent] receives privacy-safe steps and failure reasons so the persistent log explains a
 *   failed save without storing any coordinate or accuracy value.
 */
interface SaveParkingLocation {
    suspend fun save(vehicleId: Long? = null): SaveResult
}

class SaveParkingLocationUseCase(
    private val vehicleRepository: VehicleRepository,
    private val parkingRepository: ParkingRepository,
    private val locationSource: LocationSource,
    private val clock: Clock,
    private val hasLocationPermission: () -> Boolean,
    private val maxFixAgeMillis: Long = DEFAULT_MAX_FIX_AGE_MILLIS,
    private val maxAccuracyMeters: Float = DEFAULT_MAX_ACCURACY_METERS,
    private val duplicateWindowMillis: Long = DEFAULT_DUPLICATE_WINDOW_MILLIS,
    private val duplicateRadiusMeters: Double = DEFAULT_DUPLICATE_RADIUS_METERS,
    private val onEvent: (DiagnosticEvent) -> Unit = {},
) : SaveParkingLocation {
    override suspend fun save(vehicleId: Long?): SaveResult =
        try {
            onEvent(DiagnosticEvent.SAVE_STARTED)
            if (!hasLocationPermission()) {
                onEvent(DiagnosticEvent.SAVE_PERMISSIONS_MISSING)
                return SaveResult.NoPermission
            }

            val vehicle =
                if (vehicleId != null) {
                    vehicleRepository.getVehicleByIdOnce(vehicleId)
                } else {
                    vehicleRepository.getActiveVehicleOnce()
                }
            if (vehicle == null) {
                onEvent(DiagnosticEvent.SAVE_NO_VEHICLE)
                return SaveResult.NoVehicle
            }

            val now = clock.nowMillis()
            val current = fetchFix(now, source = FixSource.CURRENT) { locationSource.currentLocation() }
            val last =
                if (current.getOrNull() == null) {
                    fetchFix(now, source = FixSource.LAST) { locationSource.lastLocation() }
                } else {
                    null
                }
            val currentFix = current.getOrNull()
            val lastFix = last?.getOrNull()
            val fix = currentFix ?: lastFix
            if (fix == null) {
                val error = last?.exceptionOrNull() ?: current.exceptionOrNull()
                return if (error != null) {
                    onEvent(DiagnosticEvent.SAVE_FAILED)
                    SaveResult.Error(error)
                } else {
                    onEvent(DiagnosticEvent.SAVE_NO_FIX)
                    SaveResult.NoFix
                }
            }

            if (currentFix == null) onEvent(DiagnosticEvent.FIX_LAST_USED)
            if (isDuplicate(vehicle.id, fix.latitude, fix.longitude, now)) {
                onEvent(DiagnosticEvent.SAVE_SKIPPED_DUPLICATE)
                return SaveResult.Duplicate
            }
            parkingRepository.saveLocation(vehicle.id, fix.latitude, fix.longitude)
            onEvent(DiagnosticEvent.SAVE_SUCCEEDED)
            SaveResult.Saved(
                vehicleId = vehicle.id,
                latitude = fix.latitude,
                longitude = fix.longitude,
                accuracyMeters = fix.accuracyMeters,
            )
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            onEvent(DiagnosticEvent.SAVE_FAILED)
            SaveResult.Error(e)
        }

    /**
     * Requests one fix, turning an expected failure into an empty result instead of aborting the
     * whole save. Cancellation is never swallowed: the caller is being torn down.
     */
    private suspend fun fetchFix(
        now: Long,
        source: FixSource,
        fetch: suspend () -> LocationFix?,
    ): Result<LocationFix?> =
        try {
            Result.success(usable(fetch(), now, source))
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            onEvent(
                if (source == FixSource.CURRENT) {
                    DiagnosticEvent.FIX_CURRENT_ERROR
                } else {
                    DiagnosticEvent.FIX_LAST_ERROR
                },
            )
            Result.failure(e)
        }

    private fun usable(
        fix: LocationFix?,
        now: Long,
        source: FixSource,
    ): LocationFix? {
        if (fix == null) return null
        // Unknown timestamps (some providers/mocks) are accepted rather than discarded.
        if (fix.timeMillis > 0L && now - fix.timeMillis > maxFixAgeMillis) {
            onEvent(
                if (source == FixSource.CURRENT) {
                    DiagnosticEvent.FIX_CURRENT_STALE
                } else {
                    DiagnosticEvent.FIX_LAST_STALE
                },
            )
            return null
        }
        // Unknown accuracy is accepted; a known poor accuracy is not.
        if (fix.accuracyMeters != null && fix.accuracyMeters > maxAccuracyMeters) {
            onEvent(
                if (source == FixSource.CURRENT) {
                    DiagnosticEvent.FIX_CURRENT_INACCURATE
                } else {
                    DiagnosticEvent.FIX_LAST_INACCURATE
                },
            )
            return null
        }
        return fix
    }

    private suspend fun isDuplicate(
        vehicleId: Long,
        latitude: Double,
        longitude: Double,
        now: Long,
    ): Boolean {
        val latest = parkingRepository.latestLocationOnce(vehicleId) ?: return false
        val ageMillis = now - latest.timestamp
        if (ageMillis < 0L || ageMillis > duplicateWindowMillis) return false
        return distanceMeters(latest.latitude, latest.longitude, latitude, longitude) <= duplicateRadiusMeters
    }

    private fun distanceMeters(
        lat1: Double,
        lon1: Double,
        lat2: Double,
        lon2: Double,
    ): Double {
        val phi1 = Math.toRadians(lat1)
        val phi2 = Math.toRadians(lat2)
        val deltaPhi = Math.toRadians(lat2 - lat1)
        val deltaLambda = Math.toRadians(lon2 - lon1)
        val a = sin(deltaPhi / 2).pow(2) + cos(phi1) * cos(phi2) * sin(deltaLambda / 2).pow(2)
        return 2 * EARTH_RADIUS_METERS * asin(sqrt(a.coerceIn(0.0, 1.0)))
    }

    private enum class FixSource { CURRENT, LAST }

    companion object {
        const val DEFAULT_MAX_FIX_AGE_MILLIS = 5 * 60_000L
        const val DEFAULT_MAX_ACCURACY_METERS = 100f
        const val DEFAULT_DUPLICATE_WINDOW_MILLIS = 5 * 60_000L
        const val DEFAULT_DUPLICATE_RADIUS_METERS = 100.0
        private const val EARTH_RADIUS_METERS = 6_371_000.0
    }
}
