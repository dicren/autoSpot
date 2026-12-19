package com.dicren.autospot.diagnostics

/**
 * The events kept in memory and in the persistent log to explain what the app did.
 *
 * A closed enum on purpose: a report and the log are built from these labels only, so no
 * location, vehicle name, Bluetooth address or street name can leak into them by accident.
 * Adding an event is cheap; adding one that needs a parameter is not, and that is the point.
 */
enum class DiagnosticEvent(
    val label: String,
) {
    APP_STARTED("app started"),

    BOOT_CHECK("boot or app update received"),
    BOOT_NO_VEHICLES("monitor not restarted: no vehicles configured"),
    BOOT_NO_PERMISSIONS("monitor not restarted: permissions missing"),
    BOOT_START_REFUSED("monitor restart refused after boot"),

    MONITOR_STARTED("monitor started"),
    MONITOR_STOPPED("monitor stopped"),
    MONITOR_PERMISSIONS_MISSING("monitor not started: permissions missing"),
    MONITOR_PERMISSIONS_LOST("monitor stopped: permissions lost"),
    MONITOR_FOREGROUND_FAILED("monitor could not enter the foreground"),
    MONITOR_START_FAILED("monitor could not be started"),

    BLUETOOTH_DEVICE_CONNECTED("Bluetooth device connected"),
    DISCONNECTION_DETECTED("car Bluetooth disconnected"),
    DISCONNECTION_IGNORED_NOT_VEHICLE("disconnection ignored: not a configured vehicle"),
    DISCONNECTION_IGNORED_DEBOUNCE("disconnection ignored (debounce)"),
    DISCONNECTION_IGNORED_REPEATED("disconnection ignored: already handled until reconnect"),
    DISCONNECTION_IGNORED_NO_DEVICE("disconnection ignored: no device"),
    SAVE_SERVICE_START_FAILED("could not start the save service"),

    SAVE_STARTED("save started"),
    SAVE_SUCCEEDED("save succeeded"),
    SAVE_SKIPPED_DUPLICATE("save skipped: same spot saved recently"),
    SAVE_FAILED("save failed"),
    SAVE_NO_FIX("save skipped: no usable location fix"),
    SAVE_NO_VEHICLE("save skipped: no vehicle configured"),
    SAVE_PERMISSIONS_MISSING("save skipped: location permission missing"),
    SAVE_FOREGROUND_FAILED("save service could not enter the foreground"),
    SAVE_UNEXPECTED_ERROR("save failed: unexpected error"),

    FIX_CURRENT_TIMEOUT("current location timed out"),
    FIX_CURRENT_ERROR("current location failed"),
    FIX_CURRENT_EMPTY("current location returned no fix"),
    FIX_CURRENT_STALE("current location discarded: too old"),
    FIX_CURRENT_INACCURATE("current location discarded: too inaccurate"),
    FIX_LAST_ERROR("last known location failed"),
    FIX_LAST_EMPTY("last known location returned no fix"),
    FIX_LAST_STALE("last known location discarded: too old"),
    FIX_LAST_INACCURATE("last known location discarded: too inaccurate"),
    FIX_LAST_USED("saved from last known location"),
}
