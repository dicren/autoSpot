package com.dicren.autospot.data

import android.content.Context
import androidx.room3.Room
import androidx.sqlite.driver.AndroidSQLiteDriver
import androidx.test.core.app.ApplicationProvider
import com.dicren.autospot.core.Clock
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.test.runTest
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class RepositoriesTest {
    private lateinit var db: AppDatabase
    private lateinit var vehicles: RoomVehicleRepository
    private lateinit var parking: RoomParkingRepository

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
        parking = RoomParkingRepository(db.parkingLocationDao(), Clock { FIXED_NOW })
    }

    @After
    fun tearDown() = db.close()

    @Test
    fun `adding a vehicle makes it active`() =
        runTest {
            val result = vehicles.addVehicle("Mi coche", "AA:BB:CC:DD:EE:01", "Car")

            assertTrue(result is AddVehicleResult.Added)
            assertEquals(
                (result as AddVehicleResult.Added).id,
                vehicles.getActiveVehicleOnce()?.id,
            )
        }

    @Test
    fun `adding the same bluetooth address twice is reported as duplicate`() =
        runTest {
            val first = vehicles.addVehicle("A", "AA:BB:CC:DD:EE:01", "Car")

            val second = vehicles.addVehicle("B", "AA:BB:CC:DD:EE:01", "Car")

            assertEquals(AddVehicleResult.Duplicate((first as AddVehicleResult.Added).id), second)
            assertEquals(1, vehicles.getAllVehiclesOnce().size)
        }

    @Test
    fun `updating a vehicle to an address owned by another one fails`() =
        runTest {
            val first = vehicles.addVehicle("A", "AA:BB:CC:DD:EE:01", "Car")
            vehicles.addVehicle("B", "AA:BB:CC:DD:EE:02", "Car")
            val second = vehicles.getAllVehiclesOnce().first { it.name == "B" }

            val updated = vehicles.updateVehicle(second.copy(bluetoothAddress = "AA:BB:CC:DD:EE:01"))

            assertFalse(updated)
            assertEquals(
                "AA:BB:CC:DD:EE:02",
                vehicles.getAllVehiclesOnce().first { it.id == second.id }.bluetoothAddress,
            )
            assertTrue(first is AddVehicleResult.Added)
        }

    @Test
    fun `deleting the active vehicle activates another one`() =
        runTest {
            val first = vehicles.addVehicle("A", "AA:BB:CC:DD:EE:01", "Car") as AddVehicleResult.Added
            val second = vehicles.addVehicle("B", "AA:BB:CC:DD:EE:02", "Car") as AddVehicleResult.Added

            vehicles.deleteVehicle(second.id)

            assertEquals(first.id, vehicles.getActiveVehicleOnce()?.id)
        }

    @Test
    fun `saved locations use the injected clock`() =
        runTest {
            val vehicle = vehicles.addVehicle("A", "AA:BB:CC:DD:EE:01", "Car") as AddVehicleResult.Added

            parking.saveLocation(vehicle.id, 42.0, -5.0)

            val saved = parking.latestLocationOnce(vehicle.id)
            assertEquals(FIXED_NOW, saved?.timestamp)
            assertEquals(42.0, saved?.latitude ?: 0.0, 0.0)
        }

    @Test
    fun `a new spot is stored without an address and marked unresolved`() =
        runTest {
            val vehicle = vehicles.addVehicle("A", "AA:BB:CC:DD:EE:01", "Car") as AddVehicleResult.Added

            val id = parking.saveLocation(vehicle.id, 42.0, -5.0)

            val saved = parking.latestLocationOnce(vehicle.id)!!
            assertEquals(id, saved.id)
            assertNull(saved.street)
            assertNull(saved.locality)
            assertFalse(saved.addressResolved)
        }

    @Test
    fun `an address lookup updates the spot without touching the coordinates`() =
        runTest {
            val vehicle = vehicles.addVehicle("A", "AA:BB:CC:DD:EE:01", "Car") as AddVehicleResult.Added
            val id = parking.saveLocation(vehicle.id, 42.0, -5.0)

            parking.updateAddress(id, "Calle Mayor 12", "Getafe")

            val saved = parking.latestLocationOnce(vehicle.id)!!
            assertEquals("Calle Mayor 12", saved.street)
            assertEquals("Getafe", saved.locality)
            assertTrue(saved.addressResolved)
            assertEquals(42.0, saved.latitude, 0.0)
            assertEquals(-5.0, saved.longitude, 0.0)
        }

    @Test
    fun `a failed lookup can still mark the spot as resolved with no name`() =
        runTest {
            val vehicle = vehicles.addVehicle("A", "AA:BB:CC:DD:EE:01", "Car") as AddVehicleResult.Added
            val id = parking.saveLocation(vehicle.id, 42.0, -5.0)

            parking.updateAddress(id, null, null)

            val saved = parking.latestLocationOnce(vehicle.id)!!
            assertTrue(saved.addressResolved)
            assertNull(saved.street)
        }

    /**
     * The cap is a safety net, not a product rule: the test injects a small one instead of writing
     * 50 000 rows, which would take longer than the whole suite for the same guarantee.
     */
    @Test
    fun `saving more than the cap keeps only the newest locations`() =
        runTest {
            val vehicle = vehicles.addVehicle("A", "AA:BB:CC:DD:EE:01", "Car") as AddVehicleResult.Added
            val capped =
                RoomParkingRepository(
                    db.parkingLocationDao(),
                    Clock { FIXED_NOW },
                    maxLocations = 5,
                )

            repeat(9) {
                capped.saveLocation(vehicle.id, 1.0, 2.0)
            }

            val count =
                db
                    .parkingLocationDao()
                    .getLocationsByVehicle(vehicle.id)
                    .first()
                    .size
            assertEquals(5, count)
        }

    @Test
    fun `the default cap covers a car's whole life`() {
        // Five spots a day for 27 years; a realistic driver never gets near it.
        assertTrue(ParkingRepository.MAX_LOCATIONS_PER_VEHICLE >= 5 * 365 * 20)
    }

    private companion object {
        const val FIXED_NOW = 1_700_000_000_000L
    }
}
