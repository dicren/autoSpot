package com.dicren.autospot.domain

import android.content.Context
import androidx.room3.Room
import androidx.sqlite.driver.AndroidSQLiteDriver
import androidx.test.core.app.ApplicationProvider
import com.dicren.autospot.core.Clock
import com.dicren.autospot.data.AddVehicleResult
import com.dicren.autospot.data.AppDatabase
import com.dicren.autospot.data.ParkingRepository
import com.dicren.autospot.data.RoomParkingRepository
import com.dicren.autospot.data.RoomVehicleRepository
import com.dicren.autospot.data.VehicleEntity
import com.dicren.autospot.data.VehicleRepository
import com.dicren.autospot.diagnostics.DiagnosticEvent
import com.dicren.autospot.location.LocationFix
import com.dicren.autospot.location.LocationSource
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.test.runTest
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class SaveParkingLocationUseCaseTest {
    private class FakeClock(
        var now: Long,
    ) : Clock {
        override fun nowMillis(): Long = now
    }

    private class FakeLocationSource : LocationSource {
        var current: LocationFix? = null
        var last: LocationFix? = null
        var currentError: Exception? = null
        var lastError: Exception? = null

        override suspend fun currentLocation(): LocationFix? {
            currentError?.let { throw it }
            return current
        }

        override suspend fun lastLocation(): LocationFix? {
            lastError?.let { throw it }
            return last
        }
    }

    private class FailingParkingRepository(
        private val delegate: ParkingRepository,
    ) : ParkingRepository by delegate {
        override suspend fun saveLocation(
            vehicleId: Long,
            latitude: Double,
            longitude: Double,
        ): Long = throw IllegalStateException("disk full")
    }

    private class FailingVehicleRepository(
        private val delegate: VehicleRepository,
    ) : VehicleRepository by delegate {
        override suspend fun getActiveVehicleOnce(): VehicleEntity? = throw IllegalStateException("database closed")

        override suspend fun getVehicleByIdOnce(id: Long): VehicleEntity? =
            throw IllegalStateException("database closed")
    }

    private val clock = FakeClock(NOW)
    private lateinit var db: AppDatabase
    private lateinit var vehicles: VehicleRepository
    private lateinit var parking: ParkingRepository
    private lateinit var source: FakeLocationSource
    private var permission = true

    @Before
    fun setUp() {
        db =
            Room
                .inMemoryDatabaseBuilder(
                    ApplicationProvider.getApplicationContext<Context>(),
                    AppDatabase::class.java,
                ).setDriver(AndroidSQLiteDriver())
                .allowMainThreadQueries()
                .build()
        vehicles = RoomVehicleRepository(db.vehicleDao())
        parking = RoomParkingRepository(db.parkingLocationDao(), clock)
        source = FakeLocationSource()
    }

    @After
    fun tearDown() = db.close()

    private fun useCase(
        repository: ParkingRepository = parking,
        vehicleRepository: VehicleRepository = vehicles,
        events: MutableList<com.dicren.autospot.diagnostics.DiagnosticEvent>? = null,
    ) = SaveParkingLocationUseCase(
        vehicleRepository = vehicleRepository,
        parkingRepository = repository,
        locationSource = source,
        clock = clock,
        hasLocationPermission = { permission },
        maxFixAgeMillis = 5 * 60_000L,
        onEvent = { event -> events?.add(event) },
    )

    private var vehicleCount = 0

    private suspend fun addVehicle(name: String = "Car"): Long {
        vehicleCount++
        val address = "AA:BB:CC:DD:EE:${vehicleCount.toString().padStart(2, '0')}"
        return (vehicles.addVehicle(name, address, "Car") as AddVehicleResult.Added).id
    }

    private fun fix(
        time: Long = NOW - 1_000L,
        latitude: Double = 42.0,
        longitude: Double = -5.0,
        accuracy: Float? = 5f,
    ) = LocationFix(latitude, longitude, time, accuracyMeters = accuracy)

    @Test
    fun `without permission nothing is saved`() =
        runTest {
            val id = addVehicle()
            permission = false
            source.current = fix()

            val result = useCase().save(id)

            assertEquals(SaveResult.NoPermission, result)
            assertTrue(parking.latestLocationOnce(id) == null)
        }

    @Test
    fun `without vehicles there is nothing to save to`() =
        runTest {
            source.current = fix()

            assertEquals(SaveResult.NoVehicle, useCase().save(null))
        }

    @Test
    fun `a specific vehicle that no longer exists is not replaced by the active one`() =
        runTest {
            addVehicle()
            source.current = fix()

            assertEquals(SaveResult.NoVehicle, useCase().save(999L))
        }

    @Test
    fun `a fresh fix is saved for the requested vehicle`() =
        runTest {
            val id = addVehicle()
            source.current = fix()

            val result = useCase().save(id)

            assertTrue(result is SaveResult.Saved)
            assertEquals(id, (result as SaveResult.Saved).vehicleId)
            assertEquals(NOW, parking.latestLocationOnce(id)?.timestamp)
            assertEquals(42.0, parking.latestLocationOnce(id)?.latitude ?: 0.0, 0.0)
        }

    @Test
    fun `without a vehicle id the active vehicle is used`() =
        runTest {
            val first = addVehicle("A")
            val second = addVehicle("B")
            source.current = fix()

            val result = useCase().save(null)

            assertEquals(second, (result as SaveResult.Saved).vehicleId)
            assertTrue(parking.latestLocationOnce(first) == null)
            assertTrue(parking.latestLocationOnce(second) != null)
        }

    @Test
    fun `a stale current fix falls back to a fresh last known fix`() =
        runTest {
            val id = addVehicle()
            source.current = fix(time = NOW - 10 * 60_000L)
            source.last = fix(time = NOW - 30_000L, latitude = 43.0)

            val result = useCase().save(id)

            assertEquals(43.0, (result as SaveResult.Saved).latitude, 0.0)
        }

    @Test
    fun `no current fix uses the last known one`() =
        runTest {
            val id = addVehicle()
            source.last = fix(latitude = 44.0)

            val result = useCase().save(id)

            assertEquals(44.0, (result as SaveResult.Saved).latitude, 0.0)
        }

    @Test
    fun `without a usable fix nothing is saved`() =
        runTest {
            val id = addVehicle()
            source.current = fix(time = NOW - 10 * 60_000L)
            source.last = fix(time = NOW - 20 * 60_000L)

            assertEquals(SaveResult.NoFix, useCase().save(id))
            assertTrue(parking.latestLocationOnce(id) == null)
        }

    @Test
    fun `a failing current fix still uses the last known one`() =
        runTest {
            val id = addVehicle()
            source.currentError = IllegalStateException("Play Services unavailable")
            source.last = fix(latitude = 45.0)

            val result = useCase().save(id)

            assertEquals(45.0, (result as SaveResult.Saved).latitude, 0.0)
            assertTrue(parking.latestLocationOnce(id) != null)
        }

    @Test
    fun `a failing current fix with no usable fallback is an error`() =
        runTest {
            val id = addVehicle()
            source.currentError = IllegalStateException("Play Services unavailable")
            source.last = fix(time = NOW - 20 * 60_000L)

            assertTrue(useCase().save(id) is SaveResult.Error)
        }

    @Test
    fun `when both sources fail the error is reported`() =
        runTest {
            val id = addVehicle()
            source.currentError = IllegalStateException("first")
            source.lastError = IllegalStateException("second")

            assertTrue(useCase().save(id) is SaveResult.Error)
            assertTrue(parking.latestLocationOnce(id) == null)
        }

    @Test
    fun `cancellation is not turned into a save failure`() =
        runTest {
            val id = addVehicle()
            source.currentError = kotlinx.coroutines.CancellationException("stopping")

            val thrown = runCatching { useCase().save(id) }.exceptionOrNull()

            assertTrue(thrown is kotlinx.coroutines.CancellationException)
        }

    @Test
    fun `a fix without a timestamp is accepted`() =
        runTest {
            val id = addVehicle()
            source.current = fix(time = 0L)

            assertTrue(useCase().save(id) is SaveResult.Saved)
        }

    @Test
    fun `a fix without accuracy is accepted`() =
        runTest {
            val id = addVehicle()
            source.current = fix(accuracy = null)

            assertTrue(useCase().save(id) is SaveResult.Saved)
        }

    @Test
    fun `a fix exactly at the accuracy limit is accepted`() =
        runTest {
            val id = addVehicle()
            source.current = fix(accuracy = SaveParkingLocationUseCase.DEFAULT_MAX_ACCURACY_METERS)

            assertTrue(useCase().save(id) is SaveResult.Saved)
        }

    @Test
    fun `a poor current fix falls back to a good last known fix`() =
        runTest {
            val id = addVehicle()
            source.current = fix(accuracy = 500f)
            source.last = fix(latitude = 46.0, accuracy = 10f)

            val result = useCase().save(id)

            assertEquals(46.0, (result as SaveResult.Saved).latitude, 0.0)
        }

    @Test
    fun `poor fixes from both sources are not saved`() =
        runTest {
            val id = addVehicle()
            source.current = fix(accuracy = 500f)
            source.last = fix(accuracy = 200f)

            assertEquals(SaveResult.NoFix, useCase().save(id))
            assertTrue(parking.latestLocationOnce(id) == null)
        }

    @Test
    fun `a repository failure is reported as an error`() =
        runTest {
            val id = addVehicle()
            source.current = fix()

            val result = useCase(FailingParkingRepository(parking)).save(id)

            assertTrue(result is SaveResult.Error)
            assertTrue(parking.latestLocationOnce(id) == null)
        }

    @Test
    fun `a vehicle lookup failure is reported instead of escaping`() =
        runTest {
            addVehicle()
            source.current = fix()

            val result =
                useCase(vehicleRepository = FailingVehicleRepository(vehicles))
                    .save(null)

            assertTrue(result is SaveResult.Error)
        }

    @Test
    fun `a vehicle lookup by id failure is reported instead of escaping`() =
        runTest {
            val id = addVehicle()
            source.current = fix()

            val result =
                useCase(vehicleRepository = FailingVehicleRepository(vehicles))
                    .save(id)

            assertTrue(result is SaveResult.Error)
        }

    @Test
    fun `the log explains each rejected fix and the fallback to the last one`() =
        runTest {
            val id = addVehicle()
            val events = mutableListOf<com.dicren.autospot.diagnostics.DiagnosticEvent>()
            source.current = fix(time = NOW - 10 * 60_000L)
            source.last = fix(latitude = 46.0, accuracy = 10f)

            val result = useCase(events = events).save(id)

            assertTrue(result is SaveResult.Saved)
            assertEquals(
                listOf(
                    com.dicren.autospot.diagnostics.DiagnosticEvent.SAVE_STARTED,
                    com.dicren.autospot.diagnostics.DiagnosticEvent.FIX_CURRENT_STALE,
                    com.dicren.autospot.diagnostics.DiagnosticEvent.FIX_LAST_USED,
                    com.dicren.autospot.diagnostics.DiagnosticEvent.SAVE_SUCCEEDED,
                ),
                events,
            )
        }

    @Test
    fun `the log explains why both fixes were rejected`() =
        runTest {
            val id = addVehicle()
            val events = mutableListOf<com.dicren.autospot.diagnostics.DiagnosticEvent>()
            source.current = fix(time = NOW - 10 * 60_000L)
            source.last = fix(accuracy = 200f)

            val result = useCase(events = events).save(id)

            assertEquals(SaveResult.NoFix, result)
            assertEquals(
                listOf(
                    com.dicren.autospot.diagnostics.DiagnosticEvent.SAVE_STARTED,
                    com.dicren.autospot.diagnostics.DiagnosticEvent.FIX_CURRENT_STALE,
                    com.dicren.autospot.diagnostics.DiagnosticEvent.FIX_LAST_INACCURATE,
                    com.dicren.autospot.diagnostics.DiagnosticEvent.SAVE_NO_FIX,
                ),
                events,
            )
        }

    @Test
    fun `a save without permission logs the reason`() =
        runTest {
            val id = addVehicle()
            permission = false
            val events = mutableListOf<com.dicren.autospot.diagnostics.DiagnosticEvent>()

            useCase(events = events).save(id)

            assertEquals(
                listOf(
                    com.dicren.autospot.diagnostics.DiagnosticEvent.SAVE_STARTED,
                    com.dicren.autospot.diagnostics.DiagnosticEvent.SAVE_PERMISSIONS_MISSING,
                ),
                events,
            )
        }

    @Test
    fun `the newest saved location is the one just stored`() =
        runTest {
            val id = addVehicle()
            source.current = fix(latitude = 10.0)
            useCase().save(id)

            clock.now = NOW + 60_000
            source.current = fix(latitude = 11.0)
            useCase().save(id)

            val locations = db.parkingLocationDao().getLocationsByVehicle(id).first()
            assertEquals(2, locations.size)
            assertEquals(11.0, locations.first().latitude, 0.0)
        }

    @Test
    fun `a repeat save at the same spot within the window is skipped`() =
        runTest {
            val id = addVehicle()
            source.current = fix(latitude = 42.0, longitude = -5.0)
            assertTrue(useCase().save(id) is SaveResult.Saved)

            clock.now = NOW + 60_000
            source.current = fix(latitude = 42.0001, longitude = -5.0, time = clock.now - 1_000L)
            val events = mutableListOf<DiagnosticEvent>()
            val result = useCase(events = events).save(id)

            assertEquals(SaveResult.Duplicate, result)
            assertEquals(listOf(DiagnosticEvent.SAVE_STARTED, DiagnosticEvent.SAVE_SKIPPED_DUPLICATE), events)
            assertEquals(
                1,
                db
                    .parkingLocationDao()
                    .getLocationsByVehicle(id)
                    .first()
                    .size,
            )
            assertEquals(
                1,
                db
                    .parkingLocationDao()
                    .getDayCounts()
                    .first()
                    .sumOf { it.count },
            )
        }

    @Test
    fun `a save at a different place within the window is stored`() =
        runTest {
            val id = addVehicle()
            source.current = fix(latitude = 42.0, longitude = -5.0)
            useCase().save(id)

            clock.now = NOW + 60_000
            source.current = fix(latitude = 42.002, longitude = -5.0, time = clock.now - 1_000L)
            val result = useCase().save(id)

            assertTrue(result is SaveResult.Saved)
            assertEquals(
                2,
                db
                    .parkingLocationDao()
                    .getLocationsByVehicle(id)
                    .first()
                    .size,
            )
        }

    @Test
    fun `a save at the same spot after the window is stored`() =
        runTest {
            val id = addVehicle()
            source.current = fix(latitude = 42.0, longitude = -5.0)
            useCase().save(id)

            clock.now = NOW + SaveParkingLocationUseCase.DEFAULT_DUPLICATE_WINDOW_MILLIS + 1
            source.current = fix(latitude = 42.0, longitude = -5.0, time = clock.now - 1_000L)
            val result = useCase().save(id)

            assertTrue(result is SaveResult.Saved)
            assertEquals(
                2,
                db
                    .parkingLocationDao()
                    .getLocationsByVehicle(id)
                    .first()
                    .size,
            )
            assertEquals(
                2,
                db
                    .parkingLocationDao()
                    .getDayCounts()
                    .first()
                    .sumOf { it.count },
            )
        }

    private companion object {
        const val NOW = 1_700_000_000_000L
    }
}
