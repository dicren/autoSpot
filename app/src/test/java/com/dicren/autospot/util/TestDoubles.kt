package com.dicren.autospot.util

import com.dicren.autospot.core.Clock
import com.dicren.autospot.data.AddVehicleResult
import com.dicren.autospot.data.LocalBuckets
import com.dicren.autospot.data.ParkingDayCountEntity
import com.dicren.autospot.data.ParkingLocationEntity
import com.dicren.autospot.data.ParkingRepository
import com.dicren.autospot.data.ParkingSlotCountEntity
import com.dicren.autospot.data.SettingsRepository
import com.dicren.autospot.data.VehicleEntity
import com.dicren.autospot.data.VehicleRepository
import com.dicren.autospot.di.AppContainer
import com.dicren.autospot.diagnostics.CrashReporter
import com.dicren.autospot.diagnostics.DiagnosticEvent
import com.dicren.autospot.domain.LocateSelf
import com.dicren.autospot.domain.LocateSelfUseCase
import com.dicren.autospot.domain.ResolveLocationAddress
import com.dicren.autospot.domain.ResolveLocationAddressUseCase
import com.dicren.autospot.domain.SaveParkingLocation
import com.dicren.autospot.domain.SaveParkingLocationUseCase
import com.dicren.autospot.location.AddressLookup
import com.dicren.autospot.location.LocationFix
import com.dicren.autospot.location.LocationSource
import com.dicren.autospot.location.ReverseGeocoder
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.yield

/**
 * Hand-written test doubles, shared by the tests that need an [AppContainer].
 *
 * [FakeParkingRepository.latestLocationOnce] suspends on purpose: production reads from Room,
 * which never answers synchronously. A fake that returned immediately would hide ordering bugs
 * (the headless activities finish after a real suspension).
 */
class FakeVehicleRepository(
    initial: List<VehicleEntity> = emptyList(),
) : VehicleRepository {
    private val state = MutableStateFlow(initial)
    private var nextId = (initial.maxOfOrNull { it.id } ?: 0L) + 1

    /** Every call to [getActiveVehicleOnce] is preceded by a suspension, like a Room query. */
    private suspend fun await() = yield()

    override val vehicles: Flow<List<VehicleEntity>> = state
    override val activeVehicle: Flow<VehicleEntity?> = state.map { all -> all.firstOrNull { it.isActive } }

    override suspend fun addVehicle(
        name: String,
        bluetoothAddress: String,
        bluetoothName: String,
    ): AddVehicleResult {
        await()
        val existing = state.value.firstOrNull { it.bluetoothAddress == bluetoothAddress }
        if (existing != null) return AddVehicleResult.Duplicate(existing.id)

        val id = nextId++
        state.value =
            state.value.map { it.copy(isActive = false) } +
            VehicleEntity(id, name, bluetoothAddress, bluetoothName, isActive = true)
        return AddVehicleResult.Added(id)
    }

    override suspend fun updateVehicle(vehicle: VehicleEntity): Boolean {
        await()
        state.value = state.value.map { if (it.id == vehicle.id) vehicle else it }
        return true
    }

    override suspend fun deleteVehicle(id: Long) {
        await()
        state.value = state.value.filterNot { it.id == id }
    }

    override suspend fun activateVehicle(id: Long) {
        await()
        state.value = state.value.map { it.copy(isActive = it.id == id) }
    }

    override suspend fun getActiveVehicleOnce(): VehicleEntity? {
        await()
        return state.value.firstOrNull { it.isActive }
    }

    override suspend fun getVehicleByIdOnce(id: Long): VehicleEntity? {
        await()
        return state.value.firstOrNull { it.id == id }
    }

    override suspend fun getVehicleByBluetoothAddressOnce(address: String): VehicleEntity? {
        await()
        return state.value.firstOrNull { it.bluetoothAddress == address }
    }

    override suspend fun getAllVehiclesOnce(): List<VehicleEntity> {
        await()
        return state.value
    }
}

class FakeParkingRepository(
    private val history: MutableMap<Long, List<ParkingLocationEntity>> = mutableMapOf(),
) : ParkingRepository {
    private var nextId = 1L
    private val dayCounts = mutableMapOf<Pair<Long, Long>, Int>()
    private val slotCounts = mutableMapOf<Triple<Long, Int, Int>, Int>()

    override fun locations(vehicleId: Long): Flow<List<ParkingLocationEntity>> = flowOf(history[vehicleId].orEmpty())

    override fun allLocations(): Flow<List<ParkingLocationEntity>> =
        flowOf(
            history.values
                .flatten()
                .sortedWith(
                    compareByDescending<ParkingLocationEntity> { it.timestamp }.thenByDescending { it.id },
                ),
        )

    override fun dayCounts(): Flow<List<ParkingDayCountEntity>> =
        flowOf(dayCounts.map { (key, count) -> ParkingDayCountEntity(key.first, key.second, count) })

    override fun slotCounts(): Flow<List<ParkingSlotCountEntity>> =
        flowOf(slotCounts.map { (key, count) -> ParkingSlotCountEntity(key.first, key.second, key.third, count) })

    override suspend fun saveLocation(
        vehicleId: Long,
        latitude: Double,
        longitude: Double,
    ): Long {
        yield()
        val id = nextId++
        val timestamp = id
        history[vehicleId] =
            listOf(
                ParkingLocationEntity(
                    id = id,
                    vehicleId = vehicleId,
                    latitude = latitude,
                    longitude = longitude,
                    timestamp = timestamp,
                ),
            ) + history[vehicleId].orEmpty()
        val day = vehicleId to LocalBuckets.epochDay(timestamp)
        dayCounts[day] = (dayCounts[day] ?: 0) + 1
        val slot = Triple(vehicleId, LocalBuckets.weekday(timestamp), LocalBuckets.hour(timestamp))
        slotCounts[slot] = (slotCounts[slot] ?: 0) + 1
        return id
    }

    override suspend fun deleteLocation(id: Long) {
        yield()
        history.replaceAll { _, locations -> locations.filterNot { it.id == id } }
    }

    override suspend fun deleteLocations(ids: Collection<Long>) {
        yield()
        history.replaceAll { _, locations -> locations.filterNot { it.id in ids } }
    }

    override suspend fun updateAddress(
        id: Long,
        street: String?,
        locality: String?,
    ) {
        yield()
        history.replaceAll { _, locations ->
            locations.map { location ->
                if (location.id == id) {
                    location.copy(street = street, locality = locality, addressResolved = true)
                } else {
                    location
                }
            }
        }
    }

    override suspend fun clearLocations(vehicleId: Long) {
        yield()
        history.remove(vehicleId)
    }

    override suspend fun latestLocationOnce(vehicleId: Long): ParkingLocationEntity? {
        yield()
        return history[vehicleId]?.firstOrNull()
    }
}

class FakeSettingsRepository(
    onboardingCompleted: Boolean = true,
    backgroundRationaleShown: Boolean = false,
) : SettingsRepository {
    private val completed = MutableStateFlow(onboardingCompleted)
    private val rationaleShown = MutableStateFlow(backgroundRationaleShown)
    override val isOnboardingCompleted: Flow<Boolean> = completed
    override val isBackgroundLocationRationaleShown: Flow<Boolean> = rationaleShown

    override suspend fun setOnboardingCompleted() {
        completed.value = true
    }

    override suspend fun setBackgroundLocationRationaleShown() {
        rationaleShown.value = true
    }
}

/** In-memory [CrashReporter]: enough to assert that a screen offers a pending report. */
class FakeCrashReporter(
    var pending: String? = null,
    var logText: String = "",
) : CrashReporter {
    val events = mutableListOf<DiagnosticEvent>()
    val failures = mutableListOf<Pair<String, Throwable>>()
    var installed = false

    override fun install() {
        installed = true
    }

    override fun event(event: DiagnosticEvent) {
        events += event
    }

    override fun recordFailure(
        origin: String,
        error: Throwable,
    ) {
        failures += origin to error
    }

    override suspend fun pendingReport(): String? = pending

    override suspend fun discard() {
        pending = null
    }

    override suspend fun diagnosticLog(): String = logText
}

class FakeLocationSource(
    private val fix: LocationFix? = null,
) : LocationSource {
    override suspend fun currentLocation(): LocationFix? = fix

    override suspend fun lastLocation(): LocationFix? = fix
}

/** Answers with [fix]: a test that does not care about "go to my location" needs no more. */
class FakeLocateSelf(
    private val fix: LocationFix? = null,
) : LocateSelf {
    override suspend fun find(): LocationFix? = fix
}

/**
 * Defaults to [AddressLookup.Unavailable]: a test that does not care about addresses must not see
 * rows silently rewritten. Tests about addresses pass the result they need.
 */
class FakeReverseGeocoder(
    private val result: AddressLookup = AddressLookup.Unavailable,
) : ReverseGeocoder {
    override suspend fun lookup(
        latitude: Double,
        longitude: Double,
    ): AddressLookup = result
}

class TestAppContainer(
    override val clock: Clock = Clock { 0L },
    override val ioDispatcher: CoroutineDispatcher = Dispatchers.IO,
    override val locationSource: LocationSource = FakeLocationSource(),
    override val vehicleRepository: VehicleRepository = FakeVehicleRepository(),
    override val parkingRepository: ParkingRepository = FakeParkingRepository(),
    override val settingsRepository: SettingsRepository = FakeSettingsRepository(),
    override val reverseGeocoder: ReverseGeocoder = FakeReverseGeocoder(),
    override val crashReporter: CrashReporter = FakeCrashReporter(),
) : AppContainer {
    override val saveParkingLocationUseCase: SaveParkingLocation =
        SaveParkingLocationUseCase(
            vehicleRepository = vehicleRepository,
            parkingRepository = parkingRepository,
            locationSource = locationSource,
            clock = clock,
            hasLocationPermission = { true },
            onEvent = crashReporter::event,
        )

    override val locateSelf: LocateSelf =
        LocateSelfUseCase(locationSource = locationSource, hasLocationPermission = { true })

    override val resolveLocationAddressUseCase: ResolveLocationAddress =
        ResolveLocationAddressUseCase(
            parkingRepository = parkingRepository,
            reverseGeocoder = reverseGeocoder,
        )
}
