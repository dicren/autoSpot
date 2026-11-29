package com.dicren.autospot.data

import android.content.Context
import androidx.room3.Database
import androidx.room3.Room
import androidx.room3.RoomDatabase
import androidx.sqlite.driver.bundled.BundledSQLiteDriver

@Database(
    entities = [
        ParkingLocationEntity::class,
        VehicleEntity::class,
        ParkingDayCountEntity::class,
        ParkingSlotCountEntity::class,
    ],
    version = 1,
    exportSchema = true,
)
abstract class AppDatabase : RoomDatabase() {
    abstract fun parkingLocationDao(): ParkingLocationDao

    abstract fun vehicleDao(): VehicleDao

    companion object {
        const val DATABASE_NAME = "parking_database"

        @Volatile
        private var instance: AppDatabase? = null

        fun getDatabase(context: Context): AppDatabase =
            instance ?: synchronized(this) {
                val database =
                    Room
                        .databaseBuilder(
                            context.applicationContext,
                            AppDatabase::class.java,
                            DATABASE_NAME,
                        )
                        // Bundled driver: same SQLite build on every device, independent of the
                        // platform's SQLite version.
                        .setDriver(BundledSQLiteDriver())
                        // Fresh baseline: this is the first schema that ships to users, so there
                        // is nothing to migrate yet. Every future version bump must ship an
                        // explicit Migration; schemas live in app/schemas/.
                        .build()
                instance = database
                database
            }
    }
}
