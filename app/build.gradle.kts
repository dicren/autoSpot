import java.util.Properties

plugins {
    alias(libs.plugins.android.application)
    // AGP 9 has built-in Kotlin: no `kotlin-android` plugin. Compose still needs
    // its compiler plugin, whose version must match the Kotlin version.
    alias(libs.plugins.kotlin.compose)
    alias(libs.plugins.ksp)
    alias(libs.plugins.spotless)
    alias(libs.plugins.baselineprofile)
}

/** Reads the Maps key from `local.properties`, falling back to the committed template. */
fun mapsApiKey(): String {
    val candidates = listOf(
        rootProject.file("local.properties"),
        rootProject.file("local.defaults.properties")
    )
    return candidates.firstNotNullOfOrNull { file ->
        if (!file.exists()) return@firstNotNullOfOrNull null
        Properties().apply { file.inputStream().use { load(it) } }.getProperty("MAPS_API_KEY")
    } ?: "YOUR_API_KEY_HERE"
}

android {
    namespace = "com.dicren.autospot"
    compileSdk {
        version = release(37) {
            minorApiLevel = 1
        }
    }

    defaultConfig {
        applicationId = "com.dicren.autospot"
        minSdk = 31
        targetSdk = 37
        versionCode = 1
        versionName = "1.0"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"

        // The Maps SDK key is injected as a manifest placeholder instead of using the
        // secrets plugin, which does not populate unit-test manifests under AGP 9.
        manifestPlaceholders["MAPS_API_KEY"] = mapsApiKey()
    }

    signingConfigs {
        val keystorePropertiesFile = rootProject.file("keystore.properties")
        if (keystorePropertiesFile.exists()) {
            val keystoreProperties = Properties().apply {
                keystorePropertiesFile.inputStream().use { load(it) }
            }
            create("release") {
                storeFile = rootProject.file(keystoreProperties.getProperty("storeFile"))
                storePassword = keystoreProperties.getProperty("storePassword")
                keyAlias = keystoreProperties.getProperty("keyAlias")
                keyPassword = keystoreProperties.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        debug {
            // The Play build and the development build must be able to live on the same phone:
            // the Play one is signed by Google, this one by the debug keystore, so Android would
            // otherwise refuse to install one over the other. The suffix gives the debug build
            // its own applicationId and data directory. The Maps key is restricted by package,
            // so `com.dicren.autospot.debug` has to be allowed there too.
            applicationIdSuffix = ".debug"
            versionNameSuffix = "-debug"
        }
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro",
            )
            signingConfig = signingConfigs.findByName("release")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    buildFeatures {
        compose = true
    }
    lint {
        // False positive: the app has no fragments at all. The detector looks for the
        // androidx.fragment artifact and fires when it is absent.
        disable += "InvalidFragmentVersionForActivityResult"
    }
    testOptions {
        unitTests {
            isIncludeAndroidResources = true
        }
    }
    sourceSets {
        // Room's MigrationTestHelper reads exported schemas from the app's assets. There is no
        // migration yet, so nothing reads them today; the wiring stays ready for the first one and
        // the schemas never ship in release.
        getByName("debug") {
            assets.directories.add("$projectDir/schemas")
        }
    }
}

dependencies {
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.lifecycle.runtime.ktx)
    implementation(libs.androidx.lifecycle.runtime.compose)
    implementation(libs.androidx.lifecycle.viewmodel.compose)
    implementation(libs.androidx.activity.compose)
    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.compose.ui)
    implementation(libs.androidx.compose.ui.graphics)
    implementation(libs.androidx.compose.ui.tooling.preview)
    implementation(libs.androidx.compose.material3)
    implementation(libs.androidx.compose.material.icons.extended)

    // Location services
    implementation(libs.play.services.location)

    // Google Maps
    implementation(libs.play.services.maps)
    implementation(libs.maps.compose)
    // Clustering for the "every spot on the map" view.
    implementation(libs.maps.compose.utils)

    // DataStore
    implementation(libs.androidx.datastore.preferences)

    // Coroutines for Play Services
    implementation(libs.kotlinx.coroutines.play.services)

    // Room Database
    implementation(libs.room.runtime)
    implementation(libs.sqlite.bundled)
    implementation(libs.sqlite.async)
    ksp(libs.room.compiler)

    testImplementation(libs.junit)
    testImplementation(libs.kotlinx.coroutines.test)
    testImplementation(libs.turbine)
    testImplementation(libs.robolectric)
    testImplementation(libs.androidx.test.core.ktx)
    testImplementation(libs.room.testing)
    testImplementation(libs.sqlite.framework)
    testImplementation(libs.androidx.junit)
    testImplementation(libs.androidx.compose.ui.test.junit4)

    baselineProfile(project(":baselineprofile"))

    androidTestImplementation(libs.androidx.junit)
    androidTestImplementation(libs.androidx.test.runner)
    androidTestImplementation(libs.androidx.test.rules)
    androidTestImplementation(libs.androidx.test.core.ktx)
    debugImplementation(libs.androidx.compose.ui.tooling)
    debugImplementation(libs.androidx.compose.ui.test.manifest)
}

ksp {
    arg("room.schemaLocation", "$projectDir/schemas")
}
